// Example teaser score — cheerful, bright, gentle. 96 BPM with a light swing, 8 bars of 4 (exactly 20.0 s), E major.
// E major; the end card closes on a synthesized E-major chime (swap in your app's own sound if it has one).
// New palette of sounds (nothing from v1's supersaw/EP score): strummed ukulele (Karplus-Strong), marimba,
// a whistled melody, plucked bass, finger snaps, shaker and tambourine. The mascot's hops and landings
// are tuned marimba notes, so the music and the character move together.
// Run with BPM=96 DURATION=20.
MIX.sidechainDepth = 0.22; MIX.sidechainRelease = 0.14; MIX.reverbWet = 1.0; MIX.drive = 1.7; MIX.ceiling = 0.9
MIX.delayBeats = 1.0; MIX.delayFeedback = 0.28; MIX.fadeStart = 19.3

// MARK: - swing: the off-8th lands at 0.6 of the beat
let SWING = 0.6
func sw(_ b: Double) -> Double { let i = floor(b), f = b - i; return i + (abs(f - 0.5) < 0.001 ? SWING : f) }
func at(_ b: Double) -> Double { bt(sw(b)) }

// MARK: - instruments (all new for v2)
/// Karplus-Strong nylon string, tuned with a fractional allpass so chords stay in tune.
func uke(_ t0: Double, _ m: Double, _ g: Double, pan: Double = 0, dur: Double = 1.3, bright: Double = 0.45) {
    let f = hz(m), D = SR / f
    let n0 = Int(floor(D - 0.6)), d = D - 0.5 - Double(n0), C = (1 - d) / (1 + d)
    var line = [Double](repeating: 0, count: n0)
    var lp = 0.0
    for i in 0..<n0 { lp += (rng.next() - lp) * bright; line[i] = lp }
    let loss = pow(0.001, 1 / (max(0.4, 1.5 - (m - 60) * 0.03) * f))
    var w = 0, lastX = 0.0, apX = 0.0, apY = 0.0, dcX = 0.0, dcY = 0.0
    let s = idx(t0), len = idx(dur), tail = idx(0.06)
    for n in 0..<len {
        let x = line[w]
        let avg = 0.5 * (x + lastX) * loss; lastX = x
        let ap = C * avg + apX - C * apY; apX = avg; apY = ap
        line[w] = ap
        w += 1; if w == n0 { w = 0 }
        let o = x - dcX + 0.995 * dcY; dcX = x; dcY = o
        let env = n > len - tail ? Double(len - n) / Double(tail) : 1
        let v = o * 0.27 * g * env
        add(&duckL, &duckR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.22; revR[s + n] += v * 0.22 }
    }
}
/// One strum: strings 14 ms apart, down = low to high, up = high to low and softer.
func strum(_ b: Double, _ notes: [Double], down: Bool, _ g: Double, dur: Double = 1.2) {
    let ord = down ? notes : notes.reversed()
    for (k, m) in ord.enumerated() {
        uke(at(b) + Double(k) * 0.014, m, g * (down ? 1 : 0.7) * (1 - 0.08 * Double(k)), pan: -0.25 + 0.17 * Double(k), dur: dur)
    }
}
/// Marimba: modal bar (1, 3.93, 9.2) plus a soft mallet click. Lower notes ring longer.
func marimba(_ t0: Double, _ m: Double, _ g: Double, pan: Double = 0, rev: Double = 0.28) {
    let s = idx(t0), f = hz(m)
    let dec = 0.5 * pow(2, -(m - 64) / 24)
    var nf = SVF()
    for n in 0..<idx(min(2.2, dec * 5)) {
        let t = Double(n) / SR
        var v = sin(2 * .pi * f * t) * exp(-t / dec)
        v += 0.30 * sin(2 * .pi * f * 3.93 * t) * exp(-t / (dec * 0.16))
        v += 0.10 * sin(2 * .pi * f * 9.2 * t) * exp(-t / (dec * 0.05))
        v += nf.run(rng.next(), min(9000, f * 4), 1.4).bp * exp(-t / 0.004) * 0.22
        v *= min(1, t / 0.0008) * 0.22 * g
        add(&dryL, &dryR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * rev; revR[s + n] += v * rev }
    }
}
/// Whistled melody: sine with a small scoop into each note, delayed vibrato and a breath of noise.
func whistle(_ b: Double, _ m: Double, _ beats: Double, _ g: Double = 1, pan: Double = 0.12) {
    let s = idx(at(b)), f = hz(m), dur = bt(beats)
    var ph = 0.0, bf = SVF()
    for n in 0..<idx(dur + 0.12) {
        let t = Double(n) / SR
        let scoop = -0.9 * exp(-t / 0.03)
        let vib = 0.2 * sin(2 * .pi * 5.6 * t) * cl01((t - 0.14) / 0.2)
        let fr = f * pow(2, (scoop + vib) / 12)
        ph += fr / SR
        let env = min(1, t / 0.035) * (t < dur ? 1 : exp(-(t - dur) / 0.035))
        var v = sin(2 * .pi * ph) + 0.05 * sin(4 * .pi * ph)
        v += bf.run(rng.next(), fr, 7).bp * 0.12
        v *= env * 0.11 * g
        add(&duckL, &duckR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.32; revR[s + n] += v * 0.32; dlyL[s + n] += v * 0.1; dlyR[s + n] += v * 0.1 }
    }
}
func cl01(_ x: Double) -> Double { min(1, max(0, x)) }
/// Round plucked bass with a felt thump.
func pbass(_ b: Double, _ m: Double, _ beats: Double, _ g: Double = 1) {
    let s = idx(at(b)), f = hz(m), dur = bt(beats)
    var ph = 0.0, lp = SVF()
    for n in 0..<idx(dur + 0.12) {
        let t = Double(n) / SR
        ph += f / SR
        let env = min(1, t / 0.004) * exp(-t / 0.5) * (t < dur ? 1 : exp(-(t - dur) / 0.04))
        var v = sin(2 * .pi * ph) + 0.32 * sin(4 * .pi * ph) * exp(-t / 0.09) + 0.12 * sin(6 * .pi * ph) * exp(-t / 0.04)
        v = lp.run(v, 1000, 0.7).lp
        v += sin(2 * .pi * 95 * t) * exp(-t / 0.012) * 0.2
        v *= env * 0.44 * g
        add(&duckL, &duckR, s + n, v)
    }
}
func snap(_ b: Double, _ g: Double, pan: Double = -0.15) {
    var f1 = SVF(), f2 = SVF()
    let s = idx(at(b))
    for n in 0..<idx(0.16) {
        let t = Double(n) / SR
        let x = rng.next()
        var v = f1.run(x, 2300, 3.0).bp * exp(-t / 0.011) * 1.2
        v += f2.run(x, 5400, 2.0).bp * exp(-t / 0.006) * 0.6
        v += sin(2 * .pi * 1650 * t) * exp(-t / 0.004) * 0.25
        v *= min(1, t / 0.0004) * 0.5 * g
        add(&dryL, &dryR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.42; revR[s + n] += v * 0.42 }
    }
}
func tamb(_ b: Double, _ g: Double, pan: Double = 0.35) {
    var f = SVF()
    let s = idx(at(b))
    for n in 0..<idx(0.26) {
        let t = Double(n) / SR
        var e = 0.0
        for o in [0.0, 0.006, 0.013] where t >= o { e += exp(-(t - o) / 0.05) }
        var v = f.run(rng.next(), 9000, 1.2).bp * e * 0.3
        v += (sin(2 * .pi * 7400 * t) + sin(2 * .pi * 9100 * t)) * 0.018 * exp(-t / 0.06)
        v *= g
        add(&dryL, &dryR, s + n, v, pan: pan)
    }
}
func wood(_ b: Double, _ g: Double, _ fr: Double = 1250, pan: Double = 0) {
    let s = idx(at(b))
    for n in 0..<idx(0.09) {
        let t = Double(n) / SR
        var v = sin(2 * .pi * fr * t) * exp(-t / 0.018) + 0.4 * sin(2 * .pi * fr * 2.3 * t) * exp(-t / 0.006)
        v *= 0.15 * g * min(1, t / 0.0005)
        add(&dryL, &dryR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.2; revR[s + n] += v * 0.2 }
    }
}
/// Cartoon landing: a tuned sine that drops into its note (or rises into it).
func bloop(_ b: Double, _ m: Double, _ g: Double, up: Bool = false, pan: Double = 0) {
    let s = idx(bt(b)), f = hz(m)
    var ph = 0.0
    for n in 0..<idx(0.3) {
        let t = Double(n) / SR
        let bend = up ? (0.62 + 0.38 * (1 - exp(-t / 0.03))) : (1 + 0.6 * exp(-t / 0.016))
        ph += f * bend / SR
        let v = sin(2 * .pi * ph) * exp(-t / 0.08) * min(1, t / 0.001) * 0.16 * g
        add(&dryL, &dryR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.25; revR[s + n] += v * 0.25 }
    }
}
/// A jump: an airy upward swish.
func fwip(_ b: Double, _ g: Double, pan: Double = 0) {
    let s = idx(bt(b))
    var ph = 0.0, f = SVF()
    for n in 0..<idx(0.24) {
        let t = Double(n) / SR
        let fr = 360 * pow(4, min(1, t / 0.15))
        ph += fr / SR
        let env = sin(.pi * min(1, t / 0.22))
        var v = sin(2 * .pi * ph) * 0.08 + f.run(rng.next(), fr * 2.2, 2).bp * 0.16
        v *= env * g
        add(&dryL, &dryR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.3; revR[s + n] += v * 0.3 }
    }
}
/// Little sparkle: pure high pings that fade fast (not the long v1 bell).
func twinkle(_ b: Double, _ notes: [Double], _ g: Double, gap: Double = 0.045) {
    for (k, m) in notes.enumerated() {
        let s = idx(bt(b) + Double(k) * gap), f = hz(m), pan = -0.4 + 0.8 * Double(k) / Double(max(1, notes.count - 1))
        for n in 0..<idx(0.7) {
            let t = Double(n) / SR
            let v = (sin(2 * .pi * f * t) + 0.25 * sin(2 * .pi * f * 4.1 * t) * exp(-t / 0.05)) * exp(-t / 0.22) * min(1, t / 0.0015) * 0.06 * g
            add(&dryL, &dryR, s + n, v, pan: pan)
            if s + n < N { revL[s + n] += v * 0.5; revR[s + n] += v * 0.5; dlyL[s + n] += v * 0.2; dlyR[s + n] += v * 0.2 }
        }
    }
}
/// Warm, soft pad (detuned triangles, low-passed) to glue the uke and bass.
func softPad(_ b: Double, _ notes: [Double], _ beats: Double, _ g: Double) {
    let s = idx(bt(b)), dur = bt(beats)
    var f = SVF()
    var phs = [Double](repeating: 0, count: notes.count * 2)
    for n in 0..<idx(dur + 0.6) {
        let t = Double(n) / SR
        let env = min(1, t / 0.3) * (t < dur ? 1 : exp(-(t - dur) / 0.22))
        var x = 0.0
        for (k, m) in notes.enumerated() {
            for d in 0..<2 {
                phs[2 * k + d] += hz(m) * (d == 0 ? 0.997 : 1.003) / SR
                if phs[2 * k + d] >= 1 { phs[2 * k + d] -= 1 }
                let p = phs[2 * k + d]
                x += p < 0.5 ? 4 * p - 1 : 3 - 4 * p
            }
        }
        let v = f.run(x, 1250, 0.7).lp * env * 0.036 * g
        add(&duckL, &duckR, s + n, v, pan: 0)
        if s + n < N { revL[s + n] += v * 0.45; revR[s + n] += v * 0.45 }
    }
}

