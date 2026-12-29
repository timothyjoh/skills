// motion-video · video engine (library part). Concatenated as:
//   video_core.swift + <project>/scenes.swift + video_main.swift
// The project's scenes.swift must define `func render(_ t: Double, frame: Int)`.
// usage: render <projectDir> <out.mp4>            full render
//        render <projectDir> --stills f1,f2,...    PNG stills into <projectDir>/stills
// env: W H FPS DURATION BPM SUB (defaults 1080 1920 60 15 96 5)
import AppKit
import AVFoundation
import CoreText
import ImageIO
import CoreImage
import UniformTypeIdentifiers

let ENV = ProcessInfo.processInfo.environment
let W = Int(ENV["W"] ?? "1080")!, H = Int(ENV["H"] ?? "1920")!
let FW = CGFloat(W), FH = CGFloat(H), CX = FW / 2, CY = FH / 2
let FPS = Int(ENV["FPS"] ?? "60")!
let DURATION = Double(ENV["DURATION"] ?? "15")!
let FRAMES = Int(DURATION * Double(FPS))
let BEAT = 60.0 / Double(ENV["BPM"] ?? "96")!
let SUB = Int(ENV["SUB"] ?? "5")!
let DIR = CommandLine.arguments[1]
let srgb = CGColorSpace(name: CGColorSpace.sRGB)!

// MARK: - colour
func C(_ hex: UInt32, _ a: Double = 1) -> CGColor {
    CGColor(srgbRed: CGFloat((hex >> 16) & 255) / 255, green: CGFloat((hex >> 8) & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: CGFloat(a))
}
func mix(_ a: UInt32, _ b: UInt32, _ t: Double, _ alpha: Double = 1) -> CGColor {
    func ch(_ x: UInt32, _ s: UInt32) -> Double { Double((x >> s) & 255) / 255 }
    let r = ch(a, 16) + (ch(b, 16) - ch(a, 16)) * t
    let g = ch(a, 8) + (ch(b, 8) - ch(a, 8)) * t
    let bl = ch(a, 0) + (ch(b, 0) - ch(a, 0)) * t
    return CGColor(srgbRed: r, green: g, blue: bl, alpha: alpha)
}
// Palette. Defaults are a calm teal brand; a project's scenes.swift reassigns these at top level for its brand.
// INK dark base · TEAL primary · MINT/GREEN secondary · GLOW light accent on dark · PAPER light base
var INK: UInt32 = 0x04110F, TEAL: UInt32 = 0x00897B, MINT: UInt32 = 0x4DB6AC, GREEN: UInt32 = 0x5AC8A6
var GLOW: UInt32 = 0x86EBC4, PAPER: UInt32 = 0xEEF6F3, DARKTEXT: UInt32 = 0x0B1F1C, ORANGE: UInt32 = 0xFF9A3C
var DARK_MID: UInt32 = 0x0A3A35, LIGHT_GLOW_A: UInt32 = 0xBDE8D9, LIGHT_GLOW_B: UInt32 = 0xCBEEE4
func grad(_ cs: [CGColor], _ locs: [CGFloat]? = nil) -> CGGradient {
    CGGradient(colorsSpace: srgb, colors: cs as CFArray, locations: locs)!
}

// MARK: - easing
func cl(_ x: Double) -> Double { min(1, max(0, x)) }
func pr(_ b: Double, _ s: Double, _ d: Double) -> Double { cl((b - s) / d) }
func lerp(_ a: Double, _ b: Double, _ t: Double) -> Double { a + (b - a) * t }
func oExpo(_ x: Double) -> Double { x >= 1 ? 1 : 1 - pow(2, -10 * x) }
func iExpo(_ x: Double) -> Double { x <= 0 ? 0 : pow(2, 10 * x - 10) }
func ioExpo(_ x: Double) -> Double {
    if x <= 0 { return 0 }; if x >= 1 { return 1 }
    return x < 0.5 ? pow(2, 20 * x - 10) / 2 : (2 - pow(2, -20 * x + 10)) / 2
}
func oCubic(_ x: Double) -> Double { 1 - pow(1 - x, 3) }
func iCubic(_ x: Double) -> Double { x * x * x }
func ioCubic(_ x: Double) -> Double { x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2 }
func oBack(_ x: Double, _ s: Double = 1.9) -> Double { x >= 1 ? 1 : 1 + (s + 1) * pow(x - 1, 3) + s * pow(x - 1, 2) }
/// Damped spring 0 -> 1, argument in seconds.
func spring(_ t: Double, k: Double = 7, w: Double = 15) -> Double { t <= 0 ? 0 : 1 - exp(-k * t) * cos(w * t) }
func secs(_ beats: Double) -> Double { beats * BEAT }

// MARK: - context helpers
var ctx: CGContext!
var curA: CGFloat = 1
func save(_ f: () -> Void) { let a = curA; ctx.saveGState(); f(); ctx.restoreGState(); curA = a }
func setA(_ a: CGFloat) { curA *= a; ctx.setAlpha(curA) }
func rr(_ r: CGRect, _ rad: CGFloat) -> CGPath {
    let k = min(rad, r.width / 2, r.height / 2)
    return CGPath(roundedRect: r, cornerWidth: k, cornerHeight: k, transform: nil)
}
func fill(_ p: CGPath, _ c: CGColor) { ctx.addPath(p); ctx.setFillColor(c); ctx.fillPath() }
func fillRect(_ r: CGRect, _ c: CGColor) { ctx.setFillColor(c); ctx.fill(r) }
func radial(_ c: CGPoint, _ r: CGFloat, _ cs: [CGColor], _ locs: [CGFloat]? = nil) {
    ctx.drawRadialGradient(grad(cs, locs), startCenter: c, startRadius: 0, endCenter: c, endRadius: r, options: [])
}
func linear(_ p: CGPath?, _ cs: [CGColor], _ a: CGPoint, _ b: CGPoint, _ locs: [CGFloat]? = nil) {
    save {
        if let p { ctx.addPath(p); ctx.clip() }
        ctx.drawLinearGradient(grad(cs, locs), start: a, end: b, options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
    }
}
func scaleAbout(_ x: CGFloat, _ y: CGFloat, _ s: CGFloat) {
    ctx.translateBy(x: x, y: y); ctx.scaleBy(x: s, y: s); ctx.translateBy(x: -x, y: -y)
}
func img(_ i: CGImage, _ r: CGRect, alpha: CGFloat = 1) {
    save {
        setA(alpha)
        ctx.translateBy(x: r.minX, y: r.maxY); ctx.scaleBy(x: 1, y: -1)
        ctx.interpolationQuality = .high
        ctx.draw(i, in: CGRect(x: 0, y: 0, width: r.width, height: r.height))
    }
}
func load(_ p: String) -> CGImage {
    let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: DIR + "/" + p) as CFURL, nil)!
    return CGImageSourceCreateImageAtIndex(src, 0, nil)!
}

