// The scene kit: layers that draw one frame, stacked into a film by show(). See references/kit.md.
import * as THREE from "three";
import { STORY } from "../story.js";
import { timeline } from "./timeline.js";
import { filmPass } from "./film-pass.js";

export * from "./motion.js";
export { THREE, filmPass };
export const { width, height, fps, seconds, words, beats } = STORY;
export const { sec, beatRange, beatAt, at, atEnd, pageAt } = timeline(STORY);

const FULL = "position:absolute;left:0;top:0;";
const make = (tag, css = "") => {
  const el = document.createElement(tag);
  el.style.cssText = FULL + css;
  return el;
};
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
// Kept off the graphics card unless asked, so two renders give the same pixels.
const context = (c, gpu) => c.getContext("2d", { willReadFrequently: !gpu });

/** An offscreen canvas for a plate, a paper piece, a cel or a sprite sheet. Make it once, outside the draw function. */
export const makeLayer = (w = width, h = height, { gpu = false } = {}) => {
  const c = canvas(w, h);
  return { canvas: c, ctx: context(c, gpu) };
};

/** A full-frame canvas, cleared and drawn again for every frame: draw(ctx, frame, { width, height }). */
export function canvas2D(draw, { gpu = false } = {}) {
  const el = make("canvas");
  Object.assign(el, { width, height });
  const ctx = context(el, gpu);
  return { el, draw: (frame) => { ctx.reset(); draw(ctx, frame, { width, height }); } };
}

/** SVG or HTML for every frame: markup(frame) returns the text that goes inside the <svg> or <div>. */
export function svg(markup) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [k, v] of Object.entries({ width, height, viewBox: `0 0 ${width} ${height}`, style: FULL })) el.setAttribute(k, v);
  return { el, draw: (frame) => { el.innerHTML = markup(frame); } };
}
export function html(markup) {
  const el = make("div", `width:${width}px;height:${height}px;`);
  return { el, draw: (frame) => { el.innerHTML = markup(frame); } };
}