// MARK: - harmony: I – IV – ii V I – vi IV – ii V – I vi – IV V – I
struct Chord { let uke: [Double]; let pad: [Double]; let root: Double }
let cE = Chord(uke: [64, 68, 71, 76], pad: [52, 56, 59, 66], root: 40)
let cA = Chord(uke: [64, 69, 73, 76], pad: [57, 61, 64, 68], root: 45)
let cFsm = Chord(uke: [66, 69, 73, 76], pad: [54, 57, 61, 64], root: 42)
let cBsus = Chord(uke: [66, 71, 76, 78], pad: [54, 59, 64, 66], root: 47)
let cB = Chord(uke: [66, 71, 75, 78], pad: [54, 59, 63, 66], root: 47)
let cCsm = Chord(uke: [64, 68, 71, 73], pad: [56, 59, 61, 64], root: 49)
// (start beat, beats, chord)
let prog: [(Double, Double, Chord)] = [
    (0, 4, cE), (4, 4, cA), (8, 1, cFsm), (9, 0.5, cBsus), (9.5, 0.5, cB), (10, 2, cE),
    (12, 2, cCsm), (14, 2, cA), (16, 2, cFsm), (18, 1, cBsus), (19, 1, cB),
    (20, 2, cE), (22, 2, cCsm), (24, 2, cA), (26, 1, cBsus), (27, 1, cB), (28, 4, cE),
]
func chordAt(_ b: Double) -> Chord { prog.last { $0.0 <= b + 0.001 }?.2 ?? cE }

