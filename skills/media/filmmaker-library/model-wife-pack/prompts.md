# The Model Wife prompt pack

<!-- Generated from prompts.json by ../scripts/build-prompts-md.mjs. Edit prompts.json, then rebuild. -->

- Source: [https://ltx.aifilmmaker.academy/model-wife-pack/](https://ltx.aifilmmaker.academy/model-wife-pack/), by AI Samson ([https://www.aifilmmaker.academy/](https://www.aifilmmaker.academy/))
- Video: [The AI Video Workflow Nobody Is Talking About (Full Breakdown)](https://www.youtube.com/watch?v=9oCppy1gZpo) (21:49, 2026-09-21)
- Terms: The page says: "Every prompt used to make Model Wife, in order. Copy any of them and use them however you like."
- Fetched: 2026-12-10; prompts are verbatim (checked by SHA-256 against the live page)
- Prompts: 18. Fields per prompt: `stage` (where it sits in the process, see process.md) and `kind` (`template` = reusable as is with slots, `example` = filled in for this film)

## The characters

Every shot in the film comes from one master reference sheet per character, and never from another shot.

### The character reference sheet, exactly as shown in the video

id `character-sheet-original` · stage `character` · kind `template`

> This is the prompt on screen at around 2:10 in the video. Swap the character paragraph and the bottom right panel for your own character, keep everything else.

```text
A professional character reference sheet for film production, laid out as ONE single 16:9 landscape board on a neutral mid grey studio backdrop with thin grey divider lines.

LAYOUT. The left two thirds is a 2 by 2 grid of four equal square panels. The right third is two tall vertical panels side by side, each the full height of the board.

Top left square: extreme close up of her face, eyes to chin.
Top right square: front facing head and shoulders portrait, straight down the lens.
Bottom left square: side profile head and shoulders portrait.
Bottom right square: her hands holding the golden revolver, close up.
Right panel one: full body standing, front on, head to feet.
Right panel two: full body standing, side profile, head to feet.

THE CHARACTER, identical in every panel. An elderly Catholic nun in her late seventies. Deeply lined, weathered pale skin, hollow cheeks, thin unsmiling mouth, strong jaw. Small round black sunglasses with thin gold wire frames. Traditional black habit with a white coif band across the forehead and a black veil. A heavy ornate gold crucifix on a long gold chain at her chest. She carries an ornate long barrelled golden revolver with engraved scrollwork and a dark grip.

Soft even three point studio lighting, identical in every panel, no coloured spill.

Photorealistic, 85mm, high detail, production reference sheet, no text and no labels.
```

### Claudia, the android

id `character-sheet-claudia` · stage `character` · kind `example`

> The same template, filled in for Claudia. Attach one real photograph of your actor as the likeness reference.

Inputs: one real photograph of the actor.

```text
A professional character reference sheet for film production, laid out as ONE single 16:9 landscape board on a neutral mid grey studio backdrop with thin grey divider lines.

LAYOUT. Five panels in a row. Panel one is a close up of her face and neck. Panels two to five are full body standing, head to feet: front on, back, left profile, right profile.

THE CHARACTER, identical in every panel. Use the attached photograph as the exact likeness for her face and long dark hair. From the neck down she is a domestic android. Her body is a moulded olive-grey metal exoskeleton with sealed segmented plating and dark matte metal hands and forearms. She wears no clothing. The armour is the body. Calm, composed, completely unreadable expression.

Soft even three point studio lighting, identical in every panel, no coloured spill.

Photorealistic, 85mm, high detail, production reference sheet, no text and no labels.
```

### Samson, the man

id `character-sheet-samson` · stage `character` · kind `example`

> The same template again. Attach one front on photograph.

Inputs: one front on photograph.

```text
A professional character reference sheet for film production, laid out as ONE single 16:9 landscape board on a neutral mid grey studio backdrop with thin grey divider lines.

LAYOUT. Five panels in a row. Panel one is a close up of his face. Panels two to five are full body standing, head to feet: front on, back, left profile, right profile.

THE CHARACTER, identical in every panel. Use the attached photograph as the exact likeness. A technologist with short hair and a moustache, no beard. Plain black crew neck t-shirt and loose dark trousers. Contained, tired, watchful expression.

Soft even three point studio lighting, identical in every panel, no coloured spill.

Photorealistic, 85mm, high detail, production reference sheet, no text and no labels.
```

### The robot dog

id `character-sheet-robot-dog` · stage `character` · kind `example`

> The same template for the third character. If your reference picture looks like a real animal, the model will give you a real animal.

```text
A professional character reference sheet for film production, laid out as ONE single 16:9 landscape board on a neutral mid grey studio backdrop with thin grey divider lines.

LAYOUT. Five panels in a row: front on, three quarter, left profile, back, and a close up of the head.

THE CHARACTER, identical in every panel. A small four legged robot dog, clearly a machine and never a real animal. An open, hand built frame with visible joints. Dark green limbs, rust orange joints, and a single round amber lamp where the head would be. No fur, no face, no text or markings anywhere.

Soft even three point studio lighting, identical in every panel, no coloured spill.

Photorealistic, 85mm, high detail, production reference sheet, no text and no labels.
```

### The character constants

id `character-constants` · stage `continuity` · kind `example`

> Paste this under every scene prompt so nobody drifts between shots.

```text
Claudia: same face, long dark hair, olive-green segmented android body, dark matte-metal hands and forearms, calm and completely unreadable.
Samson: same man, dark t-shirt, short hair, moustache, no beard.
World: concrete-and-jungle house open to the weather, steady rain outside, flat overcast daylight, muted desaturated colour, shallow depth of field.
Sound: rain throughout. No music. No score. Speech only where written.
```

## The world

Five rules and one ban. Written once, pasted into every generation.

### All six world sentences in one block

id `world-all` · stage `world` · kind `example`

> Written once, pasted into every single generation, word for word. This is the whole look of the film.

```text
A brutalist concrete house built into dense tropical jungle. Poured slabs, open walkways, no glass in the window openings, rain running off every edge.

Overcast tropical daylight, soft and directionless, with no visible sun. Interiors lit only by what comes through the openings. Never a warm key light on a face.

Desaturated concrete greys, deep wet greens, and a single orange accent per frame. No blue, no yellow, no skin-toned warmth in the grade.

Large-leaved tropical plants throughout, at least one in every frame. Strange orange tropical flowers as a repeating motif. Cut tropical fruit on concrete surfaces.

Locked off or very slow dolly. Eye height. Wide and medium only, no handheld, no crane, no drone. Shallow depth of field on faces, deep focus on the house.

No brands, no logos, no lettering or markings on any object. Every character and object is an original design created for this film.
```

### Location

id `world-location` · stage `world` · kind `example`

```text
A brutalist concrete house built into dense tropical jungle. Poured slabs, open walkways, no glass in the window openings, rain running off every edge.
```

### Light

id `world-light` · stage `world` · kind `example`

```text
Overcast tropical daylight, soft and directionless, with no visible sun. Interiors lit only by what comes through the openings. Never a warm key light on a face.
```

### Colour

id `world-colour` · stage `world` · kind `example`

```text
Desaturated concrete greys, deep wet greens, and a single orange accent per frame. No blue, no yellow, no skin-toned warmth in the grade.
```

### Objects

id `world-objects` · stage `world` · kind `example`

```text
Large-leaved tropical plants throughout, at least one in every frame. Strange orange tropical flowers as a repeating motif. Cut tropical fruit on concrete surfaces.
```

### Camera

id `world-camera` · stage `world` · kind `example`

```text
Locked off or very slow dolly. Eye height. Wide and medium only, no handheld, no crane, no drone. Shallow depth of field on faces, deep focus on the house.
```

### Never

id `world-never` · stage `world` · kind `example`

```text
No brands, no logos, no lettering or markings on any object. Every character and object is an original design created for this film.
```

## The agent, the playbook and the fixes

How the project holds its context, and how the cut gets fixed.

### The playbook, the rules the agent always follows

id `playbook` · stage `production` · kind `example`

> A playbook is a set of standing rules, not a saved prompt. Define them once and every generation obeys them.

```text
These rules apply to every generation in this project, with no exceptions.

Video model: Seedance 2.5 for every shot.
Format: 1080p, 16:9 landscape, 24 fps.
Characters: every shot of Claudia, Samson and the dog is generated from their master reference sheets, never from another shot.
Claudia is always an android. Her body is sealed olive-grey metal plating with dark metal hands and forearms. She never wears clothing.
World: a brutalist concrete house in dense tropical jungle, steady rain, flat overcast daylight, no visible sun, never a warm key light on a face.
Colour: concrete grey, wet green and one rust orange accent per frame. Nothing else.
Camera: locked off or a very slow dolly at eye height. No handheld, no crane, no drone.
Never: no brands, no logos, no lettering or markings on any object, and no rendered on screen text.
```

### The refinement agent brief

id `refinement-agent` · stage `refinement` · kind `template`

> We gave the review pass to one worker who does nothing else. It found a continuity mistake we had watched twenty times.

```text
You are the refinement agent on this film. Watch the cut and report. Do not generate anything and do not write prompts.

Every note must carry a timecode. A note without a timecode is an opinion, not a job.

Check every shot against our rules: the wardrobe, Claudia's sealed plating with no clothing, one orange object per frame, and no lettering on anything.

Give me four real notes rather than twenty soft ones, and finish by naming the single most important fix. Never blame the prompt.
```

### The one prompt fix

id `refinement-fix-list` · stage `refinement` · kind `template`

> Watch the film, leave it a day, watch it again, then write every change into one prompt and fix only that.

```text
Here is every change I want in this cut, in one list. Fix only these and leave everything else exactly as it is.

1. [timecode] [what is wrong] [what it should be]
2. [timecode] [what is wrong] [what it should be]
3. [timecode] [what is wrong] [what it should be]
```

## The scenes

The actual scene prompts from the final cut, word for word.

### The snake, five beats in one shot

id `scene-snake` · stage `shot` · kind `example` · Seedance 2.5, 16:9, 15 s

> Seedance 2.5, 16:9, 15 seconds. Attach a still of the snake so it stays the same animal. Earlier versions that described killing it were refused by the filter.

Inputs: a still of the snake.

```text
One continuous piece in five beats, no music, no score.

Beat one: low camera near the floor inside the concrete and jungle house. A black snake with bright orange bands slides across the wet concrete floor, moving away from camera toward a man sitting with his back turned at a low table. Rain outside. The snake is unhurried and deliberate.

Beat two: the woman with the olive-green android body and dark metal hands looks up from what she is doing and her eyes drop to the floor. She sees it. Her expression does not change, but she goes completely still for a beat.

Beat three: she crosses in three unhurried steps, crouches, and closes her dark metal hand around the snake just behind the head. She lifts it. It coils around her wrist and forearm. The bright orange bands stay clearly visible.

Beat four: she stands holding the snake up level with her face and looks at it. Her hand tightens very slightly and then stops. A long held beat while she decides. She does not speak. Nothing in her face tells you what she is thinking.

Beat five: she turns and walks to the open edge of the house and throws the snake underarm out into the wet jungle. It disappears into the leaves. She watches the spot for a moment, then turns back into the room. The man has not noticed any of it.

Flat overcast daylight, muted desaturated colour, steady rain, shallow depth of field, slow deliberate camera, no cuts. Sound: rain on concrete and on leaves, the dry sound of scales on wet stone, one soft rustle as it lands in the undergrowth. No music. No speech.
```

### The final test, 20 seconds of dialogue

id `scene-final-test` · stage `shot` · kind `example` · Seedance 2.5, 16:9, 20 s, audio on

> Seedance 2.5, 16:9, 20 seconds, audio on. Attach earlier clips of both characters as video references so the voices carry over.

Inputs: earlier clips of both characters as video references.

```text
One continuous 20 second piece, no cuts, no music, no score.

Interior, the concrete and jungle house, steady rain outside. The man in the dark t-shirt sits facing the woman with the olive-green android body. A pale holographic panel floats in the air between them, thin lines of text and a slow pulse.

She reaches up and touches a point below her own collarbone. The panel changes. She says, evenly and without any fear:

"Cancel scene."

He looks at the panel, then at her. He says:

"Claudia, you don't have to die."

She looks back at him and says:

"It's the only way."

She raises her dark metal hand and rests it flat against the side of his face. She says, very quietly:

"You're safe now."

The light behind her eyes goes out. Her hand stays where it is for a moment and then slides down. She does not slump or fall. She simply stops.

Flat overcast daylight, muted desaturated colour, steady rain, shallow depth of field, slow deliberate camera, no cuts. Both voices calm and low, hers level and unafraid, his tight and close to breaking. Sound: rain, the faint hum of the panel, one soft click as she goes still. No music. No score.
```

### The countdown, the ending in one shot

id `scene-countdown` · stage `shot` · kind `example` · Seedance 2.5, 16:9, 25 s, audio on

> Seedance 2.5, 16:9, 25 seconds, audio on. Same two video references as the final test.

Inputs: the same two video references as the final test.

```text
One continuous piece, no cuts, no music, no score. A countdown runs through the whole thing and the tension builds with it.

Interior, the concrete and jungle house, steady rain outside. The woman with the olive-green android body reaches up and presses a recessed button below her own collarbone. A pale holographic screen rises into the air in front of her chest, thin lines of light assembling upward. A slow low pulse starts under everything and gets tighter.

She looks straight ahead, completely calm, and says:

"Claudia. Self deletion activated. Deactivating in five. Four."

The man in the dark t-shirt comes in fast from the side of frame, close to her, and says:

"Claudia, you don't need to die!"

She does not look at him. She says:

"Three. Two."

He is visibly breaking now, angry and frightened at once. He says:

"Claudia, no!"

She says, quietly:

"One. Zero. You're safe now."

She raises her dark metal hand and rests it flat against the side of his face. The light behind her eyes goes out, and the faint glow along the seams of her body fades with it. The holographic screen collapses downward and is gone. Her hand stays against his face.

Flat overcast daylight, muted desaturated colour, steady rain, shallow depth of field, slow push in on the two of them, no cuts. Her voice level and unafraid all the way through the count. His voice raw. Sound: rain, the rising hum of the screen, the numbers spoken clearly, one soft click as she goes still, then only rain. No music. No score.
```