const glCanvas = (antialias) => {
  const renderer = new THREE.WebGLRenderer({ antialias, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.domElement.style.cssText += FULL;
  return renderer;
};

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const uniform = (v) => (Array.isArray(v) ? new [, , THREE.Vector2, THREE.Vector3, THREE.Vector4][v.length](...v) : v);

/**
 * One full-screen fragment shader over canvases. It gets vUv (0..1, origin bottom-left), uTime (seconds),
 * uFrame, uResolution (px), uTex0..uTex7 (the canvases, in order) and your uniforms: numbers or arrays of
 * 2 to 4, or a function of the frame that returns them. paint(frame) runs first: draw the canvases there.
 */
export function shader({ fragment, layers = [], paint, uniforms = {} }) {
  const renderer = glCanvas(false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shader's colours are the screen's colours
  const read = typeof uniforms === "function" ? uniforms : () => uniforms;
  const textures = layers.map((l) => {
    const t = new THREE.CanvasTexture(l.canvas ?? l);
    t.colorSpace = THREE.NoColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  });
  const u = { uTime: { value: 0 }, uFrame: { value: 0 }, uResolution: { value: new THREE.Vector2(width, height) } };
  textures.forEach((value, i) => { u[`uTex${i}`] = { value }; });
  for (const [k, v] of Object.entries(read(0))) u[k] = { value: uniform(v) };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: fragment, uniforms: u, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    el: renderer.domElement,
    renderer,
    draw: (frame) => {
      paint?.(frame);
      for (const t of textures) t.needsUpdate = true;
      u.uTime.value = frame / fps;
      u.uFrame.value = frame;
      for (const [k, v] of Object.entries(read(frame))) u[k].value = uniform(v);
      renderer.render(scene, camera);
    },
  };
}

/**
 * A three.js scene. setup({ scene, camera, renderer }) builds the world once and returns update(frame), which
 * places everything, the camera included, for that frame. What update returns goes to the film pass.
 *   fov, near, far   the camera
 *   shadows          a three.js shadow type, for example THREE.VSMShadowMap
 *   film             film pass settings, or false for none; settings that change come from update(frame)
 *   render           (renderer) => (scene, camera, frame, settings, out) => {}   your own pass in place of the film
 *                    pass; it draws finished colours to the target out (null is the screen)
 *   blur             motion blur: how many moments of the open shutter to average (0 is none, 12 to 24 is smooth).
 *                    update then also gets frames such as 41.25
 */
export function three3D(setup, { fov = 35, near = 0.1, far = 200, shadows, film = {}, render, blur = 0 } = {}) {
  const renderer = glCanvas(true);
  if (shadows !== undefined) Object.assign(renderer.shadowMap, { enabled: true, type: shadows });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, width / height, near, far);
  const update = setup({ scene, camera, renderer });
  if (typeof update !== "function") throw new Error("three3D: setup must return update(frame)");
  const plain = (s, c, frame, settings, out) => { renderer.setRenderTarget(out ?? null); renderer.render(s, c); };
  const pass = render ? render(renderer) : film ? filmPass(renderer, width, height) : plain;
  const moment = (time, frame, out) => {
    const now = update(time);
    camera.updateProjectionMatrix();
    pass(scene, camera, frame, { ...film, ...now }, out);
  };
  // A plain render into a target is linear light; the passes write finished colours.
  const average = blur > 1 ? averager(renderer, blur, pass === plain) : null;
  return {
    el: renderer.domElement,
    renderer,
    draw: (frame) => (average ? average((i, out) => moment(frame + (0.5 * (i + 0.5)) / blur, frame, out)) : moment(frame, frame, null)),
  };
}

// Averages n renders in linear light, then writes the picture to the screen.
function averager(renderer, n, linear) {
  const target = (type, samples) => new THREE.WebGLRenderTarget(width, height, { type, samples });
  const [one, sum] = [target(THREE.HalfFloatType, linear ? 4 : 0), target(THREE.FloatType, 0)];
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = (from, body, extra) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: from.texture } }, vertexShader: VERT, fragmentShader: `varying vec2 vUv; uniform sampler2D t; void main() { vec3 c = max(texture2D(t, vUv).rgb, 0.0); ${body} gl_FragColor = vec4(c, 1.0); }`, depthTest: false, depthWrite: false, ...extra }));
    m.frustumCulled = false;
    return new THREE.Scene().add(m);
  };
  const add = quad(one, `${linear ? "" : "c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));"} c /= ${n}.0;`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const showSum = quad(sum, "c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));");
  const black = new THREE.Color(0);
  const kept = new THREE.Color();
  return (moment) => {
    const { autoClear } = renderer;
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(kept);
    renderer.setRenderTarget(sum);
    renderer.setClearColor(black, 1);
    renderer.clear();
    renderer.setClearColor(kept, alpha);
    for (let i = 0; i < n; i++) {
      moment(i, one);
      renderer.setRenderTarget(sum);
      renderer.autoClear = false;
      renderer.render(add, flat);
      renderer.autoClear = autoClear;
    }
    renderer.setRenderTarget(null);
    renderer.render(showSum, flat);
  };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * Two or three words a page, digits as written in "show", the spoken word in another colour. page(page, active, t)
 * returns HTML that replaces the look: page.words is [{ text, start, end }], active the word being spoken, t seconds.
 */
export function captions({ font = "Poppins", weight = 700, size, color = "#ffffff", highlight = "#E3E302", outline = "#000000", outlineWidth, bottom, page } = {}) {
  const tall = height > width;
  const px = size ?? Math.round(Math.min(width, height) * (tall ? 0.085 : 0.06));
  const line = outlineWidth ?? Math.max(2, Math.round(px / 11));
  const el = make("div", `width:${width}px;height:${height}px;`);
  const style = `position:absolute;left:7%;right:7%;bottom:${height * (bottom ?? (tall ? 0.17 : 0.09))}px;text-align:center;font:${weight} ${px}px/1.1 '${font}',sans-serif;color:${color};-webkit-text-stroke:${line * 2}px ${outline};paint-order:stroke fill;text-shadow:0 ${Math.round(line / 2)}px ${line}px rgba(0,0,0,.45);font-variant-numeric:tabular-nums`;
  return {
    el,
    draw: (frame) => {
      const hit = pageAt(frame / fps);
      if (!hit) el.innerHTML = "";
      else if (page) el.innerHTML = page(hit.page, hit.active, frame / fps);
      else el.innerHTML = `<div style="${esc(style)}">${hit.page.words.map((w, i) => (i === hit.active ? `<span style="color:${highlight}">${esc(w.text)}</span>` : esc(w.text))).join(" ")}</div>`;
    },
  };
}

/** Give a layer an opacity for each frame. At 0 it is not drawn, so two shots can dissolve or cut without cost. */
export const fade = (layer, opacity) => ({
  ...layer,
  draw: (frame) => {
    const o = opacity(frame);
    layer.el.style.opacity = o;
    layer.el.style.visibility = o > 0 ? "visible" : "hidden";
    if (o > 0) layer.draw(frame);
  },
});

/** Stack the layers, first at the back, and start the film. Call it once, at the end of scene.js. */
export async function show(...layers) {
  const root = document.getElementById("scene");
  for (const { el } of layers) root.append(el);
  // Every font in assets/fonts/fonts.css, so canvas text is right from the first frame.
  await Promise.all([...document.fonts].map((f) => f.load()));
  const film = window.__film;
  film.render = (t) => {
    const frame = Math.round(t * fps);
    for (const l of layers) l.draw(frame);
    for (const l of layers) l.renderer?.getContext().finish();
  };
  film.render(film.t);
  film.ready();
}