for (st, len, c) in prog { softPad(st, c.pad, len, st == 0 ? 0.7 : (st >= 28 ? 1.0 : 0.85)) }

// MARK: - ukulele: island strum (D . D U . U D U), quiet in the intro, choked during the last seconds of the countdown
for bar in 0..<7 {
    let b0 = Double(bar) * 4
    let pattern: [(Double, Bool)] = [(0, true), (1, true), (1.5, false), (2.5, false), (3, true), (3.5, false)]
    for (o, down) in pattern {
        let b = b0 + o
        if b >= 8 && b < 10 { continue }
        if b >= 27 { continue }
        let g = bar == 0 ? 0.55 : 0.8
        strum(b, chordAt(b).uke, down: down, (o == 0 ? 1.0 : 0.82) * g, dur: down ? 1.1 : 0.7)
    }
}
strum(8, cFsm.uke, down: true, 0.7, dur: 0.22); strum(9, cBsus.uke, down: true, 0.75, dur: 0.22)   // choked: "3, 2…"
strum(28, cE.uke, down: true, 0.9, dur: 3.2)

// MARK: - bass: root on 1, fifth on the swung 2-and, root on 3, octave pickup on the 4-and
for (st, len, c) in prog where st >= 4 && st < 28 {
    if st >= 8 && st < 10 { pbass(st, c.root, len * 0.9, 0.8); continue }
    var b = st
    while b < st + len - 0.01 {
        let beatInBar = b.truncatingRemainder(dividingBy: 4)
        if beatInBar == 0 || beatInBar == 2 { pbass(b, c.root, 0.8, 1.0) }
        if beatInBar == 1 || beatInBar == 3 { pbass(b + 0.5, c.root + (beatInBar == 1 ? 7 : 12), 0.35, 0.75) }
        b += 1
    }
}
pbass(28, 40, 3.5, 1.0)

