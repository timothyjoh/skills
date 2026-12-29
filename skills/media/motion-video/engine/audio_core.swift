// motion-video · audio engine. Concatenated as: audio_core.swift + <project>/score.swift + audio_main.swift
// Everything is on a beat grid: bt(beats) -> seconds. Instruments write into buses; mixdown() does
// sidechain, delay, reverb, master and writes a 16-bit 48 kHz stereo WAV.
import Foundation


let SR = 48000.0
let ENV = ProcessInfo.processInfo.environment
let BPM = Double(ENV["BPM"] ?? "96")!
let B = 60.0 / BPM            // one beat in seconds
let TOTAL = Double(ENV["DURATION"] ?? "15")!
let N = Int(TOTAL * SR)
let assets = CommandLine.arguments[1]      // project dir (samples live here)
let outPath = CommandLine.arguments[2]

/// Master bus settings. A score may change any of these before `mixdown()` runs.
struct Mix {
    var sidechainDepth = 0.32      // 0.75+ = pumping EDM, 0.3 = gentle breathing
    var sidechainRelease = 0.16
    var delayBeats = 0.75          // dotted 8th ping-pong
    var delayFeedback = 0.42
    var reverbWet = 1.25
    var drive = 0.8                // tanh drive; 1.1+ gets loud and dense
    var ceiling = 0.89             // peak after normalize
    var fadeStart = TOTAL - 0.8    // tail fade to silence at TOTAL
}
var MIX = Mix()

// MARK: buses
var dryL = [Double](repeating: 0, count: N), dryR = dryL   // unducked (drums, fx)
var duckL = dryL, duckR = dryL                              // sidechained (bass, pad, arp)
var revL = dryL, revR = dryL                                // reverb send
var dlyL = dryL, dlyR = dryL                                // delay send
var kickTimes: [Double] = []

// MARK: helpers
struct RNG { var s: UInt64; mutating func next() -> Double { s = s &* 6364136223846793005 &+ 1442695040888963407; return Double((s >> 11) & 0xFFFFF) / Double(0xFFFFF) * 2 - 1 } }
var rng = RNG(s: 0xD02)
func hz(_ m: Double) -> Double { 440 * pow(2, (m - 69) / 12) }
func idx(_ t: Double) -> Int { Int((t * SR).rounded()) }
func bt(_ b: Double) -> Double { b * B }

struct SVF {
    var ic1 = 0.0, ic2 = 0.0
    mutating func run(_ v0: Double, _ fc: Double, _ q: Double) -> (lp: Double, bp: Double, hp: Double) {
        let g = tan(Double.pi * min(max(fc, 20), SR * 0.45) / SR), k = 1 / q
        let a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2
        let v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3
        ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2
        return (v2, v1, v0 - k * v1 - v2)
    }
}
func blep(_ t: Double, _ dt: Double) -> Double {
    if t < dt { let x = t / dt; return x + x - x * x - 1 }
    if t > 1 - dt { let x = (t - 1) / dt; return x * x + x + x + 1 }
    return 0
}
func add(_ bufL: inout [Double], _ bufR: inout [Double], _ i: Int, _ v: Double, pan: Double = 0) {
    guard i >= 0 && i < N else { return }
    bufL[i] += v * sqrt(0.5 * (1 - pan)); bufR[i] += v * sqrt(0.5 * (1 + pan))
}

