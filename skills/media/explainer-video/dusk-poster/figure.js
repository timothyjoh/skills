// A small jointed person for the dusk-poster look. Hands and feet go to points; knees, elbows and the coat follow.
// The figure stands at its origin, faces +z, and is about 1.75 high. Index 0 is its right side (-x), 1 its left (+x).
import * as THREE from "three";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a, b, u) => a + (b - a) * u, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const DOWN = V(0, -1, 0);
export const SIZE = { thigh: 0.42, shin: 0.42, ankle: 0.09, upper: 0.29, fore: 0.29, spine: 0.52, hip: 0.09, shoulder: 0.185, stand: 0.90 };

/** The middle joint of a two-bone limb from a to b that bends toward pole. b is pulled in when it is out of reach. */
export function bend(a, b, l1, l2, pole) {
  const way = b.clone().sub(a), d = clamp(way.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999); way.normalize();
  const end = a.clone().addScaledVector(way, d), x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  return [a.clone().addScaledVector(way, x).addScaledVector(side, h), end];
}

/** person({ coat, dark }): two ink materials. Call pose() on every frame; it keeps nothing from the frame before. */
export function person({ coat, dark, skirt = coat }) {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.frustumCulled = false; g.add(m); return m; };
  const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
  const bone = (len, r0, r1, mat) => { // a tapered limb that hangs from its origin, round at both ends
    const p = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([r1 * Math.sin(a), -len - r1 * Math.cos(a)]); } for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([r0 * Math.cos(a), r0 * Math.sin(a)]); }
    return add(lathe(p, 14), mat);
  };
  const torso = add(lathe([[0, -0.06], [0.165, -0.06], [0.16, 0.05], [0.175, 0.2], [0.205, 0.38], [0.19, 0.47], [0.12, 0.545], [0.085, 0.6], [0, 0.6]]).scale(1.06, 1, 0.74), coat);
  const collar = add(lathe([[0.07, 0.52], [0.125, 0.53], [0.115, 0.62], [0.07, 0.6]]).scale(1, 1, 0.95), coat);
  const head = new THREE.Group(); g.add(head);
  { const m = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; o.frustumCulled = false; head.add(o); };
    m(new THREE.SphereGeometry(0.105, 20, 16).scale(0.92, 1.12, 1).translate(0, 0.11, 0.01), dark);
    m(lathe([[0, 0.12], [0.10, 0.12], [0.228, 0.062], [0.235, 0.075], [0.128, 0.145], [0.118, 0.2], [0.075, 0.275], [0, 0.29]]).scale(0.95, 1, 1.12).translate(0, 0, -0.025), coat); }
  const legs = [0, 1].map(() => [bone(SIZE.thigh, 0.076, 0.072, dark), bone(SIZE.shin, 0.072, 0.050, dark)]);
  const boot = () => { const s = new THREE.Shape(); s.moveTo(-0.075, -0.09).lineTo(0.185, -0.09).lineTo(0.19, -0.045).lineTo(0.10, 0.005).lineTo(0.055, 0.10).lineTo(-0.062, 0.10).closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2 }).translate(0, 0, -0.04).rotateY(-Math.PI / 2); };
  const boots = [0, 1].map(() => add(boot(), dark));
  const arms = [0, 1].map(() => [bone(SIZE.upper, 0.068, 0.055, coat), bone(SIZE.fore - 0.04, 0.055, 0.058, coat)]);
  const hands = [0, 1].map(() => add(new THREE.SphereGeometry(0.047, 14, 10).scale(1, 1.25, 0.9), dark));

  // The coat's skirt: rings that swing with the thighs, the front with the leading one and the back with the trailing one.
  const RINGS = 9, ROUND = 32, HEM = 0.50, pos = new Float32Array(RINGS * ROUND * 3), idx = [];
  for (let r = 0; r < RINGS - 1; r++) for (let i = 0; i < ROUND; i++) { const a = r * ROUND + i, b = r * ROUND + (i + 1) % ROUND; idx.push(a, a + ROUND, b, b, a + ROUND, b + ROUND); }
  const cloth = new THREE.BufferGeometry(); cloth.setAttribute("position", new THREE.BufferAttribute(pos, 3)); cloth.setIndex(idx); add(cloth, skirt);

  const E = new THREE.Euler(), Q = new THREE.Quaternion(), swing = (mesh, from, to) => { mesh.position.copy(from); mesh.quaternion.setFromUnitVectors(DOWN, to.clone().sub(from).normalize()); };

  /**
   * hips: [x, y, z]; lean, twist, tilt: the back's pitch, turn and roll; look: [pitch, turn] of the head in the figure's own space.
   * feet: two { at, pitch, turn }: at is the sole under the ankle, pitch > 0 lifts the heel.
   * hands: two points, or null for an arm that hangs. knees and elbows: where they point. wind: [strength, time].
   */
  function pose({ hips = [0, SIZE.stand, 0], lean = 0, twist = 0, tilt = 0, look = [0, 0], feet, hands: grip = [null, null], elbows = [[-0.5, -0.5, -1], [0.5, -0.5, -1]], knees = [[-0.08, 0, 1], [0.08, 0, 1]], wind = [0, 0] }) {
    const hip = V(...hips), back = Q.clone().setFromEuler(E.set(lean, twist, tilt, "YXZ")), pelvis = new THREE.Quaternion().setFromEuler(E.set(0, twist * 0.35, tilt * 0.4, "YXZ"));
    for (const m of [torso, collar]) { m.position.copy(hip); m.quaternion.copy(back); }
    head.position.copy(V(0, SIZE.spine + 0.075, 0).applyQuaternion(back).add(hip)); head.rotation.set(look[0], look[1], 0, "YXZ");
    const swings = [0, 1].map((i) => {
      const s = i ? 1 : -1, foot = feet?.[i] ?? { at: [s * 0.1, 0, 0] }, pitch = foot.pitch ?? 0, turn = foot.turn ?? s * 0.12;
      // The heel lifts round the tip of the boot, so the tip stays where it was put and never goes into the ground.
      const turnQ = new THREE.Quaternion().setFromEuler(E.set(pitch, turn, 0, "YXZ")), tip = V(0, 0, 0.185).applyAxisAngle(V(0, 1, 0), turn).add(V(...(foot.at.isVector3 ? foot.at.toArray() : foot.at)));
      const ankle = pitch > 0 ? V(0, SIZE.ankle, -0.185).applyQuaternion(turnQ).add(tip) : V(...(foot.at.isVector3 ? foot.at.toArray() : foot.at)).add(V(0, SIZE.ankle, 0));
      const root = V(s * SIZE.hip, -0.02, 0).applyQuaternion(pelvis).add(hip), [knee, end] = bend(root, ankle, SIZE.thigh, SIZE.shin, V(...knees[i]));
      swing(legs[i][0], root, knee); swing(legs[i][1], knee, end); boots[i].position.copy(end); boots[i].quaternion.copy(turnQ);
      return Math.atan2(knee.z - root.z, root.y - knee.y);
    });
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, root = V(s * SIZE.shoulder, SIZE.spine - 0.09, 0).applyQuaternion(back).add(hip);
      const to = grip[i] ? V(...(grip[i].isVector3 ? grip[i].toArray() : grip[i])) : V(s * 0.27, -0.10, 0.06).applyQuaternion(pelvis).add(hip);
      const [elbow, end] = bend(root, to, SIZE.upper, SIZE.fore, V(...elbows[i]).applyQuaternion(pelvis));
      swing(arms[i][0], root, elbow); swing(arms[i][1], elbow, end); hands[i].position.copy(end); hands[i].quaternion.copy(arms[i][1].quaternion);
    }
    const lead = Math.max(...swings), trail = Math.min(...swings, 0.12), [force, time] = wind, p = V();
    for (let r = 0; r < RINGS; r++) for (let i = 0; i < ROUND; i++) {
      const v = r / (RINGS - 1), a = i / ROUND * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a), side = swings[sx > 0 ? 1 : 0], own = Math.abs(sx) * 0.75;
      const front = mix(lead, Math.max(side, 0), own), rear = mix(trail, Math.min(side, 0.12), own), angle = mix(rear, front, smooth(0.5 + 0.5 * cz)) * 0.82 * smooth(v * 1.6) + force * v * v * (0.7 + 0.5 * Math.sin(time * 5.2 + a * 2 - v * 2.4));
      const fold = 1 + 0.045 * v * Math.sin(a * 5 + 0.6), wide = mix(0.190, 0.266, Math.pow(v, 0.7)) * fold, deep = mix(0.140, 0.202, Math.pow(v, 0.6)) * fold, s = v * HEM - 0.05;
      p.set(sx * wide, -s * Math.cos(angle) - cz * deep * Math.sin(-angle) * 0.8, cz * deep * (1 - 0.45 * clamp(Math.abs(angle))) + s * Math.sin(angle)); p.applyQuaternion(r === 0 ? back : pelvis).add(hip).toArray(pos, (r * ROUND + i) * 3);
    }
    cloth.attributes.position.needsUpdate = true; cloth.computeVertexNormals();
  }
  /** A point of the parent's space in the figure's own space. */
  const local = (point) => g.worldToLocal(g.parent ? g.parent.localToWorld(point.clone()) : point.clone());
  return { g, pose, local, handAt: (i) => hands[i].getWorldPosition(V()) };
}