// MARK: - drums: snaps from bar 1, felt kick + shaker from bar 2, tambourine for the pill box
snap(1, 0.55); snap(3, 0.6)
for b in stride(from: 4.0, to: 27.0, by: 1.0) {
    if b >= 8 && b < 10 { continue }                         // the countdown breathes
    let beatInBar = Int(b) % 4
    if beatInBar == 0 || beatInBar == 2 { softKick(bt(b), 0.62) }
    if beatInBar == 1 || beatInBar == 3 { snap(b, 0.75) }
    shaker(at(b), 0.6, pan: -0.3); shaker(at(b + 0.5), 0.95, pan: 0.3)
    if b >= 16 && (beatInBar == 1 || beatInBar == 3) { tamb(b + 0.5, 0.6) }
}
softKick(bt(10), 0.75)                                       // TAKEN lands with the kick back in

// MARK: - the capsule: landings are marimba notes (+ a soft bloop), jumps are swishes
let landings: [(Double, Double, Double)] = [            // (beat, midi, gain)
    (1.0, 71, 1.0), (1.75, 68, 0.75), (2.25, 64, 0.55),       // intro bounces, getting smaller
    (4.5, 76, 0.9),                                          // onto the Live Activity
    (10.7, 71, 0.7), (12.5, 68, 0.7), (13.5, 76, 0.85),      // back on the card · back again · on top of the phone
    (28.0, 64, 1.0), (28.6, 71, 0.6),                        // the end card
]
for (b, m, g) in landings { marimba(bt(b), m, g, pan: 0.05); bloop(b, m - 12, g * 0.9) }
for b in [3.25, 9.5, 11.5, 12.75, 15.25, 19.25, 26.0] { fwip(b, b == 26 ? 1.1 : 0.8) }
// foot taps while the countdown time-lapses (woodblock on 8ths)
for i in 0..<6 { wood(5.0 + Double(i) * 0.5, 0.5 + 0.06 * Double(i), i % 2 == 0 ? 1250 : 1480, pan: 0.2) }
// the last seconds: tick, tock — then TAKEN
tick(bt(8), tock: false, 0.55); tick(bt(9), tock: true, 0.6)
bloop(9.25, 59, 0.5, up: true)                               // wind-up before the leap
marimba(bt(10), 76, 0.8); marimba(bt(10) + 0.01, 83, 0.6); bloop(10, 64, 0.7)
twinkle(10.05, [88, 92, 95, 100], 1.0)
// head-bump on the Last Dose widget, it flips to "now"
bloop(12, 79, 0.9, up: true); wood(12, 0.7, 1700); twinkle(12.1, [92, 95], 0.8)
// time-lapse to 10:00: a fast little clock
for i in 0..<14 { tick(bt(13.6 + Double(i) * 0.125), tock: i % 2 == 1, 0.16 + 0.012 * Double(i)) }
// the pill box builds in: one soft plink per lid
for d in 0..<7 { twinkle(15.1 + Double(d) * 0.08, [Double([83, 85, 88, 90, 92, 95, 97][d])], 0.45) }
// hopping across the lids, Sunday to Friday: a rising E-major scale
for (k, m) in [76.0, 78, 80, 81, 83, 85].enumerated() {
    let lb = sw(16 + Double(k) * 0.5)                         // landings follow the swing, like the visuals
    marimba(bt(lb), m, 0.8, pan: -0.4 + 0.13 * Double(k)); bloop(lb, m - 12, 0.45)
}
bloop(19.0, 59, 0.45, up: true)
// today's lid pops open
marimba(bt(20), 88, 0.8, pan: 0.35); marimba(bt(20) + 0.012, 83, 0.5, pan: 0.35); bloop(20, 76, 0.6)
twinkle(20.05, [88, 92, 95, 100, 104], 1.0, gap: 0.04)
// out of the phone: swell into the end card
swell(bt(26.5), bt(28), 0.32); whoosh(bt(26.3), bt(0.9), 0.4)