// MARK: instruments
func kick(_ t0: Double, _ g: Double = 1) {
    kickTimes.append(t0)
    var ph = 0.0
    let s = idx(t0)
    for n in 0..<idx(0.5) {
        let t = Double(n) / SR
        let f = 44 + 120 * exp(-t / 0.032)
        ph += f / SR
        var v = sin(2 * .pi * ph) * exp(-t / 0.30) * min(1, t / 0.0015)
        v += rng.next() * exp(-t / 0.0035) * 0.35
        v = tanh(v * 1.6) * 0.92 * g
        add(&dryL, &dryR, s + n, v)
    }
}
func clap(_ t0: Double, _ g: Double = 1) {
    var fl = SVF(), fr = SVF()
    let s = idx(t0)
    for n in 0..<idx(0.35) {
        let t = Double(n) / SR
        var e = 0.0
        for o in [0.0, 0.010, 0.021] where t >= o { e += exp(-(t - o) / 0.0055) }
        if t >= 0.021 { e += 0.55 * exp(-(t - 0.021) / 0.075) }
        let a = fl.run(rng.next(), 1350, 0.9).bp, b = fr.run(rng.next(), 1450, 0.9).bp
        let vl = a * e * 0.55 * g, vr = b * e * 0.55 * g
        if s + n < N { dryL[s + n] += vl; dryR[s + n] += vr; revL[s + n] += vl * 0.5; revR[s + n] += vr * 0.5 }
    }
}
func hat(_ t0: Double, open: Bool = false, _ g: Double = 1, pan: Double = 0) {
    var f = SVF()
    let s = idx(t0), d = open ? 0.11 : 0.022
    for n in 0..<idx(open ? 0.4 : 0.1) {
        let t = Double(n) / SR
        let v = f.run(rng.next(), 8200, 0.8).hp * exp(-t / d) * (open ? 0.13 : 0.12) * g
        add(&dryL, &dryR, s + n, v, pan: pan)
        if open, s + n < N { revL[s + n] += v * 0.2; revR[s + n] += v * 0.2 }
    }
}
func tick(_ t0: Double, tock: Bool, _ g: Double = 1) {   // clock motif for the intro
    var f = SVF()
    let s = idx(t0), fr = tock ? 1760.0 : 2640.0
    for n in 0..<idx(0.12) {
        let t = Double(n) / SR
        var v = sin(2 * .pi * fr * t) * exp(-t / 0.010) * 0.22
        v += f.run(rng.next(), 5000, 0.7).hp * exp(-t / 0.003) * 0.25
        v *= g
        add(&dryL, &dryR, s + n, v, pan: tock ? -0.35 : 0.35)
        if s + n < N { revL[s + n] += v * 0.35; revR[s + n] += v * 0.35 }
    }
}
func snare(_ t0: Double, _ g: Double, pitch: Double = 200) {
    var f = SVF()
    let s = idx(t0)
    for n in 0..<idx(0.2) {
        let t = Double(n) / SR
        var v = sin(2 * .pi * pitch * t) * exp(-t / 0.03) * 0.5
        v += f.run(rng.next(), 3000, 0.6).bp * exp(-t / 0.06) * 0.9
        v *= g * 0.4
        add(&dryL, &dryR, s + n, v)
        if s + n < N { revL[s + n] += v * 0.3; revR[s + n] += v * 0.3 }
    }
}
func bass(_ t0: Double, _ m: Double, _ dur: Double, _ g: Double = 1) {
    var f = SVF(), ph = 0.0, ph2 = 0.0
    let s = idx(t0), fr = hz(m)
    for n in 0..<idx(dur + 0.05) {
        let t = Double(n) / SR
        let dt = fr / SR
        ph += dt; if ph >= 1 { ph -= 1 }
        ph2 += dt / 2; if ph2 >= 1 { ph2 -= 1 }
        let saw = 2 * ph - 1 - blep(ph, dt)
        let fc = 160 + 1100 * exp(-t / 0.05)
        var v = f.run(saw, fc, 1.1).lp * 0.8 + sin(2 * .pi * ph) * 0.55
        let env = min(1, t / 0.003) * (t < dur ? 1 : max(0, 1 - (t - dur) / 0.05))
        v = tanh(v * env * 1.3) * 0.42 * g
        add(&duckL, &duckR, s + n, v)
    }
}
/// Supersaw chord. `fc` is a closure over time so the intro can sweep.
func supersaw(_ t0: Double, _ notes: [Double], _ dur: Double, att: Double, rel: Double, g: Double,
              fc: (Double) -> Double, toDuck: Bool = true, rev: Double = 0.25) {
    let voices = 6
    let s = idx(t0)
    for (ni, m) in notes.enumerated() {
        for v in 0..<voices {
            let det = (Double(v) / Double(voices - 1) - 0.5) * 0.30
            let fr = hz(m + det), dt = fr / SR
            var ph = Double((ni * 7 + v * 13) % 17) / 17
            var flt = SVF()
            let pan = (Double(v) / Double(voices - 1) - 0.5) * 1.4
            for n in 0..<idx(dur + rel) {
                let t = Double(n) / SR
                ph += dt; if ph >= 1 { ph -= 1 }
                let saw = 2 * ph - 1 - blep(ph, dt)
                let env = min(1, t / att) * (t < dur ? 1 : exp(-(t - dur) / (rel / 4)))
                let y = flt.run(saw, fc(t), 0.7).lp * env * g / Double(voices)
                if toDuck { add(&duckL, &duckR, s + n, y, pan: pan) } else { add(&dryL, &dryR, s + n, y, pan: pan) }
                if s + n < N { revL[s + n] += y * rev; revR[s + n] += y * rev }
            }
        }
    }
}
func pluck(_ t0: Double, _ m: Double, _ g: Double, bright: Double, pan: Double) {
    var f = SVF(), ph = 0.0, ph2 = 0.25
    let s = idx(t0), fr = hz(m), dt = fr / SR
    for n in 0..<idx(0.3) {
        let t = Double(n) / SR
        ph += dt; if ph >= 1 { ph -= 1 }
        ph2 += dt * 1.004; if ph2 >= 1 { ph2 -= 1 }
        let saw = 2 * ph - 1 - blep(ph, dt)
        let sq = (ph2 < 0.5 ? 1.0 : -1.0) + blep(ph2, dt) - blep(fmod(ph2 + 0.5, 1), dt)
        let fc = (350 + 5200 * exp(-t / 0.045)) * bright
        let y = f.run(0.6 * saw + 0.4 * sq, fc, 1.2).lp * exp(-t / 0.085) * min(1, t / 0.002) * 0.16 * g
        add(&duckL, &duckR, s + n, y, pan: pan)
        if s + n < N { dlyL[s + n] += y * 0.35; dlyR[s + n] += y * 0.35; revL[s + n] += y * 0.15; revR[s + n] += y * 0.15 }
    }
}
func impact(_ t0: Double, _ g: Double = 1) {
    var fl = SVF(), fr = SVF()
    let s = idx(t0)
    var ph = 0.0
    for n in 0..<idx(2.0) {
        let t = Double(n) / SR
        ph += (30 + 55 * exp(-t / 0.18)) / SR
        let sub = sin(2 * .pi * ph) * exp(-t / 0.75) * 0.75
        let nl = fl.run(rng.next(), 2600, 0.5).hp * exp(-t / 0.7) * 0.22
        let nr = fr.run(rng.next(), 2600, 0.5).hp * exp(-t / 0.7) * 0.22
        let vl = (tanh(sub * 1.4) + nl) * g, vr = (tanh(sub * 1.4) + nr) * g
        if s + n < N {
            dryL[s + n] += vl; dryR[s + n] += vr
            revL[s + n] += nl * 0.9 * g; revR[s + n] += nr * 0.9 * g
        }
    }
}
/// Noise riser + pitched sweep ending exactly at `t1`.
func riser(_ t0: Double, _ t1: Double, _ g: Double) {
    var fl = SVF(), fr = SVF(), sw = SVF(), ph = 0.0
    let s = idx(t0), len = idx(t1) - s
    for n in 0..<len {
        let p = Double(n) / Double(len)
        let fc = 300 * pow(30, p)
        let a = pow(p, 2.2) * 0.26 * g
        let vl = fl.run(rng.next(), fc, 2.2).bp * a, vr = fr.run(rng.next(), fc * 1.07, 2.2).bp * a
        let f = hz(56 + 24 * p), dt = f / SR
        ph += dt; if ph >= 1 { ph -= 1 }
        let saw = sw.run(2 * ph - 1 - blep(ph, dt), 800 + 5000 * p, 0.9).lp * pow(p, 2) * 0.05 * g
        dryL[s + n] += vl + saw; dryR[s + n] += vr + saw
        revL[s + n] += (vl + saw) * 0.3; revR[s + n] += (vr + saw) * 0.3
    }
}
/// Reverse-cymbal swell that cuts dead on `t1`.
func swell(_ t0: Double, _ t1: Double, _ g: Double) {
    var fl = SVF(), fr = SVF()
    let s = idx(t0), len = idx(t1) - s
    for n in 0..<len {
        let p = Double(n) / Double(len)
        let a = pow(p, 3.5) * 0.30 * g
        dryL[s + n] += fl.run(rng.next(), 5000, 0.5).hp * a
        dryR[s + n] += fr.run(rng.next(), 5000, 0.5).hp * a
    }
}
func whoosh(_ t0: Double, _ dur: Double, _ g: Double) {   // transition air
    var f = SVF()
    let s = idx(t0)
    for n in 0..<idx(dur) {
        let t = Double(n) / SR, p = t / dur
        let a = sin(.pi * p) * sin(.pi * p) * 0.2 * g
        let v = f.run(rng.next(), 600 + 7000 * p, 1.4).bp * a
        add(&dryL, &dryR, s + n, v, pan: -0.8 + 1.6 * p)
    }
}
func sampleOneShot(_ file: String, at t0: Double, from: Double, len: Double, gain: Double) {
    guard let d = FileManager.default.contents(atPath: file), let r = d.range(of: "data".data(using: .ascii)!) else { return }
    let body = d.subdata(in: (r.upperBound + 4)..<d.count)
    let xs: [Float] = body.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }
    let a = idx(from), cnt = idx(len), s = idx(t0)
    for n in 0..<cnt where a + n < xs.count {
        let fade = n > cnt - idx(0.4) ? Double(cnt - n) / Double(idx(0.4)) : 1
        let v = Double(xs[a + n]) * gain * fade
        add(&dryL, &dryR, s + n, v)
        if s + n < N { revL[s + n] += v * 0.25; revR[s + n] += v * 0.25 }
    }
}

