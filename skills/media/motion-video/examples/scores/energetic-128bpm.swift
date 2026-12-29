// Energetic launch score — 128 BPM, 8 bars (exactly 15.0 s), C# minor -> E major.
// Clock-tick intro + riser, drops on beats 4 / 16 / 28 with impacts, 4-on-the-floor, offbeat bass,
// 16th pluck arp, snare fills, a half-beat silent drop-out before the last drop.
// Use for launches/trailers. Run with BPM=128 DURATION=15.
MIX.sidechainDepth = 0.78; MIX.sidechainRelease = 0.11; MIX.reverbWet = 0.9; MIX.drive = 1.1; MIX.ceiling = 0.93; MIX.fadeStart = 14.55

// MARK: harmony (per beat range)
let Csm: [Double] = [61, 64, 68, 73], Amaj: [Double] = [57, 61, 64, 69], Emaj: [Double] = [59, 64, 68, 71]
let Bmaj: [Double] = [59, 63, 66, 71], Fsm: [Double] = [61, 66, 69, 73]
// (startBeat, beats, chord, bassRoot)
let prog: [(Double, Double, [Double], Double)] = [
    (0, 4, Csm, 37), (4, 4, Amaj, 33), (8, 4, Emaj, 40), (12, 4, Bmaj, 35),
    (16, 4, Csm, 37), (20, 4, Amaj, 33), (24, 2, Fsm, 42), (26, 1.5, Bmaj, 35),
]

// MARK: arrangement
// Bar 1 (beats 0-4): clock ticks, filtered arp opening up, riser into the drop.
for b in 0..<4 { tick(bt(Double(b)), tock: b % 2 == 1, 1.0) }
for b in 0..<8 { tick(bt(Double(b) * 0.5 + 0.25), tock: true, 0.25) }
supersaw(0, Csm, bt(4) - 0.02, att: 0.9, rel: 0.1, g: 0.5, fc: { t in 250 + 2200 * pow(t / bt(4), 2) }, toDuck: false)
riser(bt(1), bt(4), 1.0)
for i in 0..<16 {
    let m = (Csm + Csm.map { $0 + 12 })[[0, 2, 3, 4, 1, 3, 4, 6, 0, 2, 3, 5, 2, 4, 5, 7][i]]
    pluck(bt(Double(i) * 0.25), m, 0.35 + 0.5 * Double(i) / 16, bright: 0.25 + 0.75 * Double(i) / 16, pan: i % 2 == 0 ? -0.3 : 0.3)
}

// Drops
impact(bt(4), 1.0); impact(bt(16), 1.0); impact(bt(28), 1.15)

// Groove bars 2-7 (beats 4 .. 27.5)
for (start, len, chord, root) in prog where start >= 4 {
    // pad
    supersaw(bt(start), chord, bt(len) - 0.03, att: 0.02, rel: 0.25, g: 0.36, fc: { _ in 2600 })
    // offbeat bass + a 16th pickup every second beat
    var b = start
    while b < start + len {
        if b + 0.5 < 27.5 { bass(bt(b + 0.5), root, bt(0.3), 1) }
        if Int(b) % 2 == 1 && b + 0.75 < 27.5 { bass(bt(b + 0.75), root + 12, bt(0.18), 0.6) }
        b += 1
    }
    // 16th pluck arp
    let tones = chord + chord.map { $0 + 12 }
    let pat = [0, 3, 5, 4, 2, 6, 4, 7]
    for i in 0..<Int(len * 4) {
        let beatPos = start + Double(i) * 0.25
        pluck(bt(beatPos), tones[pat[i % 8]], i % 4 == 0 ? 1 : 0.7, bright: 1, pan: [-0.45, 0.2, 0.45, -0.2][i % 4])
    }
}
// Impact stabs on the drops
supersaw(bt(4), Amaj.map { $0 + 12 }, 0.12, att: 0.003, rel: 0.6, g: 0.55, fc: { t in 900 + 6000 * exp(-t / 0.08) }, toDuck: false, rev: 0.6)
supersaw(bt(16), Csm.map { $0 + 12 }, 0.12, att: 0.003, rel: 0.6, g: 0.55, fc: { t in 900 + 6000 * exp(-t / 0.08) }, toDuck: false, rev: 0.6)

// Drums
for b in 4..<28 {
    let t = bt(Double(b))
    let isFill = (b == 15) || (b == 27)
    if !(b == 27) { kick(t) }
    if b % 2 == 1 && !isFill { clap(t) }
    for s in 0..<4 {
        let ts = bt(Double(b) + Double(s) * 0.25)
        if Double(b) + Double(s) * 0.25 >= 27.5 { continue }
        if s == 2 { hat(ts, open: true, 1, pan: 0.15) } else { hat(ts, open: false, s == 0 ? 0.6 : 1, pan: s == 1 ? -0.3 : 0.3) }
    }
}
// Snare fills into the two later drops
for i in 0..<8 { snare(bt(14 + Double(i) * 0.25), 0.25 + 0.6 * Double(i) / 8, pitch: 190 + Double(i) * 10) }
for i in 0..<8 { snare(bt(15 + Double(i) * 0.125), 0.5 + 0.5 * Double(i) / 8, pitch: 270 + Double(i) * 12) }
riser(bt(14), bt(16), 0.7)
for i in 0..<8 { snare(bt(26 + Double(i) * 0.1875), 0.3 + 0.7 * Double(i) / 8, pitch: 200 + Double(i) * 15) }
riser(bt(25.5), bt(27.5), 0.9)
swell(bt(27.5), bt(28), 1.0)          // everything else is silent here: the drop-out
// Transition whooshes
whoosh(bt(7.25), bt(0.9), 0.9); whoosh(bt(11.4), bt(0.7), 0.8); whoosh(bt(23.4), bt(0.7), 0.8)

// Outro (beat 28 ->): E major, big and open, then the app's chime as the logo sting.
let Efin: [Double] = [52, 59, 64, 68, 71, 76]
supersaw(bt(28), Efin, bt(3.2), att: 0.004, rel: 1.2, g: 0.62, fc: { t in 1200 + 4200 * exp(-t / 0.5) }, toDuck: false, rev: 0.5)
bass(bt(28), 28, bt(3), 1.1); bass(bt(28), 40, bt(3), 0.5)
kick(bt(28), 1.05)
for i in 0..<12 {
    let tones = Efin.map { $0 + 12 }
    pluck(bt(28.5 + Double(i) * 0.25), tones[[1, 2, 3, 4, 3, 5, 4, 3, 2, 3, 1, 2][i]], 0.9 - Double(i) * 0.06, bright: 0.8, pan: i % 2 == 0 ? -0.4 : 0.4)
}
let gentle = assets + "/assets/chime.wav"   // your brand one-shot (put it in the project's assets/), 48 kHz mono float WAV
sampleOneShot(gentle, at: bt(9) - 0.40, from: 0, len: 2.0, gain: 0.55)   // the notification lands on beat 9
sampleOneShot(gentle, at: bt(29.5) - 0.40, from: 0, len: 15.0 - (bt(29.5) - 0.40), gain: 0.7)
