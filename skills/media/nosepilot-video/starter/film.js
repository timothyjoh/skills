/* Starter: shows the first drawing in art.js, then dives into it until its colour is the next page. Replace all of it. */
const { ease, seg, keys, zoomKeys, put, camera, paint } = N;
const W = 1920, H = 1080, hero = Object.keys(ART)[0];
const PAGE = '#2a74f5', PAL = ['#7d0f0a', '#b81c0c', '#ee4d0a', '#ff8a1c', '#ffc270'];

function scene1(t) {
  const z = zoomKeys(t, [[2.5, 1], [4, 30, 'in']]);
  camera(W / 2, 560, z, () => {
    const x = keys(t, [[0, -400], [1, W / 2, 'out']]), hop = Math.abs(Math.sin(t * 5)) * 40;
    put(hero, { x, y: 900 - hop, h: 640, pal: PAL, sy: 1 + 0.05 * Math.sin(t * 10) });
  });
  const full = seg(t, 3.7, 4); // the shared flat colour that carries the change of scene
  if (full > 0) { N.c.globalAlpha = full; paint(PAGE); N.c.globalAlpha = 1; }
}
function scene2(t) {
  paint(PAGE);
  put(hero, { x: W / 2, y: 900, h: 640 * ease.back(seg(t, 0.1, 0.6)), flip: true, pal: ['#0b1a6b', '#1a3fd6', '#3da9ff', '#7fd0ff', '#ffffff'] });
}

FILM({ size: [W, H], fps: 30, duration: 6, scenes: [
  { from: 0, to: 4, draw: scene1 },
  { from: 4, to: 6, draw: scene2 },
] });