// MARK: calm instruments
func ep(_ t0: Double, _ m: Double, _ dur: Double, _ g: Double, pan: Double = 0) {   // FM electric piano
    let s = idx(t0), f = hz(m)
    var pc = 0.0, pm = 0.0, pt = 0.0
    for n in 0..<idx(dur + 1.2) {
        let t = Double(n) / SR
        pm += f / SR; pt += f * 14 / SR; pc += f / SR
        let idx1 = 0.25 + 1.6 * exp(-t / 0.35)
        let tine = sin(2 * .pi * pt) * 0.9 * exp(-t / 0.05)
        var v = sin(2 * .pi * pc + idx1 * sin(2 * .pi * pm) + tine)
        let env = min(1, t / 0.004) * exp(-t / 1.9) * (t < dur ? 1 : exp(-(t - dur) / 0.18))
        v *= env * 0.16 * g
        let trem = 1 + 0.12 * sin(2 * .pi * 4.2 * t)
        add(&duckL, &duckR, s + n, v * trem, pan: pan)
        if s + n < N { revL[s + n] += v * 0.35; revR[s + n] += v * 0.35; dlyL[s + n] += v * 0.12; dlyR[s + n] += v * 0.12 }
    }
}
func bell(_ t0: Double, _ m: Double, _ g: Double, pan: Double = 0) {
    let s = idx(t0), f = hz(m)
    for n in 0..<idx(2.4) {
        let t = Double(n) / SR
        var v = sin(2 * .pi * f * t) * exp(-t / 1.1)
        v += 0.28 * sin(2 * .pi * f * 2.76 * t) * exp(-t / 0.35)
        v += 0.10 * sin(2 * .pi * f * 5.4 * t) * exp(-t / 0.12)
        v *= min(1, t / 0.002) * 0.10 * g
        add(&dryL, &dryR, s + n, v, pan: pan)
        if s + n < N { revL[s + n] += v * 0.6; revR[s + n] += v * 0.6; dlyL[s + n] += v * 0.3; dlyR[s + n] += v * 0.3 }
    }
}
func softKick(_ t0: Double, _ g: Double = 1) {
    kickTimes.append(t0)
    var ph = 0.0
    let s = idx(t0)
    for n in 0..<idx(0.45) {
        let t = Double(n) / SR
        ph += (46 + 58 * exp(-t / 0.045)) / SR
        let v = sin(2 * .pi * ph) * exp(-t / 0.22) * min(1, t / 0.003) * 0.62 * g
        add(&dryL, &dryR, s + n, v)
    }
}
func rim(_ t0: Double, _ g: Double = 1) {
    var f = SVF()
    let s = idx(t0)
    for n in 0..<idx(0.25) {
        let t = Double(n) / SR
        var v = f.run(rng.next(), 1900, 1.6).bp * exp(-t / 0.018) * 0.55
        v += sin(2 * .pi * 820 * t) * exp(-t / 0.012) * 0.12
        v *= g * 0.5
        add(&dryL, &dryR, s + n, v, pan: 0.12)
        if s + n < N { revL[s + n] += v * 0.7; revR[s + n] += v * 0.7 }
    }
}
func shaker(_ t0: Double, _ g: Double, pan: Double) {
    var f = SVF()
    let s = idx(t0)
    for n in 0..<idx(0.14) {
        let t = Double(n) / SR
        let env = min(1, t / 0.012) * exp(-t / 0.045)
        let v = f.run(rng.next(), 7000, 0.7).hp * env * 0.06 * g
        add(&dryL, &dryR, s + n, v, pan: pan)
    }
}
func sub(_ t0: Double, _ m: Double, _ dur: Double, _ g: Double) {
    let s = idx(t0), f = hz(m)
    for n in 0..<idx(dur + 0.3) {
        let t = Double(n) / SR
        let env = min(1, t / 0.03) * (t < dur ? 1 : exp(-(t - dur) / 0.08))
        let v = (sin(2 * .pi * f * t) + 0.18 * sin(4 * .pi * f * t)) * env * 0.30 * g
        add(&duckL, &duckR, s + n, v)
    }
}