/**
 * Feet that do not slide. p counts steps and grows with the walk; foot i stands on steps i, i + 2, i + 4 ...
 * at(n, i): the point of step n for foot i. Returns [{ at, pitch }, { at, pitch }] in the space of those points.
 */
export function stride(p, at, { stance = 0.6, lift = 0.1 } = {}) {
  return [0, 1].map((i) => {
    const q = p - i + stance, k = Math.floor(q / 2), u = q - 2 * k, n = 2 * k + i, from = at(n, i);
    if (u < 2 * stance) { const off = clamp((u - 1.25 * stance) / (0.75 * stance)); return { at: from, pitch: u < 0.16 ? -0.22 * (1 - u / 0.16) : 0.62 * off * off, down: true }; }
    // On stairs a foot goes up before it goes forward, or it would pass through the next tread.
    const v = (u - 2 * stance) / (2 - 2 * stance), to = at(n + 2, i), climb = to.y - from.y, stairs = climb > 0.05;
    const e = stairs ? smooth((v - 0.18) / 0.78) : smooth(v), up = smooth(clamp(v * (stairs ? 2.2 : 1)));
    return { at: V(mix(from.x, to.x, e), mix(from.y, to.y, up) + Math.sin(Math.PI * Math.pow(v, 0.8)) * lift, mix(from.z, to.z, e)), pitch: v < 0.5 ? 0.62 * (1 - smooth(v * 2)) : -0.22 * smooth(v * 2 - 1), down: false };
  });
}

/** The rest of the body for a walk: hips that dip and shift, a back that turns against them, arms that answer the legs. */
export function gait(p, feet, { lean = 0.06, height = SIZE.stand - 0.035, arms = 0.62 } = {}) {
  const c = Math.cos(Math.PI * 2 * p), side = -Math.cos(Math.PI * p), z = feet.map((f) => f.at.z);
  return {
    hips: [side * 0.022, height + 0.016 * c, 0], lean, twist: (z[0] - z[1]) * -0.16, tilt: side * 0.03,
    hands: [0, 1].map((i) => { const s = i ? 1 : -1, w = clamp(z[1 - i] * arms, -0.3, 0.34); return [s * (0.27 - 0.05 * Math.max(0, w)), height - 0.12 + 0.55 * w * w + 0.12 * Math.max(0, w), w + 0.07 + lean * 0.4]; }),
  };
}
