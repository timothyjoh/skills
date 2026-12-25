# Raymarched Sci-Fi

One fragment shader draws a whole science fiction world, built around the thing being explained. Teal shadows, low orange light, glowing seams and anamorphic film optics, filmed as one continuous take, with the explainer's type composited above.

| | |
|---|---|
| Renders in | fframes ([references/fframes.md](../references/fframes.md)) |
| Drawn with | One full-screen SkSL shader (SDF), with SVG type layered above |
| Techniques | [raymarching](../references/techniques.md#raymarching-signed-distance-fields), [film pipeline](../references/techniques.md#the-film-pipeline), [explainer devices](../references/techniques.md#explainer-devices) |
| Best for | One object or machine shown as the hero, how-to steps on it, space, speed and scale, epic openers |
| Less good for | People and faces, dense diagrams, anything that needs many labels at once |
| Designed at | 16:9 inside a 2.39:1 letterbox; for 9:16 drop the letterbox and stack the set: type at the top, subject in the middle, captions below |

## Choose the world first

The look is the style; the set is not. Before you write `map(p)`, answer these from the script and put the answers in `shots.md`:

- **Where does the subject live?** Build a science fiction version of that place. A car battery sits in an open engine bay in a service bay at dusk; a heart valve sits inside a vessel; a satellite sits over a planet.
- **What does the work?** Every action needs something in the world that causes it and belongs there: a robot arm lifts the battery, a cell carries the oxygen.
- **What glows, and what does it tell the viewer?** Tie the brightest light to the state of the subject: headlights that flicker, go out, and come back when the last clamp seats.

Every large shape must be the subject, its place, or the thing acting on it. If a shape could move unchanged to a film on another topic, take it out. A ship, a canyon or a ringed planet belongs only in a film about flight, terrain or space.

## Look

- Surfaces: glow follows the real edges of the set, as thin emissive seams in cyan-white `#7df9ff` (light strips on a bay wall, the outline of an open hood). Keep the large faces dark so the seams and the subject stand out.
- Light: a low orange sun raking in from the side, so faces toward the camera stay in teal shadow with orange edges. A sun behind the camera flattens the picture and loses the mood. Walls of an indoor set are left out of the shadow test so the light still gets in.
- The far end of the set opens on the graded sky, so there is always some orange depth behind the teal.
- Terrain, for landscape topics: a deep sandstone canyon from domain-warped fbm, terraced with stepped `floor` bands and smoothed, walls about 40 units high. Thin emissive seams run along the strata (ridged noise, thresholded), cyan-white `#7df9ff`.
- A natural rock arch, for landscape topics: a bent torus fused into both walls with `smin` (k about 0.6) and roughened with the same noise as the walls.
- A ship, for flight topics: small and simple. A capsule fuselage, two swept wings (rounded boxes), a tail fin, and an engine sphere that glows cyan with a long glow trail.
- A ringed planet, for space topics: huge and far, intersected analytically (ray-sphere for the body, ray-plane for the ring) rather than marched. The ring has banded density from a 1D noise of radius and throws a shadow band across the planet.
- Grade: shadows teal `#0f3a44` to `#061a20`, sunlight orange `#ff8a3d`, sun core `#ffd9a0`, sky graded from `#0b2a33` at the zenith to `#ffb070` at the horizon.
- No text or symbols inside the world. All type lives in the SVG layer above.

## Build

1. One full-screen `fframes::Shader` in SkSL. Per-frame uniforms computed in Rust from the word times: `uCamPos`, `uCamTarget`, `uRoll`, `uSunDir`, one uniform per moving part of the subject, `uPower` (0..1, the state light), `uLit` (index of a lit item, or -1) and `uDrain` (0..1 grade drain for the reversal). Keep the camera spline in one `camera.rs` shared by the uniforms and the SVG projection, so labels can pin to points in the world.
2. `map(p)` returns distance and material id for the set, the subject and whatever acts on it. Wrap a detailed group in a bounding box and skip it while the ray is far away. March up to 96 steps, stop at `0.001 * t`, far plane 400. Normals from a 4-tap tetrahedron gradient; 16-step soft shadow toward the sun; 5-tap ambient occlusion; exponential fog tinted toward the sky colour.
3. Glow is accumulated along each ray from its closest approach to the seams and the state light (`glow += exp(-d * 8.0)`), so the bloom around them is computed, not blurred.
4. Film effects stay in the same shader. Take 4 samples per pixel, each with a jittered lens offset (depth of field focused on the subject) and a sub-frame time offset (motion blur that streams radially at speed). Anamorphic streaks are a horizontal falloff from the projected screen positions of the state light and the sun; god rays are an 8-sample march of sun visibility along the view ray. Chromatic aberration offsets the glow and streak terms per channel toward the edges. Finish with grain from `hash(fragCoord, uFrame)`, then black bars for 2.39:1.
5. Render at full resolution. If a full film takes too long, drop to 2 samples per pixel first (two 20 second films took 13 and 18 seconds to render on an M5 Pro).
6. Above the shader: one full-frame `<svg>` for counters, labels and thin HUD lines, then the captions last. Type is Barlow Condensed SemiBold (its `.ttf` in `media/`), ice white `#f4efe6` with orange `#ff8a3d` for the number that matters.

## Motion and camera

- The signature is one continuous take. Each beat is a segment of one camera spline: open wide so the viewer knows the place, move in for each step, pull back for the payoff.
- Whatever does the work arrives just before its word and acts on it. For an arm, solve two joints from the tip position and give it a small hop between parts.
- Everything runs on ones. For flight topics, chase about 6 units behind with a few frames of lag, and roll with lateral acceleration, clamped to 35 degrees.
- Change beat without a cut: swing the camera round the subject or let a near part of the set pass the lens. Save the hard cut for the reversal.
- The reveal is the state light coming on, or the whole place coming into view, and lands on the payoff word.

## Explainer devices

- Hook number: a large SVG counter in orange over the opening move. Tie something on the subject to the counter's progress (a charge meter draining as the years climb).
- Crowd or grid: copies of the subject on the floor of the set by domain repetition (`mod` on x and z), 12 in a row. On the word, `uLit` turns one from teal to orange and the others dim.
- Evidence: an SVG panel with thin orange corner brackets pinned to the subject's projected position, its readout typed on word by word; a scan plane sweeps a glowing seam behind it.
- Map or diagram: the camera pitches down to top-down over the set. The route draws on as an SVG line through projected spline points, and a region tints inside a growing 2D mask uniform in xz.
- Comparison: pillars raised from the floor of the set by SDF boxes with height uniforms, eased to their values, labels projected above each one.
- Reversal: hard cut, the state light sputters (down to 20 percent), a short decaying shake on the camera, `uDrain` pulls the orange out of the grade for the beat.
- Payoff question: the camera pulls back until the subject is small in its place; the question sets in SVG in the dark space above it and holds.

## Captions

At 16:9 put captions inside the lower letterbox bar (about 138 px tall at 1920x1080): fframes's `Captions` component in Barlow Condensed at 56 px, the spoken word in `#ff8a3d`. At 9:16 there is no bar: put them in the bottom quarter. Labels stay inside the picture, never in the bars.

## Score

```json
{ "seed": 11,
  "music": { "bpm": 120, "key": "D", "scale": "minor", "chords": [1, 6, 7, 1],
    "layers": [ { "inst": "bass", "part": "pulse", "octave": 2, "db": -8 },
                { "inst": "arp", "part": "arp", "octave": 4, "db": -12, "rate": 16 },
                { "inst": "pad", "part": "chord", "octave": 3, "db": -12 },
                { "inst": "drone", "part": "root", "octave": 2, "db": -16 } ],
    "sections": [ { "from": "<reversal start>", "to": "<reversal end>", "level": 0.05 } ], "reverb": 0.3 },
  "sfx": [ { "type": "engine", "at": 0, "dur": "<film length>", "db": -10 },
           { "type": "tick", "every": 0.08, "from": "<count start>", "to": "<count end>" },
           { "type": "whoosh", "word": "<camera move word>", "dur": 0.7 },
           { "type": "zap", "word": "<lit beacon word>" },
           { "type": "scratch", "word": "<reversal word>" },
           { "type": "swell", "word": "<reveal word>", "offset": -1.5, "dur": 2.0 },
           { "type": "boom", "word": "<payoff word>" } ] }
```

The `engine` bed suits machines and flight; drop it for other topics, and stop it on the word if the film turns an engine off. The swell starts before the reveal so the reveal lands on its peak.

## Check the stills

- With the type hidden, a viewer could still name the topic, and every large shape has a reason to be there.
- Shadows are teal and lit faces orange; no frame drifts to neutral grey.
- At 16:9 the bars are pure black and the captions sit inside the lower bar; every label sits inside the picture.
- The state light is the brightest point after the sun, and the subject reads at phone size.
- Streaks are horizontal only, grain shows in the darks, and the sky has no banding.
- On the reveal frame the whole subject sits inside the frame.