// MARK: - whistled melody (octave 6): bars 2, 4, 6 and 7 — out of the way of the countdown, the tap and the lids
let melody: [(Double, Double, Double)] = [
    (4.5, 85, 0.4), (5.0, 88, 0.45), (5.5, 90, 0.35), (6.0, 88, 0.9), (7.0, 85, 0.4), (7.5, 83, 0.4),
    (12.5, 88, 0.35), (13.0, 92, 0.9), (14.0, 90, 0.4), (14.5, 88, 0.35), (15.0, 85, 0.85),
    (20.5, 83, 0.35), (21.0, 88, 0.45), (21.5, 92, 0.35), (22.0, 92, 0.9), (23.0, 88, 0.4), (23.5, 85, 0.4),
    (24.0, 88, 0.9), (25.0, 90, 0.4), (25.5, 88, 0.35), (26.0, 88, 0.45), (26.5, 87, 1.2),
]
for (b, m, len) in melody { whistle(b, m, len) }

// MARK: - end card: a synthesized chime as the logo sting on beat 28 (rising E-major arpeggio, then a bell on top)
// To use your app's own sound instead, put it in assets/ and replace this block with
//   sampleOneShot(assets + "/assets/<chime>.wav", at: bt(28) - <onset s>, from: 0, len: 20.0 - bt(28), gain: 0.6)
for (k, m) in [76.0, 80, 83, 88].enumerated() { marimba(bt(28) + 0.09 * Double(k), m, 0.75 - 0.08 * Double(k), pan: -0.15 + 0.1 * Double(k), rev: 0.4) }
bell(bt(28) + 0.36, 88, 0.5); bell(bt(28) + 0.36, 95, 0.22, pan: 0.2)