// MARK: - mixdown
func mixdown() {
    // MARK: sidechain
    var sc = [Double](repeating: 1, count: N)
    for k in kickTimes {
        let s = idx(k)
        for n in 0..<idx(0.42) where s + n < N {
            let t = Double(n) / SR
            let d = t < 0.004 ? t / 0.004 : 1
            let g = 1 - MIX.sidechainDepth * d * exp(-t / MIX.sidechainRelease)
            sc[s + n] = min(sc[s + n], g)
        }
    }
    for i in 0..<N { dryL[i] += duckL[i] * sc[i]; dryR[i] += duckR[i] * sc[i] }

    // MARK: delay (ping-pong, dotted 8th) and reverb (Freeverb-style)
    let dTime = idx(bt(MIX.delayBeats))
    var dl = [Double](repeating: 0, count: N), dr = dl
    for i in 0..<N {
        let fbL = i >= dTime ? dr[i - dTime] * MIX.delayFeedback : 0, fbR = i >= dTime ? dl[i - dTime] * MIX.delayFeedback : 0
        dl[i] = dlyL[i] + fbR; dr[i] = dlyR[i] + fbL
    }
    for i in 0..<N {
        let yl = i >= dTime ? dl[i - dTime] : 0, yr = i >= dTime ? dr[i - dTime] : 0
        dryL[i] += yl * 0.5; dryR[i] += yr * 0.5; revL[i] += (yl + yr) * 0.1; revR[i] += (yl + yr) * 0.1
    }
    func freeverb(_ x: [Double], spread: Int) -> [Double] {
        let combs = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map { Int(Double($0 + spread) * SR / 44100) }
        let aps = [556, 441, 341, 225].map { Int(Double($0 + spread) * SR / 44100) }
        var out = [Double](repeating: 0, count: x.count)
        for c in combs {
            var buf = [Double](repeating: 0, count: c), p = 0, lp = 0.0
            for i in 0..<x.count {
                let y = buf[p]
                lp = y * 0.72 + lp * 0.28
                buf[p] = x[i] * 0.015 + lp * 0.86
                out[i] += y
                p += 1; if p == c { p = 0 }
            }
        }
        for a in aps {
            var buf = [Double](repeating: 0, count: a), p = 0
            for i in 0..<out.count {
                let b = buf[p]
                buf[p] = out[i] + b * 0.5
                out[i] = b - out[i]
                p += 1; if p == a { p = 0 }
            }
        }
        return out
    }
    let wl = freeverb(revL, spread: 0), wr = freeverb(revR, spread: 23)
    for i in 0..<N { dryL[i] += wl[i] * MIX.reverbWet; dryR[i] += wr[i] * MIX.reverbWet }

    // MARK: master — gentle glue, soft clip, normalize, tail fade
    var peak = 0.0
    for i in 0..<N {
        dryL[i] = tanh(dryL[i] * MIX.drive); dryR[i] = tanh(dryR[i] * MIX.drive)
        peak = max(peak, abs(dryL[i]), abs(dryR[i]))
    }
    let norm = MIX.ceiling / peak
    let fadeStart = idx(MIX.fadeStart)
    var pcm = [Int16](repeating: 0, count: N * 2)
    for i in 0..<N {
        var g = norm
        if i > fadeStart { g *= pow(1 - Double(i - fadeStart) / Double(N - fadeStart), 1.6) }
        pcm[2 * i] = Int16(max(-1, min(1, dryL[i] * g)) * 32767)
        pcm[2 * i + 1] = Int16(max(-1, min(1, dryR[i] * g)) * 32767)
    }
    // WAV writer
    var d = Data()
    func u32(_ v: UInt32) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 4)) }
    func u16(_ v: UInt16) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 2)) }
    d.append("RIFF".data(using: .ascii)!); u32(UInt32(36 + N * 4)); d.append("WAVEfmt ".data(using: .ascii)!)
    u32(16); u16(1); u16(2); u32(UInt32(SR)); u32(UInt32(SR) * 4); u16(4); u16(16)
    d.append("data".data(using: .ascii)!); u32(UInt32(N * 4))
    pcm.withUnsafeBytes { d.append(contentsOf: $0) }
    try! d.write(to: URL(fileURLWithPath: outPath))
    print("wrote \(outPath), peak before norm \(peak)")

}