// MARK: - type
func font(_ size: CGFloat, _ w: NSFont.Weight, rounded: Bool = false, mono: Bool = false) -> NSFont {
    if mono { return NSFont.monospacedDigitSystemFont(ofSize: size, weight: w) }
    let f = NSFont.systemFont(ofSize: size, weight: w)
    if rounded, let d = f.fontDescriptor.withDesign(.rounded) { return NSFont(descriptor: d, size: size)! }
    return f
}
struct TP { let path: CGPath; let width: CGFloat; let asc: CGFloat; let desc: CGFloat }
var tcache: [String: TP] = [:]
func tp(_ s: String, _ f: NSFont, kern: CGFloat = 0) -> TP {
    let key = "\(s)|\(f.fontName)|\(f.pointSize)|\(kern)"
    if let c = tcache[key] { return c }
    let attr = NSAttributedString(string: s, attributes: [.font: f, .kern: kern])
    let line = CTLineCreateWithAttributedString(attr)
    var a: CGFloat = 0, d: CGFloat = 0, l: CGFloat = 0
    let w = CGFloat(CTLineGetTypographicBounds(line, &a, &d, &l)) - (s.isEmpty ? 0 : kern)
    let path = CGMutablePath()
    for run in CTLineGetGlyphRuns(line) as! [CTRun] {
        let attrs = CTRunGetAttributes(run) as NSDictionary
        let rf = attrs[kCTFontAttributeName as String] as! CTFont
        let n = CTRunGetGlyphCount(run)
        var gl = [CGGlyph](repeating: 0, count: n), pos = [CGPoint](repeating: .zero, count: n)
        CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &gl)
        CTRunGetPositions(run, CFRange(location: 0, length: 0), &pos)
        for i in 0..<n {
            if let gp = CTFontCreatePathForGlyph(rf, gl[i], nil) {
                path.addPath(gp, transform: CGAffineTransform(a: 1, b: 0, c: 0, d: -1, tx: pos[i].x, ty: -pos[i].y))
            }
        }
    }
    let r = TP(path: path, width: w, asc: a, desc: d)
    tcache[key] = r
    return r
}
enum Fill { case solid(CGColor); case grad([CGColor]) }
func drawTP(_ t: TP, _ x: CGFloat, _ y: CGFloat, _ f: Fill, alpha: CGFloat = 1) {
    guard alpha > 0.001 else { return }
    save {
        ctx.translateBy(x: x, y: y); setA(alpha)
        ctx.addPath(t.path)
        switch f {
        case .solid(let c): ctx.setFillColor(c); ctx.fillPath()
        case .grad(let cs):
            ctx.clip()
            ctx.drawLinearGradient(grad(cs), start: CGPoint(x: 0, y: -t.asc), end: CGPoint(x: t.width, y: t.desc),
                                   options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
        }
    }
}
func text(_ s: String, _ f: NSFont, _ x: CGFloat, _ y: CGFloat, align: CGFloat = 0, _ fl: Fill, kern: CGFloat = 0, alpha: CGFloat = 1) {
    let t = tp(s, f, kern: kern)
    drawTP(t, x - t.width * align, y, fl, alpha: alpha)
}
/// Fit a font size so the widest line fits.
func fitSize(_ lines: [String], _ size: CGFloat, _ w: NSFont.Weight, maxW: CGFloat, kern: CGFloat = 0, rounded: Bool = false) -> CGFloat {
    var s = size
    while s > 20 {
        let f = font(s, w, rounded: rounded)
        if lines.map({ tp($0, f, kern: kern * s / size).width }).max()! <= maxW { break }
        s -= 2
    }
    return s
}
enum Kin { case mask, rise }
/// Words that arrive one by one on the beat grid.
func kinetic(_ words: [(String, Double)], _ f: NSFont, x: CGFloat, y: CGFloat, align: CGFloat, b: Double,
             kern: CGFloat = 0, style: Kin = .mask, dur: Double = 0.55, fill: (Int) -> Fill) {
    let sp = tp("a a", f, kern: kern).width - tp("aa", f, kern: kern).width
    let ts = words.map { tp($0.0, f, kern: kern) }
    let total = ts.reduce(0) { $0 + $1.width } + sp * CGFloat(max(0, ts.count - 1))
    var cx = x - total * align
    for (i, w) in words.enumerated() {
        let t = ts[i]
        let p = pr(b, w.1, dur)
        if p > 0 {
            let e = oExpo(p)
            switch style {
            case .mask:
                save {
                    ctx.clip(to: CGRect(x: cx - 30, y: y - t.asc - 14, width: t.width + 60, height: t.asc + t.desc + 28))
                    drawTP(t, cx, y + CGFloat(1 - e) * (t.asc + t.desc + 14), fill(i))
                }
            case .rise:
                save {
                    let s = CGFloat(1.22 - 0.22 * e)
                    scaleAbout(cx + t.width / 2, y - t.asc / 2, s)
                    drawTP(t, cx, y + CGFloat(1 - e) * 46, fill(i), alpha: CGFloat(min(1, p * 2.4)))
                }
            }
        }
        cx += t.width + sp
    }
}

// MARK: - SF Symbols
var symCache: [String: CGImage] = [:]
func symbol(_ name: String, _ pt: CGFloat, _ w: NSFont.Weight = .semibold) -> CGImage {
    let key = "\(name)\(pt)"
    if let c = symCache[key] { return c }
    let cfg = NSImage.SymbolConfiguration(pointSize: pt * 2, weight: w)
    let im = NSImage(systemSymbolName: name, accessibilityDescription: nil)!.withSymbolConfiguration(cfg)!
    let sz = im.size
    let c = CGContext(data: nil, width: Int(ceil(sz.width)), height: Int(ceil(sz.height)), bitsPerComponent: 8, bytesPerRow: 0,
                      space: srgb, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(cgContext: c, flipped: false)
    im.draw(in: CGRect(origin: .zero, size: sz))
    NSGraphicsContext.restoreGraphicsState()
    let out = c.makeImage()!
    symCache[key] = out
    return out
}
func drawSymbol(_ name: String, _ pt: CGFloat, center: CGPoint, _ col: CGColor, scale: CGFloat = 1, alpha: CGFloat = 1, weight: NSFont.Weight = .semibold) {
    let s = symbol(name, pt, weight)
    let w = CGFloat(s.width) / 2 * scale, h = CGFloat(s.height) / 2 * scale
    let r = CGRect(x: center.x - w / 2, y: center.y - h / 2, width: w, height: h)
    save {
        setA(alpha)
        ctx.beginTransparencyLayer(in: r.insetBy(dx: -2, dy: -2), auxiliaryInfo: nil)
        img(s, r)
        ctx.setBlendMode(.sourceIn); fillRect(r.insetBy(dx: -2, dy: -2), col)
        ctx.endTransparencyLayer()
    }
}

// MARK: - generated textures
let GRAIN: CGImage = {
    var s: UInt64 = 99
    var px = [UInt8](repeating: 0, count: 512 * 512 * 4)
    for i in 0..<(512 * 512) {
        s = s &* 6364136223846793005 &+ 1442695040888963407
        let v = UInt8((s >> 33) & 255)
        let a: UInt8 = 9
        let pv = UInt8(Int(v) * Int(a) / 255)
        px[i * 4] = pv; px[i * 4 + 1] = pv; px[i * 4 + 2] = pv; px[i * 4 + 3] = a
    }
    let c = CGContext(data: &px, width: 512, height: 512, bitsPerComponent: 8, bytesPerRow: 2048, space: srgb,
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    return c.makeImage()!
}()

// Siri palette as a conic sweep, built once and rotated per frame.
let CONIC: CGImage = {
    let n = 800
    let stops: [(Double, Double, Double)] = [(1, 0.31, 0.72), (1, 0.54, 0.24), (0.65, 0.42, 1), (0.31, 0.48, 1), (0.25, 0.88, 0.82), (1, 0.31, 0.72)]
    var px = [UInt8](repeating: 255, count: n * n * 4)
    for y in 0..<n { for x in 0..<n {
        let a = (atan2(Double(y - n / 2), Double(x - n / 2)) / (2 * .pi) + 1).truncatingRemainder(dividingBy: 1) * Double(stops.count - 1)
        let i = min(stops.count - 2, Int(a)), f = a - Double(i)
        let c0 = stops[i], c1 = stops[i + 1]
        let o = (y * n + x) * 4
        px[o] = UInt8((c0.0 + (c1.0 - c0.0) * f) * 255); px[o + 1] = UInt8((c0.1 + (c1.1 - c0.1) * f) * 255); px[o + 2] = UInt8((c0.2 + (c1.2 - c0.2) * f) * 255)
    } }
    let c = CGContext(data: &px, width: n, height: n, bitsPerComponent: 8, bytesPerRow: n * 4, space: srgb, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    return c.makeImage()!
}()

// Audio energy (drives the Siri glow).
let ENERGY: [Double] = {
    guard let d = FileManager.default.contents(atPath: DIR + "/music.wav"),
          let r = d.range(of: "data".data(using: .ascii)!) else { return [Double](repeating: 0, count: FRAMES + 2) }
    let body = d.subdata(in: (r.upperBound + 4)..<d.count)
    let xs: [Int16] = body.withUnsafeBytes { Array($0.bindMemory(to: Int16.self)) }
    let perF = 48000 / FPS
    var e = [Double](repeating: 0, count: FRAMES + 2)
    for f in 0..<(FRAMES + 2) {
        var acc = 0.0
        let a = f * perF * 2
        for i in stride(from: a, to: min(xs.count, a + perF * 2 * 2), by: 2) { let v = Double(xs[i]) / 32768; acc += v * v }
        e[f] = sqrt(acc / Double(perF * 2))
    }
    let mx = max(1e-9, e.max()!)
    var sm = 0.0
    return e.map { v in sm = max(v / mx, sm * 0.86); return sm }
}()
func energy(_ t: Double) -> Double { ENERGY[max(0, min(ENERGY.count - 1, Int(t * Double(FPS))))] }

// MARK: - reusable elements
/// Dark base with slow breathing glows. `tint` is the main glow colour.
func bgDark(_ b: Double, glow: Double = 1, tint: UInt32 = 0x0E6B61) {
    fillRect(CGRect(x: -200, y: -200, width: FW + 400, height: FH + 400), C(INK))
    let breathe = CGFloat(sin(b * 0.8) * 30)
    let u = max(FW, FH) / 1920
    radial(CGPoint(x: CX, y: FH * 0.46 + breathe), 1150 * u, [C(tint, 0.62 * glow), C(DARK_MID, 0.28 * glow), C(INK, 0)], [0, 0.42, 1])
    radial(CGPoint(x: FW * 0.91 - CGFloat(sin(b * 0.35)) * 160 * u, y: FH * 0.09), 720 * u, [C(GREEN, 0.16 * glow), C(GREEN, 0)])
    radial(CGPoint(x: FW * 0.07, y: FH * 0.92), 820 * u, [C(TEAL, 0.22 * glow), C(TEAL, 0)])
}
func bgLight(_ b: Double) {
    fillRect(CGRect(x: -200, y: -200, width: FW + 400, height: FH + 400), C(PAPER))
    let u = max(FW, FH) / 1920
    radial(CGPoint(x: FW * 0.86 + CGFloat(sin(b * 0.5)) * 40 * u, y: FH * 0.135), 900 * u, [C(LIGHT_GLOW_A, 0.95), C(LIGHT_GLOW_A, 0)])
    radial(CGPoint(x: FW * 0.11 + CGFloat(sin(b * 0.4)) * 50 * u, y: FH * 0.81), 1050 * u, [C(LIGHT_GLOW_B, 0.9), C(LIGHT_GLOW_B, 0)])
    radial(CGPoint(x: CX, y: FH * 0.51), 720 * u, [C(0xFFFFFF, 0.55), C(0xFFFFFF, 0)])
}
func vignette(_ s: Double) {
    radial(CGPoint(x: CX, y: CY), max(FW, FH) * 0.68, [C(0, 0), C(0, 0), C(0, s)], [0, 0.55, 1])
}
func ring(_ c: CGPoint, _ r: CGFloat, _ w: CGFloat, _ col: CGColor) {
    ctx.addEllipse(in: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r))
    ctx.setStrokeColor(col); ctx.setLineWidth(w); ctx.strokePath()
}
func flash(_ b: Double, at: Double, _ strength: Double = 0.85) {
    let p = pr(b, at, 0.4)
    guard p > 0 && p < 1 else { return }
    fillRect(CGRect(x: -200, y: -200, width: FW + 400, height: FH + 400), C(0xE9FFF7, strength * pow(1 - p, 2.2)))
}
func miniPill(_ c: CGPoint, _ len: CGFloat, _ rot: CGFloat, _ col: UInt32, alpha: CGFloat) {
    save {
        ctx.translateBy(x: c.x, y: c.y); ctx.rotate(by: rot); setA(alpha)
        let h = len * 0.44
        let r = CGRect(x: -len / 2, y: -h / 2, width: len, height: h)
        ctx.addPath(rr(r, h / 2)); ctx.clip()
        fillRect(CGRect(x: -len / 2, y: -h / 2, width: len / 2, height: h), C(col))
        fillRect(CGRect(x: 0, y: -h / 2, width: len / 2, height: h), C(0xF4FFFB))
        fillRect(CGRect(x: -len / 2, y: -h / 2, width: len, height: h * 0.32), C(0xFFFFFF, 0.28))
    }
}
struct Particle { let ang: Double; let dist: Double; let len: CGFloat; let spin: Double; let col: UInt32; let delay: Double }
func burst(seed: UInt64, _ n: Int, spread: Double = 1) -> [Particle] {
    var s = seed
    func r() -> Double { s = s &* 6364136223846793005 &+ 1442695040888963407; return Double((s >> 11) & 0xFFFFF) / Double(0xFFFFF) }
    let cols: [UInt32] = [TEAL, MINT, GREEN, GLOW, ORANGE, 0xFFFFFF]
    return (0..<n).map { i in
        Particle(ang: Double(i) / Double(n) * 2 * .pi + r() * 0.5, dist: (260 + r() * 620) * spread, len: CGFloat(18 + r() * 34),
                 spin: (r() - 0.5) * 8, col: cols[Int(r() * Double(cols.count)) % cols.count], delay: r() * 0.12)
    }
}
func drawBurst(_ ps: [Particle], _ o: CGPoint, _ b: Double, _ start: Double, _ dur: Double) {
    let p = pr(b, start, dur)
    guard p > 0 && p < 1 else { return }
    for q in ps {
        let u = cl((p - q.delay) / (1 - q.delay))
        if u <= 0 { continue }
        let d = oExpo(u) * q.dist
        let pt = CGPoint(x: o.x + CGFloat(cos(q.ang) * d), y: o.y + CGFloat(sin(q.ang) * d) + CGFloat(u * u * 120))
        miniPill(pt, q.len * CGFloat(1 - 0.4 * u), CGFloat(q.ang + q.spin * u), q.col, alpha: CGFloat(1 - pow(u, 1.8)))
    }
}
/// A phone with the real screenshot. `screen` draws custom screen content instead.
func phone(_ shot: CGImage?, cx: CGFloat, top: CGFloat, w: CGFloat, rot: CGFloat = 0, alpha: CGFloat = 1,
           shadow: Double = 1, dark: Bool = false, screen: ((CGRect) -> Void)? = nil) {
    guard alpha > 0.001 else { return }
    let sh = w * 2.1745, bez = w * 0.036
    let cy = top + sh / 2
    save {
        ctx.translateBy(x: cx, y: cy); ctx.rotate(by: rot); setA(alpha)
        ctx.beginTransparencyLayer(auxiliaryInfo: nil)
        let outer = CGRect(x: -w / 2 - bez, y: -sh / 2 - bez, width: w + 2 * bez, height: sh + 2 * bez)
        let rOut = w * 0.137 + bez
        save {
            ctx.setShadow(offset: CGSize(width: 0, height: 46 * w / 700), blur: 110 * w / 700, color: C(dark ? 0x000000 : 0x0A3A33, 0.42 * shadow))
            fill(rr(outer, rOut), C(0x1A1C1D))
        }
        linear(rr(outer, rOut), [C(0x9BA1A4), C(0x3A3E40), C(0x2A2D2F), C(0x8E9498)],
               CGPoint(x: outer.minX, y: outer.minY), CGPoint(x: outer.maxX, y: outer.maxY), [0, 0.3, 0.7, 1])
        fill(rr(outer.insetBy(dx: w * 0.007, dy: w * 0.007), rOut - w * 0.007), C(0x050505))
        let sr = CGRect(x: -w / 2, y: -sh / 2, width: w, height: sh)
        save {
            ctx.addPath(rr(sr, w * 0.137)); ctx.clip()
            if let screen { screen(sr) } else if let shot { img(shot, sr) }
            // soft glass sheen
            linear(nil, [C(0xFFFFFF, 0.10), C(0xFFFFFF, 0), C(0xFFFFFF, 0)], CGPoint(x: sr.minX, y: sr.minY),
                   CGPoint(x: sr.maxX * 0.4, y: sr.midY), [0, 0.5, 1])
        }
        let iw = w * 0.313, ih = w * 0.092
        fill(rr(CGRect(x: -iw / 2, y: sr.minY + sh * 0.0126, width: iw, height: ih), ih / 2), C(0x000000))
        ctx.endTransparencyLayer()
    }
}
func header(_ num: String, _ label: String, _ b: Double, _ start: Double, y: CGFloat, dark: Bool) {
    let p = oExpo(pr(b, start, 0.6))
    guard p > 0 else { return }
    save {
        ctx.translateBy(x: CGFloat(-36 * (1 - p)), y: 0); setA(CGFloat(p))
        let nf = font(28, .bold, rounded: true)
        let nt = tp(num, nf)
        let pill = CGRect(x: 80, y: y - 40, width: nt.width + 40, height: 52)
        fill(rr(pill, 26), dark ? C(MINT, 0.3) : C(TEAL))
        drawTP(nt, pill.minX + 20, y - 4, .solid(dark ? C(GLOW) : C(0xFFFFFF)))
        text(label, font(28, .semibold), pill.maxX + 22, y - 4, .solid(dark ? C(GLOW, 0.95) : C(TEAL)), kern: 5)
    }
}
func glass(_ r: CGRect, _ rad: CGFloat, dark: Bool, alpha: CGFloat = 1, shadow: Double = 1) {
    save {
        setA(alpha)
        save {
            ctx.setShadow(offset: CGSize(width: 0, height: 24), blur: 60, color: C(dark ? 0x000000 : 0x0A3A33, (dark ? 0.45 : 0.16) * shadow))
            fill(rr(r, rad), dark ? C(0x14302C, 0.78) : C(0xFFFFFF, 0.92))
        }
        linear(rr(r, rad), [C(0xFFFFFF, dark ? 0.10 : 0.6), C(0xFFFFFF, 0)], CGPoint(x: r.minX, y: r.minY), CGPoint(x: r.minX, y: r.minY + 90))
        ctx.addPath(rr(r.insetBy(dx: 1, dy: 1), rad - 1)); ctx.setStrokeColor(dark ? C(0xFFFFFF, 0.13) : C(0x0B3B34, 0.08))
        ctx.setLineWidth(2); ctx.strokePath()
    }
}
/// An app icon (or any square logo) with a coloured glow under it.
func iconTile(_ icon: CGImage, _ c: CGPoint, _ size: CGFloat, alpha: CGFloat = 1, glowCol: UInt32? = nil, glowA: Double = 0.45) {
    save {
        setA(alpha)
        ctx.setShadow(offset: CGSize(width: 0, height: size * 0.08), blur: size * 0.28, color: C(glowCol ?? TEAL, glowA))
        img(icon, CGRect(x: c.x - size / 2, y: c.y - size / 2, width: size, height: size))
    }
}
func siriEdge(_ intensity: Double, _ b: Double, rect: CGRect = CGRect(x: 0, y: 0, width: FW, height: FH), radius: CGFloat = 0) {
    guard intensity > 0.01 else { return }
    for (w, a) in [(110.0, 0.07), (64.0, 0.14), (34.0, 0.3), (14.0, 0.7), (5.0, 1.0)] {
        save {
            ctx.addPath(rr(rect, radius))
            ctx.setLineWidth(CGFloat(w * (0.75 + 0.35 * min(1.6, intensity))))
            ctx.replacePathWithStrokedPath(); ctx.clip()
            setA(CGFloat(min(1, a * min(1.3, intensity))))
            let d = max(rect.width, rect.height) * 1.5
            ctx.translateBy(x: rect.midX, y: rect.midY); ctx.rotate(by: CGFloat(b * 0.9))
            img(CONIC, CGRect(x: -d / 2, y: -d / 2, width: d, height: d))
        }
    }
}
func siriOrb(_ c: CGPoint, _ r: CGFloat, _ b: Double, _ e: Double, alpha: CGFloat) {
    guard alpha > 0.01 else { return }
    save {
        setA(alpha)
        ctx.setBlendMode(.plusLighter)
        let cols: [UInt32] = [0xFF4FB8, 0x4F7BFF, 0x3FE0D0, 0xA66BFF]
        for (i, col) in cols.enumerated() {
            let ang = b * (i % 2 == 0 ? 1.4 : -1.9) + Double(i) * 1.57
            let off = r * CGFloat(0.3 + 0.1 * e)
            let p = CGPoint(x: c.x + CGFloat(cos(ang)) * off, y: c.y + CGFloat(sin(ang)) * off)
            radial(p, r * CGFloat(0.95 + 0.35 * e), [C(col, 0.85), C(col, 0.3), C(col, 0)], [0, 0.5, 1])
        }
        radial(c, r * 0.42, [C(0xFFFFFF, 0.9), C(0xFFFFFF, 0)])
    }
}

// MARK: - optics: offscreen layers, real gaussian blur, frosted glass
let CI = CIContext(options: [.workingColorSpace: srgb, .outputColorSpace: srgb, .cacheIntermediates: false])
func blurImg(_ im: CGImage, _ sigma: Double, scale: CGFloat = 1) -> CGImage {
    var c = CIImage(cgImage: im)
    if scale != 1 { c = c.transformed(by: CGAffineTransform(scaleX: scale, y: scale)) }
    let e = c.extent
    let o = c.clampedToExtent().applyingGaussianBlur(sigma: sigma).cropped(to: e)
    return CI.createCGImage(o, from: e)!
}
func newLayerCtx() -> CGContext {
    let c = CGContext(data: nil, width: W / 2, height: H / 2, bitsPerComponent: 8, bytesPerRow: 0, space: srgb,
                      bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    c.translateBy(x: 0, y: FH / 2); c.scaleBy(x: 0.5, y: -0.5)
    c.interpolationQuality = .high
    return c
}
var layerPool: [CGContext] = (0..<4).map { _ in newLayerCtx() }
var layerDepth = 0
/// Draws into a half-resolution layer (same top-left, full-res coordinates) and returns it.
func renderLayer(_ draw: () -> Void) -> CGImage {
    let lc = layerPool[layerDepth]; layerDepth += 1
    lc.saveGState()
    lc.clear(CGRect(x: -FW, y: -FH, width: FW * 3, height: FH * 3))
    let sc = ctx!, sa = curA
    ctx = lc; curA = 1
    draw()
    ctx = sc; curA = sa
    lc.restoreGState()
    layerDepth -= 1
    return lc.makeImage()!
}
/// Rack focus: draws `draw` blurred by `sigma` (full-res px) at `alpha`.
func focus(_ sigma: Double, alpha: CGFloat = 1, _ draw: () -> Void) {
    guard alpha > 0.002 else { return }
    if sigma < 0.6 {
        if alpha >= 0.999 { draw(); return }
        save { setA(alpha); ctx.beginTransparencyLayer(auxiliaryInfo: nil); draw(); ctx.endTransparencyLayer() }
        return
    }
    let im = renderLayer(draw)
    img(blurImg(im, sigma / 2), CGRect(x: 0, y: 0, width: FW, height: FH), alpha: alpha)
}
/// Frosted glass: blurs whatever is already under `path`, then tints it.
func frosted(_ path: CGPath, sigma: Double = 26, tint: CGColor) {
    if let snap = ctx.makeImage() {
        let bl = blurImg(snap, sigma * 0.5 * Double(snap.width) / Double(W), scale: 0.5)
        save {
            ctx.addPath(path); ctx.clip()
            ctx.concatenate(ctx.ctm.inverted())
            ctx.interpolationQuality = .high
            ctx.draw(bl, in: CGRect(x: 0, y: 0, width: ctx.width, height: ctx.height))
        }
    }
    fill(path, tint)
}
func makeImage(_ w: Int, _ h: Int, _ draw: (CGRect) -> Void) -> CGImage {
    let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: srgb,
                      bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1)
    let sc = ctx; ctx = c
    draw(CGRect(x: 0, y: 0, width: w, height: h))
    ctx = sc
    return c.makeImage()!
}


struct Bok { let x: CGFloat; let y: CGFloat; let r: CGFloat; let a: Double; let sp: Double; let ph: Double; let col: Int }
let BOKEH: [Bok] = {
    var s: UInt64 = 5
    func r() -> Double { s = s &* 6364136223846793005 &+ 1442695040888963407; return Double((s >> 11) & 0xFFFFF) / Double(0xFFFFF) }
    return (0..<18).map { _ in
        Bok(x: CGFloat(r()) * FW, y: CGFloat(r()) * FH, r: CGFloat(30 + r() * 110) * max(FW, FH) / 1920, a: 0.05 + r() * 0.10, sp: 0.5 + r(),
            ph: r() * 6.28, col: Int(r() * 4) % 4)
    }
}()
func bokeh(_ b: Double, alpha: Double) {
    guard alpha > 0.01 else { return }
    save {
        ctx.setBlendMode(.plusLighter)
        let cols: [UInt32] = [GLOW, MINT, 0xFFFFFF, GREEN]
        for k in BOKEH {
            let col = cols[k.col]
            let x = k.x + CGFloat(sin(b * 0.12 * k.sp + k.ph)) * 50
            var y = k.y - CGFloat(b * 9 * k.sp)
            y = y.truncatingRemainder(dividingBy: FH + 300); if y < -150 { y += FH + 300 }
            radial(CGPoint(x: x, y: y), k.r, [C(col, k.a * alpha), C(col, k.a * 0.8 * alpha), C(col, 0)], [0, 0.72, 1])
        }
    }
}
/// Assistant-style glowing edge (Siri look) around a rounded rect. `ws` scales stroke widths.
func siriEdge2(_ intensity: Double, _ b: Double, rect: CGRect, radius: CGFloat, ws: CGFloat) {
    guard intensity > 0.01 else { return }
    for (w, a) in [(120.0, 0.10), (70.0, 0.18), (36.0, 0.36), (15.0, 0.75), (5.0, 1.0)] {
        save {
            ctx.addPath(rr(rect, radius))
            ctx.setLineWidth(CGFloat(w) * ws * CGFloat(0.8 + 0.3 * min(1.5, intensity)))
            ctx.replacePathWithStrokedPath(); ctx.clip()
            setA(CGFloat(min(1, a * min(1.2, intensity))))
            let d = max(rect.width, rect.height) * 1.5
            ctx.translateBy(x: rect.midX, y: rect.midY); ctx.rotate(by: CGFloat(b * 0.7))
            img(CONIC, CGRect(x: -d / 2, y: -d / 2, width: d, height: d))
        }
    }
}

/// Standard finishing pass, call at the end of render(): vignette, film grain, fade to black.
func finish(frame: Int, t: Double, vignetteStrength: Double, fadeOutFrom: Double? = nil) {
    vignette(vignetteStrength)
    let ox = CGFloat((frame * 173) % 512), oy = CGFloat((frame * 97) % 512)
    for gx in 0..<(W / 512 + 2) { for gy in 0..<(H / 512 + 2) { img(GRAIN, CGRect(x: CGFloat(gx) * 512 - ox, y: CGFloat(gy) * 512 - oy, width: 512, height: 512)) } }
    if let f = fadeOutFrom {
        let fo = pr(t, f, DURATION - f)
        if fo > 0 { fillRect(CGRect(x: 0, y: 0, width: FW, height: FH), C(0, ioCubic(fo))) }
    }
}
