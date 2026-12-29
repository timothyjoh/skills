// Example project: a 20 s vertical teaser, real 3D (SceneKit through s3d.swift). 96 BPM with swing (beat 0.625 s), 32 beats.
// The sample app is a medication reminder; replace its story, UI and data with your own app's (see plan.md).
// A warm, bright world. The mascot (a two-tone capsule) is a little character that hops around one phone's Lock Screen
// on one morning (Saturday, October 17; a photo wallpaper of a beige wall, the Live Activity's light palette):
//   0-4   the mascot bounces in · "Your meds, right where you look."
//   4-12  Live Activity: it rides the card through the countdown, then stomps Taken at 8:00
//   12-16 it head-bumps the Last Dose widget ("now"), then watches the morning fly by from the top of the phone
//   16-24 the week's pill box: it hops across the lids, Sunday to Friday, and today's lid pops open
//   24-28 "Less to remember. Your Lock Screen has it." · 28-32 end card: APP_NAME, APP_VERSION, END_PILL
// Build: bash mv3d.sh stills <beats> | bash mv3d.sh video <out.mp4>

// MARK: - BRAND: change these first (name, version, teaser label, mascot colours)
let APP_NAME = "MyApp"                                   // end card wordmark
let APP_VERSION = "2.0"                                  // the 3D number on the end card
let LABEL = "COMING IN \(APP_NAME.uppercased()) \(APP_VERSION)"   // small label above the first headline
let END_PILL = "COMING SOON"                             // gradient pill on the end card ("AVAILABLE NOW" for a launch)
/// Mascot colours (sRGB 0...1): top half, bottom half, the seam between them. The 3D version number uses MASCOT_TOP.
let MASCOT_TOP = (0.05, 0.62, 0.55), MASCOT_BOTTOM = (0.26, 0.86, 0.55), MASCOT_SEAM = (0.03, 0.36, 0.31)
func rgb(_ c: (Double, Double, Double), _ k: Double = 1) -> NSColor {
    NSColor(srgbRed: CGFloat(min(1, c.0 * k)), green: CGFloat(min(1, c.1 * k)), blue: CGFloat(min(1, c.2 * k)), alpha: 1)
}
// MARK: - palette: ivory, oat, butter; warm-neutral ink; orange accents. The brand colour stays on the mascot and the version number.
PAPER = 0xFAF6EF
LIGHT_GLOW_A = 0xF6E9D2
LIGHT_GLOW_B = 0xEDE1CE
let INKW: UInt32 = 0x33302C          // headlines
let CORAL: UInt32 = 0xEC6A2C, TANGERINE: UInt32 = 0xF4A12E
let SHADE: UInt32 = 0x5A4636         // warm neutral shadow tint
let LOCK_INK: UInt32 = 0x3B342E      // iOS clock and widgets, dark on a light photo

// MARK: - constants
let MMPT: CGFloat = 66.5 / 402          // mm per iOS point on the screen (402 × 874 pt display)
let PX: CGFloat = 3                     // canvas pixels per point
let PH_W: CGFloat = 71.9, PH_H: CGFloat = 150.0, PH_D: CGFloat = 8.25
let SCR_R: CGFloat = 9.4
let FORM_TABLET: UInt32 = 0x00C7BE      // sample app: tablet colour
let INKL: UInt32 = 0x252A3B             // sample app: wallpaper ink on light backgrounds
// sample app: Live Activity light palette
let LA_TOP: UInt32 = 0xFFFFFF, LA_BG: UInt32 = 0xE3F5F1, LA_PRIMARY: UInt32 = 0x0D2B27, LA_DUE: UInt32 = 0x00897B

func mixU(_ a: UInt32, _ b: UInt32, _ t: Double) -> UInt32 {
    func ch(_ x: UInt32, _ s: UInt32) -> Double { Double((x >> s) & 255) }
    let r = UInt32(max(0, min(255, (ch(a, 16) + (ch(b, 16) - ch(a, 16)) * t).rounded())))
    let g = UInt32(max(0, min(255, (ch(a, 8) + (ch(b, 8) - ch(a, 8)) * t).rounded())))
    let bl = UInt32(max(0, min(255, (ch(a, 0) + (ch(b, 0) - ch(a, 0)) * t).rounded())))
    return (r << 16) | (g << 8) | bl
}
func fmt(_ x: Double) -> String { String(format: "%.3f", x) }
/// The music's swing: an off-8th lands at 0.6 of the beat (score.swift uses the same).
func sw(_ b: Double) -> Double { let i = floor(b), f = b - i; return i + (abs(f - 0.5) < 0.001 ? 0.6 : f) }

// MARK: - fonts and symbols
func rfont(_ s: CGFloat, _ w: NSFont.Weight) -> NSFont { font(s, w, rounded: true) }
/// SF Pro Rounded with monospaced digits (the Live Activity timer). Kern 0.001 keeps its glyph cache apart.
func rmono(_ s: CGFloat, _ w: NSFont.Weight) -> NSFont {
    let base = NSFont.monospacedDigitSystemFont(ofSize: s, weight: w)
    if let d = base.fontDescriptor.withDesign(.rounded), let f = NSFont(descriptor: d, size: s) { return f }
    return base
}
var symCache2: [String: CGImage] = [:]
/// SF Symbol, rendered at 6× the requested point size and tinted. Works in both the 3×-scaled canvases and the 2D frame.
func sym(_ name: String, _ pt: CGFloat, _ c: CGPoint, _ col: CGColor, weight: NSFont.Weight = .semibold, alpha: CGFloat = 1) {
    let key = "\(name)|\(pt)|\(weight.rawValue)"
    var im = symCache2[key]
    if im == nil {
        let cfg = NSImage.SymbolConfiguration(pointSize: pt * 6, weight: weight)
        guard let ns = NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(cfg) else { return }
        let sz = ns.size
        let cg = CGContext(data: nil, width: Int(ceil(sz.width)), height: Int(ceil(sz.height)), bitsPerComponent: 8, bytesPerRow: 0,
                           space: srgb, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(cgContext: cg, flipped: false)
        ns.draw(in: CGRect(origin: .zero, size: sz))
        NSGraphicsContext.restoreGraphicsState()
        im = cg.makeImage()!
        symCache2[key] = im
    }
    let s = im!
    let w = CGFloat(s.width) / 6, h = CGFloat(s.height) / 6
    let r = CGRect(x: c.x - w / 2, y: c.y - h / 2, width: w, height: h)
    save {
        setA(alpha)
        ctx.beginTransparencyLayer(in: r.insetBy(dx: -2, dy: -2), auxiliaryInfo: nil)
        img(s, r)
        ctx.setBlendMode(.sourceIn); fillRect(r.insetBy(dx: -2, dy: -2), col)
        ctx.endTransparencyLayer()
    }
}
/// The sample app's tablet glyph: a disc with a diagonal score, drawn at the 1.12 optical scale.
func tabletGlyph(_ c: CGPoint, _ size: CGFloat, _ col: CGColor) {
    let s = size * 1.12 / 64
    let p = CGMutablePath()
    p.addEllipse(in: CGRect(x: c.x - 27 * s, y: c.y - 27 * s, width: 54 * s, height: 54 * s))
    let ang = atan2(20.69 - 43.31, 46.85 - 17.15), len = hypot(46.85 - 17.15, 20.69 - 43.31) + 6
    let tr = CGAffineTransform(translationX: c.x, y: c.y).rotated(by: CGFloat(ang))
    p.addPath(CGPath(roundedRect: CGRect(x: -len / 2 * s, y: -2.5 * s, width: len * s, height: 5 * s), cornerWidth: 2.5 * s, cornerHeight: 2.5 * s, transform: nil), transform: tr)
    ctx.addPath(p); ctx.setFillColor(col); ctx.fillPath(using: .evenOdd)
}
func formGlyph(_ form: Int, _ c: CGPoint, _ size: CGFloat, _ col: CGColor) {
    switch form {
    case 0: tabletGlyph(c, size, col)
    case 1: sym("inset.filled.capsule", size * 0.62, c, col)
    case 2: sym("pill.fill", size * 0.7, c, col)
    default: sym("syringe.fill", size * 0.68, c, col)
    }
}
func circlePath(_ c: CGPoint, _ r: CGFloat) -> CGPath { CGPath(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r), transform: nil) }
func strokeP(_ p: CGPath, _ c: CGColor, _ w: CGFloat) { ctx.addPath(p); ctx.setStrokeColor(c); ctx.setLineWidth(w); ctx.strokePath() }
/// Damped wobble that starts at 0 and first moves positive: a surface knocked by a landing.
func knock(_ b: Double, _ at: Double, _ a: Double, period: Double = 0.30, decay: Double = 0.13) -> Double {
    guard b >= at else { return 0 }
    let t = secs(b - at)
    return a * exp(-t / decay) * sin(2 * .pi * t / period)
}

// MARK: - one morning: the simulated clock
let T_START = 7.0 * 3600 + 45 * 60 + 1      // 7:45:01, the card has been up since 7:45
let T_DUE = 8.0 * 3600                       // Metformin, 8:00 AM
let B_TAKEN = 10.0, B_BUMP = 12.0
func simTime(_ b: Double) -> Double {
    if b < 5 { return T_START }
    if b < 8 { return T_START + (T_DUE - 2 - T_START) * ioCubic(pr(b, 5, 3)) }       // time-lapse to 0:02 left
    if b < 13.6 { return T_DUE - 2 + (b - 8) }                                      // one second per beat: 0:02, 0:01, Taken
    if b < 15.2 { let s0 = T_DUE + 5.6; return s0 + (T_DUE + 7206 - s0) * ioCubic(pr(b, 13.6, 1.6)) }   // to 10:00:06
    return T_DUE + 7206 + (b - 15.2)
}
func clockStr(_ s: Double) -> String {
    let h24 = Int(s / 3600) % 24, m = Int(s / 60) % 60
    let h = h24 % 12 == 0 ? 12 : h24 % 12
    return "\(h):" + String(format: "%02d", m)
}
func relText(_ s: Double) -> String {          // iOS 18+ DateReference style: "now", "N minutes ago", "N hours ago"
    if s < 30 { return "now" }
    if s < 3600 { let m = max(1, Int(s / 60)); return m == 1 ? "1 minute ago" : "\(m) minutes ago" }
    let h = Int(s / 3600); return h == 1 ? "1 hour ago" : "\(h) hours ago"
}

// MARK: - wallpaper, baked once
func ellGlow(_ c: CGPoint, _ rx: CGFloat, _ ry: CGFloat, _ col: UInt32, _ a: Double) {
    save { ctx.translateBy(x: c.x, y: c.y); ctx.scaleBy(x: 1, y: ry / rx); radial(.zero, rx, [C(col, a), C(col, 0)], [0, 0.7]) }
}
let LEAVES = blurImg(makeImage(1206, 2622) { _ in
    ctx.scaleBy(x: PX, y: PX)
    let col = C(0x5E4C3B)
    func leaf(_ x: CGFloat, _ y: CGFloat, _ len: CGFloat, _ ang: CGFloat) {
        save { ctx.translateBy(x: x, y: y); ctx.rotate(by: ang); fill(CGPath(ellipseIn: CGRect(x: 0, y: -len * 0.2, width: len, height: len * 0.4), transform: nil), col) }
    }
    let stem = CGMutablePath(); stem.move(to: CGPoint(x: -20, y: 140)); stem.addQuadCurve(to: CGPoint(x: 250, y: 560), control: CGPoint(x: 150, y: 260))
    strokeP(stem, col, 4)
    for (k, side) in [(0, 1.0), (1, -1.0), (2, 1.0), (3, -1.0), (4, 1.0), (5, -1.0), (6, 1.0)] {
        let u = CGFloat(k) / 7, x = -20 + 270 * u + 40 * u * (1 - u), y = 140 + 420 * u * u + 120 * u * (1 - u)
        leaf(x, y, 92 - 6 * CGFloat(k), CGFloat(0.9 + 0.75 * side))
    }
}, 14, scale: 1)
/// The user's own photo as the background (the content sits straight on it): illustrative, a beige wall
/// in morning light with a plant's shadow. Any photo works; this one keeps the frame neutral.
func drawPhotoWall() {
    linear(nil, [C(0xEEE6DA), C(0xE7DDCF), C(0xDCD0BF)], CGPoint(x: 0, y: 0), CGPoint(x: 0, y: 874), [0, 0.55, 1])
    save { ctx.translateBy(x: 290, y: 200); ctx.rotate(by: -0.4); ctx.scaleBy(x: 1, y: 1.7); radial(.zero, 250, [C(0xFFFBF2, 0.9), C(0xFFFBF2, 0)]) }
    img(LEAVES, FULL_WALL, alpha: 0.16)
    radial(CGPoint(x: 60, y: 860), 420, [C(0xCDBEA8, 0.45), C(0xCDBEA8, 0)])
}
let FULL_WALL = CGRect(x: 0, y: 0, width: 402, height: 874)
let WALL = makeImage(1206, 2622) { _ in ctx.scaleBy(x: PX, y: PX); drawPhotoWall() }

// MARK: - 3D world
let R3 = S3D(width: W, height: H)
let CV_WALL = R3.canvas(width: 1206, height: 2622)     // full screen
let CV_BOX = R3.canvas(width: 1206, height: 2622)      // full screen
let CV_CLOCK = R3.canvas(width: 1206, height: 2622)    // full screen
let WID_R = CGRect(x: 50, y: 194, width: 302, height: 112)
let CV_WID = R3.canvas(width: 906, height: 336)
let LA_R = CGRect(x: 0, y: 576, width: 402, height: 200)
let CV_LA = R3.canvas(width: 1206, height: 600)

func layerMaterial(_ contents: Any, opaque: Bool) -> SCNMaterial {
    let m = SCNMaterial()
    m.lightingModel = .constant
    m.diffuse.contents = contents
    m.diffuse.mipFilter = .linear
    m.diffuse.maxAnisotropy = 8
    m.isDoubleSided = false
    if !opaque { m.blendMode = .alpha; m.transparencyMode = .aOne; m.writesToDepthBuffer = false }
    return m
}
/// A plane on the screen covering the pt rect `r` (top-left, y-down screen points). Returns the node (in mm).
func screenPlane(_ r: CGRect, corner: CGFloat, material: SCNMaterial, order: Int, dz: CGFloat = 0) -> SCNNode {
    let p = SCNPlane(width: r.width * MMPT, height: r.height * MMPT)
    p.cornerRadius = corner; p.cornerSegmentCount = 24
    p.materials = [material]
    let n = SCNNode(geometry: p)
    n.position = SCNVector3((r.midX - 201) * MMPT, (437 - r.midY) * MMPT, PH_D / 2 + 0.06 + dz)
    n.renderingOrder = order
    n.castsShadow = false
    return n
}
let FULL = CGRect(x: 0, y: 0, width: 402, height: 874)
/// Glass sheen: one soft diagonal band, added on top of the screen and slid with the camera angle.
let SHEEN = makeImage(512, 1024) { r in
    save {
        ctx.translateBy(x: r.midX, y: r.midY); ctx.rotate(by: -0.55)
        linear(nil, [C(0xFFFFFF, 0), C(0xFFFFFF, 0.05), C(0xFFFFFF, 0.10), C(0xFFFFFF, 0.035), C(0xFFFFFF, 0)],
               CGPoint(x: -150, y: 0), CGPoint(x: 150, y: 0), [0, 0.35, 0.5, 0.62, 1])
    }
}

struct Phone3D {
    let root: SCNNode
    let wall: SCNNode, box: SCNNode, clock: SCNNode, wid: SCNNode, la: SCNNode, glassTop: SCNNode, catcher: SCNNode
}
/// A plane that shows only the shadows falling on it (the capsule's shadow on the glass, on the floor).
func shadowCatcher(_ w: CGFloat, _ h: CGFloat) -> SCNNode {
    let p = SCNPlane(width: w, height: h)
    let m = SCNMaterial()
    m.lightingModel = .shadowOnly
    m.writesToDepthBuffer = false
    p.materials = [m]
    let n = SCNNode(geometry: p)
    n.castsShadow = false
    return n
}
func buildPhone() -> Phone3D {
    let root = SCNNode()
    let path = NSBezierPath(roundedRect: NSRect(x: -PH_W / 2, y: -PH_H / 2, width: PH_W, height: PH_H), xRadius: 12.4, yRadius: 12.4)
    path.flatness = 0.02
    let shape = SCNShape(path: path, extrusionDepth: PH_D)
    shape.chamferMode = .both; shape.chamferRadius = 2.0; shape.chamferProfile = s3dRoundProfile()
    // a soft, neutral titanium rim
    let ti = s3dPBR(NSColor(srgbRed: 0.74, green: 0.70, blue: 0.64, alpha: 1), metal: 1, rough: 0.3)
    let glassBlack = s3dPBR(NSColor(white: 0.012, alpha: 1), metal: 0, rough: 0.05)
    let back = s3dPBR(NSColor(srgbRed: 0.78, green: 0.75, blue: 0.70, alpha: 1), metal: 0, rough: 0.5)
    shape.materials = [glassBlack, back, ti, ti, ti]
    let body = SCNNode(geometry: shape); body.castsShadow = false
    root.addChildNode(body)
    func btn(_ x: CGFloat, _ y: CGFloat, _ len: CGFloat) {
        let b = SCNBox(width: 1.3, height: len, length: 3.0, chamferRadius: 0.55)
        b.materials = [ti]
        let n = SCNNode(geometry: b); n.position = SCNVector3(x, y, 0); n.castsShadow = false; root.addChildNode(n)
    }
    btn(-PH_W / 2 - 0.3, 44, 6.5); btn(-PH_W / 2 - 0.3, 27, 12); btn(-PH_W / 2 - 0.3, 12, 12)
    btn(PH_W / 2 + 0.3, 31, 19); btn(PH_W / 2 + 0.3, -26, 16)

    let wall = screenPlane(FULL, corner: SCR_R, material: layerMaterial(CV_WALL.texture, opaque: true), order: 1)
    let gm = SCNMaterial()
    gm.lightingModel = .constant; gm.diffuse.contents = SHEEN
    gm.diffuse.wrapS = .clamp; gm.diffuse.wrapT = .clamp
    gm.blendMode = .add; gm.writesToDepthBuffer = false
    let glassTop = screenPlane(FULL, corner: SCR_R, material: gm, order: 2)
    let box = screenPlane(FULL, corner: SCR_R, material: layerMaterial(CV_BOX.texture, opaque: false), order: 3, dz: 0.10)
    let clock = screenPlane(FULL, corner: SCR_R, material: layerMaterial(CV_CLOCK.texture, opaque: false), order: 5, dz: 0.16)
    let wid = screenPlane(WID_R, corner: 0, material: layerMaterial(CV_WID.texture, opaque: false), order: 6, dz: 0.22)
    let la = screenPlane(LA_R, corner: 0, material: layerMaterial(CV_LA.texture, opaque: false), order: 7, dz: 0.28)
    let catcher = shadowCatcher(PH_W - 5.4, PH_H - 6)
    catcher.position = SCNVector3(0, 0, PH_D / 2 + 0.06 + 0.45)
    catcher.renderingOrder = 20
    for n in [wall, glassTop, box, clock, wid, la, catcher] { root.addChildNode(n) }
    return Phone3D(root: root, wall: wall, box: box, clock: clock, wid: wid, la: la, glassTop: glassTop, catcher: catcher)
}
// STAGE is the world in millimetres: the phone, the capsule and the floor all live in it.
let STAGE: SCNNode = { let n = SCNNode(); n.scale = SCNVector3(0.001, 0.001, 0.001); return n }()
let PHONE = buildPhone()

/// The mascot: a two-tone candy capsule, MASCOT_TOP above, MASCOT_BOTTOM below. Swap the geometry for your own mascot.
/// Unit size: radius 1, overall length 3.6; the node's scale is millimetres per unit.
let CAP_HALF = 1.8
var CAP_MATS: [SCNMaterial] = []
func buildCapsule() -> SCNNode {
    let root = SCNNode()
    let r: CGFloat = 1, L: CGFloat = 1.6
    func candy(_ c: NSColor) -> SCNMaterial {
        let m = s3dPBR(c, metal: 0, rough: 0.22)
        m.clearCoat.contents = 1.0; m.clearCoatRoughness.contents = 0.04
        return m
    }
    let teal = candy(rgb(MASCOT_TOP))
    let green = candy(rgb(MASCOT_BOTTOM))
    for (sign, m) in [(1.0, teal), (-1.0, green)] {
        let cyl = SCNCylinder(radius: r, height: L / 2); cyl.radialSegmentCount = 96; cyl.materials = [m]
        let cn = SCNNode(geometry: cyl); cn.position = SCNVector3(0, CGFloat(sign) * L / 4, 0); root.addChildNode(cn)
        let sp = SCNSphere(radius: r); sp.segmentCount = 96; sp.materials = [m]
        let sn = SCNNode(geometry: sp); sn.position = SCNVector3(0, CGFloat(sign) * L / 2, 0); root.addChildNode(sn)
    }
    let seam = SCNTorus(ringRadius: r - 0.004, pipeRadius: 0.018)
    seam.materials = [s3dPBR(rgb(MASCOT_SEAM), metal: 0, rough: 0.4)]
    root.addChildNode(SCNNode(geometry: seam))
    CAP_MATS = [teal, green, seam.materials[0]]
    return root
}
let CAPSULE: SCNNode = {   // drawn after everything else, so its invisible depth in pass 1 punches no holes in the phone
    let n = buildCapsule()
    n.renderingOrder = 100; for c in n.childNodes { c.renderingOrder = 100 }
    return n
}()
let FLOOR_Y = -20.0, FLOOR_Z = 230.0                    // the floor the capsule bounces on in the opening and the end card
let FLOOR = { () -> SCNNode in
    let n = shadowCatcher(420, 420)
    n.eulerAngles = SCNVector3(-CGFloat.pi / 2, 0, 0)
    n.position = SCNVector3(0, CGFloat(FLOOR_Y), CGFloat(FLOOR_Z))
    return n
}()
let VERSION3D = s3dHeadline(APP_VERSION, font: NSFont(name: "SFProRounded-Heavy", size: 100) ?? font(100, .heavy, rounded: true), depth: 22, chamfer: 0,
                            flatness: 0.15, unit: 0.000235,
                            face: { let m = s3dPBR(rgb(MASCOT_TOP, 1.07), metal: 0, rough: 0.25); m.clearCoat.contents = 1.0; return m }(),
                            side: s3dPBR(rgb(MASCOT_TOP, 0.7), metal: 0, rough: 0.35),
                            edge: s3dPBR(NSColor(srgbRed: 0.85, green: 1.0, blue: 0.95, alpha: 1), metal: 0, rough: 0.2))

/// A bright, warm studio light probe (equirectangular, half-float): cream walls, a big soft key, a peach bounce.
func warmEnvironment(w: Int = 2048) -> CGImage {
    let h = w / 2
    let space = CGColorSpace(name: CGColorSpace.extendedLinearSRGB)!
    let info = CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.floatComponents.rawValue | CGBitmapInfo.byteOrder16Little.rawValue
    let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 16, bytesPerRow: 0, space: space, bitmapInfo: info)!
    func col(_ v: CGFloat, _ t: (CGFloat, CGFloat, CGFloat)) -> CGColor { CGColor(colorSpace: space, components: [v * t.0, v * t.1, v * t.2, 1])! }
    let g = CGGradient(colorsSpace: space, colors: [col(0.55, (1.0, 0.82, 0.70)), col(0.80, (1.0, 0.92, 0.84)), col(0.95, (1.0, 0.97, 0.92))] as CFArray,
                       locations: [0, 0.5, 1])!
    c.drawLinearGradient(g, start: CGPoint(x: 0, y: 0), end: CGPoint(x: 0, y: h), options: [])   // y up: floor → sky
    func box(_ u: CGFloat, _ v: CGFloat, _ bw: CGFloat, _ bh: CGFloat, _ val: CGFloat, _ t: (CGFloat, CGFloat, CGFloat)) {
        let r = CGRect(x: u * CGFloat(w) - bw * CGFloat(w) / 2, y: v * CGFloat(h) - bh * CGFloat(h) / 2, width: bw * CGFloat(w), height: bh * CGFloat(h))
        c.saveGState(); c.setShadow(offset: .zero, blur: 60, color: col(val, t)); c.setFillColor(col(val, t))
        c.addPath(CGPath(roundedRect: r, cornerWidth: 30, cornerHeight: 30, transform: nil)); c.fillPath(); c.restoreGState()
    }
    box(0.36, 0.70, 0.16, 0.30, 4.0, (1.0, 0.93, 0.82))     // big soft key, front-left, warm
    box(0.5, 0.94, 0.6, 0.10, 2.2, (1.0, 0.97, 0.92))       // overhead
    box(0.80, 0.58, 0.07, 0.40, 2.4, (1.0, 0.80, 0.68))     // peach rim, back-right
    box(0.08, 0.55, 0.10, 0.30, 1.6, (1.0, 0.95, 0.90))     // fill
    return c.makeImage()!
}

let KEY = SCNNode()
let SETUP3D: Void = {
    R3.scene.lightingEnvironment.contents = warmEnvironment()
    R3.scene.lightingEnvironment.intensity = 1.0
    R3.scene.rootNode.addChildNode(STAGE)
    STAGE.addChildNode(PHONE.root)
    STAGE.addChildNode(CAPSULE)
    STAGE.addChildNode(FLOOR)
    R3.cameraNode.addChildNode(VERSION3D)
    VERSION3D.castsShadow = false
    let key = SCNLight(); key.type = .directional; key.intensity = 700
    key.color = NSColor(srgbRed: 1.0, green: 0.94, blue: 0.86, alpha: 1)
    key.castsShadow = true
    key.shadowMapSize = CGSize(width: 4096, height: 4096)
    key.shadowRadius = 16; key.shadowSampleCount = 32
    key.shadowColor = NSColor(srgbRed: 0.40, green: 0.32, blue: 0.25, alpha: 0.30)
    key.orthographicScale = 0.09
    key.zNear = 0.005; key.zFar = 1.2
    key.shadowBias = 2
    KEY.light = key
    R3.scene.rootNode.addChildNode(KEY)
    let fill = SCNLight(); fill.type = .directional; fill.intensity = 260; fill.color = NSColor(srgbRed: 1.0, green: 0.86, blue: 0.80, alpha: 1)
    let fn = SCNNode(); fn.light = fill; fn.position = SCNVector3(0.8, 0.2, 0.6); fn.look(at: SCNVector3(0, 0, 0))
    R3.scene.rootNode.addChildNode(fn)
    let cam = R3.camera
    cam.wantsHDR = true; cam.wantsExposureAdaptation = false
    cam.bloomIntensity = 0
    cam.wantsDepthOfField = false
}()

// MARK: - motion: monotone cubic through keyframes
struct Key { let b: Double; let v: [Double] }
func track(_ ks: [Key], _ b: Double) -> [Double] {
    if b <= ks[0].b { return ks[0].v }
    if b >= ks[ks.count - 1].b { return ks[ks.count - 1].v }
    var i = 0
    while ks[i + 1].b < b { i += 1 }
    let k0 = ks[i], k1 = ks[i + 1], dt = k1.b - k0.b, u = (b - k0.b) / dt
    func slope(_ a: Int, _ c: Int, _ j: Int) -> Double { (ks[c].v[j] - ks[a].v[j]) / (ks[c].b - ks[a].b) }
    func tangent(_ k: Int, _ j: Int) -> Double {
        if k == 0 || k == ks.count - 1 { return 0 }
        let s0 = slope(k - 1, k, j), s1 = slope(k, k + 1, j)
        if s0 * s1 <= 0 { return 0 }
        return 2 / (1 / s0 + 1 / s1)
    }
    let h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u
    return (0..<k0.v.count).map { j in h00 * k0.v[j] + h10 * dt * tangent(i, j) + h01 * k1.v[j] + h11 * dt * tangent(i + 1, j) }
}
// camera orbit: yaw, pitch, distance (m), target x, y, z (m)
let CAM: [Key] = [
    Key(b: 0.0, v: [0.16, 0.13, 0.31, 0.000, 0.019, 0.230]),
    Key(b: 2.9, v: [0.08, 0.12, 0.30, 0.000, 0.019, 0.230]),
    Key(b: 4.4, v: [-0.20, 0.06, 0.28, 0.004, -0.016, 0.0]),
    Key(b: 8.6, v: [-0.13, 0.05, 0.27, 0.005, -0.019, 0.0]),
    Key(b: 10.6, v: [-0.08, 0.05, 0.27, 0.005, -0.019, 0.0]),
    Key(b: 11.9, v: [0.02, 0.05, 0.31, 0.003, 0.018, 0.0]),
    Key(b: 12.6, v: [0.06, 0.05, 0.30, 0.003, 0.022, 0.0]),
    Key(b: 13.5, v: [0.17, 0.03, 0.235, 0.004, 0.063, 0.0]),
    Key(b: 15.0, v: [0.13, 0.03, 0.235, 0.004, 0.061, 0.0]),
    Key(b: 16.2, v: [-0.13, 0.05, 0.255, 0.000, 0.016, 0.0]),
    Key(b: 19.2, v: [-0.03, 0.05, 0.25, 0.004, 0.016, 0.0]),
    Key(b: 20.6, v: [0.12, 0.05, 0.26, 0.001, 0.016, 0.0]),
    Key(b: 21.6, v: [0.13, 0.05, 0.265, 0.001, 0.017, 0.0]),
    Key(b: 23.4, v: [-0.08, 0.06, 0.55, 0.000, 0.026, 0.0]),
    Key(b: 25.9, v: [-0.04, 0.06, 0.56, 0.000, 0.026, 0.0]),
    Key(b: 28.0, v: [0.10, 0.12, 0.31, 0.000, -0.012, 0.230]),
    Key(b: 32.0, v: [0.02, 0.11, 0.31, 0.000, -0.012, 0.230]),
]
var CAM_P = SIMD3<Double>(0, 0, 1), CAM_T = SIMD3<Double>(0, 0, 0)
/// Project a STAGE point (mm) to frame pixels, with the camera of the current frame.
func proj(_ p: SIMD3<Double>) -> CGPoint {
    let X = p * 0.001
    let f = simd_normalize(CAM_T - CAM_P), r = simd_normalize(simd_cross(f, SIMD3<Double>(0, 1, 0))), u = simd_cross(r, f)
    let d = X - CAM_P
    let zc = simd_dot(d, f), k = Double(FH / 2) / 0.24
    return CGPoint(x: CX + CGFloat(simd_dot(d, r) / zc * k), y: CY - CGFloat(simd_dot(d, u) / zc * k))
}

// MARK: - the phone's motion
func phoneRise(_ b: Double) -> Double { oCubic(pr(b, 2.7, 1.35)) }
func phoneSink(_ b: Double) -> Double { iCubic(pr(b, 26.3, 1.35)) }
/// Where the phone is (mm, STAGE). Only the float moves it while the capsule is on it.
func phoneOff(_ b: Double) -> SIMD3<Double> {
    SIMD3(0, -240 * (1 - phoneRise(b)) + 1.1 * sin(b * 0.9) - 420 * phoneSink(b), -60 * phoneSink(b))
}

// MARK: - surfaces the capsule stands on (screen points → STAGE mm)
let GLASS_Z = Double(PH_D / 2) + 0.06
let SZ_HERO = 9.5, SZ_LA = 4.2, SZ_TOP = 3.4, SZ_BOX = 2.9
func scrX(_ x: Double) -> Double { (x - 201) * Double(MMPT) }
func scrY(_ y: Double) -> Double { (437 - y) * Double(MMPT) }
func onGlass(_ x: Double, _ y: Double, _ size: Double, _ b: Double) -> SIMD3<Double> {
    SIMD3(scrX(x), scrY(y), GLASS_Z + size + 0.8) + phoneOff(b)
}
// Live Activity card: slides up at 4, knocked by each landing, leaves at 13
let LA_X = 300.0
func laIn(_ b: Double) -> Double { b < 3.95 ? 0 : spring(secs(b - 3.95), k: 6, w: 9) }
func laOut(_ b: Double) -> Double { ioCubic(pr(b, 13.0, 0.55)) }
func cardTop(_ b: Double) -> Double {
    var y = 600 + 90 * (1 - laIn(b)) + 210 * laOut(b)
    for (at, a) in [(4.5, 7.0), (9.5, -2.5), (10.7, 5.0), (11.5, -2.5), (12.5, 5.0), (12.75, -2.0)] { y += knock(b, at, a) }
    return y
}
func standCard(_ b: Double) -> SIMD3<Double> { onGlass(LA_X, cardTop(b), SZ_LA, b) }
func standButton(_ b: Double) -> SIMD3<Double> { onGlass(245, 714, SZ_LA, b) }   // left of the timer, so "8:00 AM" stays readable
// head-bump under the Last Dose widget: the capsule's top touches the widget's bottom edge (y 286)
func bumpPoint(_ b: Double) -> SIMD3<Double> {
    var p = onGlass(150, 286, SZ_LA, b); p.y -= 2 * CAP_HALF * SZ_LA; return p
}
func standTop(_ b: Double) -> SIMD3<Double> { SIMD3(scrX(LA_X), Double(PH_H) / 2, 0) + phoneOff(b) }
// pill box lids (sample app geometry in mockup units u = 1.675 pt)
let UU: CGFloat = 1.675
func ux(_ u: CGFloat) -> CGFloat { u * UU }
func uy(_ u: CGFloat) -> CGFloat { 312.9 + (u - 186.8) * UU }
let LANDS: [Double] = (0..<6).map { sw(16 + Double($0) * 0.5) }      // Sunday … Friday
let B_TODAY = 20.0
func lidCX(_ d: Int) -> Double { Double(ux(38.8 + CGFloat(d) * 27.1) + ux(24.4) / 2) }
func lidDip(_ d: Int, _ b: Double) -> Double {
    var y = 0.0
    if d < 6 { y += knock(b, LANDS[d], 5) }
    if d == 6 { y += knock(b, B_TODAY, 4) + knock(b, 24.0, -1.5) + knock(b, 24.5, 3) }
    return y
}
func todayOpen(_ b: Double) -> Double { b < B_TODAY ? 0 : spring(secs(b - B_TODAY), k: 6, w: 13) }
func standLid(_ d: Int, _ b: Double) -> SIMD3<Double> {
    var x = lidCX(d), y = Double(uy(213.8)) + lidDip(d, b)
    if d == 6 {   // today's lid lifts 5 u and tilts −9° about its centre: its top centre moves with it
        let o = todayOpen(b), th = -9.0 * .pi / 180 * o, hh = 11.0 * Double(UU)
        y += -5 * Double(UU) * o + hh - hh * cos(th)
        x += hh * sin(th)
    }
    return onGlass(x, y, SZ_BOX, b)
}
let FLOOR_PT = SIMD3<Double>(0, FLOOR_Y, FLOOR_Z)

// MARK: - the capsule's choreography
struct Hop {
    let b0: Double, b1: Double
    let from: (Double) -> SIMD3<Double>, to: (Double) -> SIMD3<Double>
    let h: Double, bulge: Double, flips: Double, s0: Double, s1: Double
    var kind = 0              // 0 arc · 1 fall from rest · 2 rise to a stop (the head-bump)
    var land = 0.32           // squash on landing
}
let HOPS: [Hop] = [
    Hop(b0: 0.0, b1: 1.0, from: { _ in FLOOR_PT + SIMD3(0, 120, 0) }, to: { _ in FLOOR_PT }, h: 0, bulge: 0, flips: 0, s0: SZ_HERO, s1: SZ_HERO, kind: 1, land: 0.36),
    Hop(b0: 1.0, b1: 1.75, from: { _ in FLOOR_PT }, to: { _ in FLOOR_PT }, h: 24, bulge: 0, flips: 0, s0: SZ_HERO, s1: SZ_HERO, land: 0.24),
    Hop(b0: 1.75, b1: 2.25, from: { _ in FLOOR_PT }, to: { _ in FLOOR_PT }, h: 8, bulge: 0, flips: 0, s0: SZ_HERO, s1: SZ_HERO, land: 0.12),
    Hop(b0: 3.25, b1: 4.5, from: { _ in FLOOR_PT }, to: standCard, h: 20, bulge: 0, flips: 1, s0: SZ_HERO, s1: SZ_LA, land: 0.3),
    Hop(b0: 9.5, b1: 10.0, from: standCard, to: standButton, h: 20, bulge: 0, flips: 0, s0: SZ_LA, s1: SZ_LA, land: 0.42),
    Hop(b0: 10.2, b1: 10.7, from: standButton, to: standCard, h: 26, bulge: 0, flips: 0, s0: SZ_LA, s1: SZ_LA, land: 0.22),
    Hop(b0: 11.5, b1: 12.0, from: standCard, to: bumpPoint, h: 0, bulge: 6, flips: 0, s0: SZ_LA, s1: SZ_LA, kind: 2, land: 0),
    Hop(b0: 12.0, b1: 12.5, from: bumpPoint, to: standCard, h: 0, bulge: 0, flips: 0, s0: SZ_LA, s1: SZ_LA, kind: 1, land: 0.26),
    Hop(b0: 12.75, b1: 13.5, from: standCard, to: standTop, h: 34, bulge: 32, flips: -1, s0: SZ_LA, s1: SZ_TOP, land: 0.28),
    Hop(b0: 15.25, b1: 16.0, from: standTop, to: { standLid(0, $0) }, h: 14, bulge: 22, flips: 0, s0: SZ_TOP, s1: SZ_BOX, land: 0.24),
] + (0..<5).map { k in
    Hop(b0: LANDS[k] + 0.07, b1: LANDS[k + 1], from: { standLid(k, $0) }, to: { standLid(k + 1, $0) }, h: 8.5, bulge: 0, flips: 0, s0: SZ_BOX, s1: SZ_BOX, land: 0.2)
} + [
    Hop(b0: 19.25, b1: B_TODAY, from: { standLid(5, $0) }, to: { standLid(6, $0) }, h: 22, bulge: 0, flips: -1, s0: SZ_BOX, s1: SZ_BOX, land: 0.3),
    Hop(b0: 24.0, b1: 24.5, from: { standLid(6, $0) }, to: { standLid(6, $0) }, h: 6, bulge: 0, flips: 0, s0: SZ_BOX, s1: SZ_BOX, land: 0.18),
    Hop(b0: 26.0, b1: 28.0, from: { standLid(6, $0) }, to: { _ in FLOOR_PT }, h: 70, bulge: 0, flips: -2, s0: SZ_BOX, s1: SZ_HERO, land: 0.36),
    Hop(b0: 28.0, b1: 28.6, from: { _ in FLOOR_PT }, to: { _ in FLOOR_PT }, h: 14, bulge: 0, flips: 0, s0: SZ_HERO, s1: SZ_HERO, land: 0.16),
]
struct CapPose { var p: SIMD3<Double>; var size: Double; var sy: Double; var tilt: Double }
/// The capsule at beat b: position of its bottom contact point (mm), size, squash/stretch along its axis, tilt in the screen plane.
func capsulePose(_ b: Double) -> CapPose {
    for (i, h) in HOPS.enumerated() where b >= h.b0 && b < h.b1 {
        let u = (b - h.b0) / (h.b1 - h.b0)
        let a = h.from(h.b0), z = h.to(h.b1)
        var p = a + (z - a) * u
        switch h.kind {
        case 1: p.y = a.y + (z.y - a.y) * u * u
        case 2: p.y = a.y + (z.y - a.y) * (1 - (1 - u) * (1 - u))
        default: p.y += h.h * 4 * u * (1 - u)
        }
        p.z += h.bulge * 4 * u * (1 - u)
        let size = lerp(h.s0, h.s1, ioCubic(u))
        let stretch = h.kind == 2 ? 0.14 * (1 - u) : (h.kind == 1 ? 0.12 * u : 0.15 * pow(abs(2 * u - 1), 1.5))
        var tilt = 2 * .pi * h.flips * ioCubic(u)
        if i == 0 { tilt = 0.25 * (1 - u) }
        return CapPose(p: p, size: size, sy: 1 + stretch, tilt: tilt)
    }
    if b < HOPS[0].b0 { return CapPose(p: HOPS[0].from(0), size: SZ_HERO, sy: 1, tilt: 0.25) }
    // standing on the surface of the last landing
    var last = HOPS[0]
    for h in HOPS where h.b1 <= b { last = h }
    let p = last.to(b), size = last.s1
    var sy = 1.0, tilt = 0.0
    let t = secs(b - last.b1)
    sy -= last.land * exp(-t / 0.11) * cos(2 * .pi * t / 0.32)
    // crouch before the next jump
    if let next = HOPS.first(where: { $0.b0 >= b }), next.b0 - b < 0.28, next.b0 - last.b1 > 0.2 {
        sy -= 0.2 * oCubic(1 - (next.b0 - b) / 0.28)
    }
    // character beats while standing
    if b > 2.25 && b < 3.25 { sy += 0.02 * sin((b - 2.25) * 5); tilt = -0.06 * sin((b - 2.25) * 2.4) }
    if b > 4.5 && b < 9.5 {
        for i in 0..<6 {   // foot taps on the woodblock 8ths while the countdown time-lapses
            let at = sw(5 + Double(i) * 0.5)
            if b >= at { let x = secs(b - at); tilt += (i % 2 == 0 ? 0.1 : -0.1) * exp(-x / 0.12) * sin(.pi * min(1, x / 0.14)); sy -= 0.06 * exp(-x / 0.08) }
        }
        tilt += 0.14 * ioCubic(pr(b, 7.8, 0.6))          // leans toward the button for "3, 2…"
        sy -= 0.06 * ioCubic(pr(b, 8.0, 0.2)) + 0.07 * ioCubic(pr(b, 9.0, 0.2))
    }
    if b > 10.7 && b < 11.25 { tilt += 0.2 * sin(2 * .pi * (b - 10.7) / 0.36) * (1 - pr(b, 10.7, 0.55)) }   // happy wiggle
    if b > 13.5 && b < 15.25 { tilt += 0.07 * sin((b - 13.5) * 3.2) }                                   // swaying while time flies
    if b >= B_TODAY && b < 26 { tilt += 9.0 * .pi / 180 * todayOpen(b) + 0.05 * sin((b - 20) * 2.2) }  // rides today's lid
    if b > 28.6 { sy += 0.015 * sin((b - 28.6) * 3); tilt = 0.05 * sin((b - 28.6) * 1.6) }
    return CapPose(p: p, size: size, sy: sy, tilt: tilt)
}

func v3(_ x: Double, _ y: Double, _ z: Double) -> SCNVector3 { SCNVector3(CGFloat(x), CGFloat(y), CGFloat(z)) }
func q(_ angle: Double, _ x: Float, _ y: Float, _ z: Float) -> simd_quatf { simd_quatf(angle: Float(angle), axis: simd_normalize(SIMD3<Float>(x, y, z))) }

var PHONE_HIDDEN = true, FLOOR_HIDDEN = true, VERSION_HIDDEN = true
func pose3D(_ b: Double) {
    let c = track(CAM, b)
    let yaw = c[0] + 0.01 * sin(b * 0.45), pitch = c[1], dist = c[2]
    CAM_T = SIMD3(c[3], c[4], c[5])
    CAM_P = CAM_T + SIMD3(dist * sin(yaw) * cos(pitch), dist * sin(pitch), dist * cos(yaw) * cos(pitch))
    R3.cameraNode.position = v3(CAM_P.x, CAM_P.y, CAM_P.z)
    R3.cameraNode.lookAt(v3(CAM_T.x, CAM_T.y, CAM_T.z))

    // phone: rises from below behind the capsule, floats, sinks away for the end card
    let po = phoneOff(b), rise = phoneRise(b), sink = phoneSink(b)
    PHONE.root.position = v3(po.x, po.y, po.z)
    PHONE.root.simdOrientation = q(0.7 * (1 - rise) + 0.6 * sink, 0, 1, 0) * q(-0.35 * (1 - rise) - 0.5 * sink, 1, 0, 0)
    PHONE_HIDDEN = b < 2.7 || b > 27.7
    // the Last Dose widget gets bumped from below at 12 and pops
    let bump = knock(b, B_BUMP, 1, period: 0.34, decay: 0.14)
    PHONE.wid.position.y = CGFloat((437 - WID_R.midY) * MMPT) + CGFloat(1.6 * bump)
    let ws = 1 + 0.05 * bump
    PHONE.wid.scale = v3(ws, ws, 1)

    // capsule: the pose is its bottom contact point; the node sits at its centre
    let cp = capsulePose(b)
    let sy = cp.sy, sx = 1 / sqrt(max(0.4, sy))
    let up = SIMD3<Double>(-sin(cp.tilt), cos(cp.tilt), 0)
    let centre = cp.p + up * (CAP_HALF * cp.size * sy)
    CAPSULE.position = v3(centre.x, centre.y, centre.z)
    CAPSULE.scale = v3(cp.size * sx, cp.size * sy, cp.size * sx)
    CAPSULE.simdOrientation = q(cp.tilt, 0, 0, 1) * q(0.4 + b * 0.35, 0, 1, 0)
    FLOOR_HIDDEN = !(b < 3.7 || b > 26.5)

    // the key light follows the capsule so its shadow map stays sharp around it
    let world = centre * 0.001
    let dir = simd_normalize(SIMD3<Double>(-0.42, 0.78, 0.62))
    KEY.position = v3(world.x + dir.x * 0.5, world.y + dir.y * 0.5, world.z + dir.z * 0.5)
    KEY.look(at: v3(world.x, world.y, world.z))

    // 3D version number on the end card
    let vp = pr(b, 28.75, 0.8)
    VERSION_HIDDEN = vp <= 0
    let vs = 0.000205 * max(0.001, oBack(vp, 1.3))
    VERSION3D.scale = v3(vs, vs, vs)
    VERSION3D.position = v3(0, -0.041, -0.30)
    VERSION3D.simdOrientation = q(0.7 * (1 - oExpo(vp)) - 0.18 + 0.07 * sin(b * 0.6), 0, 1, 0) * q(-0.12, 1, 0, 0)

    // the sheen slides across the glass as the view angle changes
    let rel = c[0] - 0.7 * (1 - rise)
    PHONE.glassTop.geometry?.firstMaterial?.diffuse.contentsTransform = SCNMatrix4MakeTranslation(CGFloat(-0.9 * rel), CGFloat(0.25 * rel), 0)
}

// MARK: - screen layers (drawn in screen points)
func drawInto(_ c: S3DCanvas, origin: CGPoint, _ f: () -> Void) {
    let saved = ctx, sa = curA
    c.update { cg in
        ctx = cg; curA = 1
        ctx.scaleBy(x: PX, y: PX); ctx.translateBy(x: -origin.x, y: -origin.y)
        f()
    }
    ctx = saved; curA = sa
}
var layerKeys: [Int: String] = [:]
func refresh(_ id: Int, _ c: S3DCanvas, origin: CGPoint, key: String, _ f: () -> Void) {
    if layerKeys[id] == key { return }
    layerKeys[id] = key
    drawInto(c, origin: origin, f)
}
func wake(_ b: Double) -> Double { oCubic(pr(b, 2.85, 0.5)) }   // raise to wake

// L0 · wallpaper, Dynamic Island
func wallLayer(_ b: Double) {
    let w = wake(b)
    img(WALL, FULL)
    if w < 1 { fillRect(FULL, C(0x000000, 1 - w)) }
    fill(rr(CGRect(x: 138, y: 11, width: 126, height: 37), 18.5), C(0x000000))
}

// L1 · sample week pill box (light ink), in mockup units u. Builds in at 14.8; the capsule's hops knock each lid.
let LIDS: [UInt32] = [0xF4A3A0, 0xF7C08A, 0xF2D875, 0xA6DB9C, 0x9CC8F0, 0xB8A6EC, 0xF0A6CF]
let DAYS: [(String, String)] = [("S", "11"), ("M", "12"), ("T", "13"), ("W", "14"), ("T", "15"), ("F", "16"), ("S", "17")]
let DEEP: [UInt32] = [0x2FB3A6, 0x5B8FEA, 0xF09A45, 0xE9668A]   // tablet, pill, capsule, injection (deep, for light backgrounds)
func weekCell(_ row: Int, _ day: Int) -> [Int] {
    switch row {
    case 0: return day == 1 ? [0, 3] : [0]       // AM: Metformin, Methotrexate on Mondays
    case 1: return [1]                           // NOON: Lisinopril
    case 2: return day == 3 || day == 6 ? [2] : [] // PM: Vitamin D, Wed + Sat
    default: return [0]                          // BED: Atorvastatin
    }
}
func lidPath(_ r: CGRect, top: CGFloat, bot: CGFloat) -> CGPath {
    let p = CGMutablePath()
    p.move(to: CGPoint(x: r.minX + top, y: r.minY))
    p.addLine(to: CGPoint(x: r.maxX - top, y: r.minY)); p.addArc(tangent1End: CGPoint(x: r.maxX, y: r.minY), tangent2End: CGPoint(x: r.maxX, y: r.minY + top), radius: top)
    p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - bot)); p.addArc(tangent1End: CGPoint(x: r.maxX, y: r.maxY), tangent2End: CGPoint(x: r.maxX - bot, y: r.maxY), radius: bot)
    p.addLine(to: CGPoint(x: r.minX + bot, y: r.maxY)); p.addArc(tangent1End: CGPoint(x: r.minX, y: r.maxY), tangent2End: CGPoint(x: r.minX, y: r.maxY - bot), radius: bot)
    p.addLine(to: CGPoint(x: r.minX, y: r.minY + top)); p.addArc(tangent1End: CGPoint(x: r.minX, y: r.minY), tangent2End: CGPoint(x: r.minX + top, y: r.minY), radius: top)
    p.closeSubpath()
    return p
}
func weekBox(_ b: Double) {
    let head = oCubic(pr(b, 14.8, 0.5))
    guard head > 0 else { return }
    save {
        setA(CGFloat(head))
        text("PILL BOX", font(9.5 * UU, .semibold), ux(16), uy(196), .solid(C(INKL)), kern: 1.2 * UU)
        text("Oct 11 – 17 · 24 doses", font(9.5 * UU, .regular), ux(228), uy(196), align: 1, .solid(C(INKL, 0.75)))
        fillRect(CGRect(x: ux(16), y: uy(203.6), width: ux(212), height: 0.5 * UU), C(INKL, 0.2))
    }
    let bp = oExpo(pr(b, 14.95, 0.7))
    guard bp > 0 else { return }
    let box = CGRect(x: ux(10.4), y: uy(209), width: ux(219.6), height: 149 * UU)
    save {
        setA(CGFloat(cl(bp * 1.6)))
        scaleAbout(box.midX, box.midY, CGFloat(0.94 + 0.06 * bp))
        save { ctx.setShadow(offset: CGSize(width: 0, height: 4 * UU), blur: 7 * UU * 2, color: C(SHADE, 0.12)); fill(rr(box, 14 * UU), C(0xFFFFFF, 0.5)) }
        strokeP(rr(box.insetBy(dx: 0.5, dy: 0.5), 14 * UU), C(0xFFFFFF), 1 * UU)
        for (k, lab) in ["AM", "NOON", "PM", "BED"].enumerated() {
            let cy = uy(238.7 + CGFloat(k) * 29 + 13)
            text(lab, font(6.5 * UU, .bold), ux(34.5), cy + 2.3 * UU, align: 1, .solid(C(INKL, 0.6)))
        }
        let open = todayOpen(b)
        let flashToday = oCubic(pr(b, B_TODAY, 0.3))
        for d in 0..<7 {
            let st = 15.05 + Double(d) * 0.08
            let dp = b < st ? 0 : spring(secs(b - st), k: 7, w: 13)
            guard dp > 0.001 else { continue }
            let today = d == 6
            // past days sit at 50 %; a visit from the capsule brightens the column for a moment
            let visit = d < 6 && b >= LANDS[d] ? exp(-secs(b - LANDS[d]) / 0.35) : 0
            let colA: CGFloat = today ? 1 : CGFloat(0.5 + 0.4 * visit)
            let x = ux(38.8 + CGFloat(d) * 27.1), cw = ux(24.4)
            let dip = CGFloat(lidDip(d, b))
            save {
                setA(CGFloat(cl(dp * 2)) * colA)
                ctx.translateBy(x: 0, y: CGFloat(1 - dp) * -26 * UU)
                for row in 0..<4 {
                    let cr = CGRect(x: x, y: uy(238.7 + CGFloat(row) * 29), width: cw, height: 26 * UU)
                    let white = today ? flashToday : 0
                    fill(rr(cr, 5 * UU), white > 0 ? mix(LIDS[d], 0xFFFFFF, white, 0.26 + 0.74 * white) : C(LIDS[d], 0.26))
                    strokeP(rr(cr.insetBy(dx: 0.5 * UU, dy: 0.5 * UU), 5 * UU), white > 0 ? mix(LIDS[d], 0xFFFFFF, white, 0.75 + 0.25 * white) : C(LIDS[d], 0.75), 1 * UU)
                    let forms = weekCell(row, d)
                    for (k, f) in forms.enumerated() {
                        let ox = forms.count == 1 ? 0 : (CGFloat(k) - 0.5) * 10.5 * UU
                        formGlyph(f, CGPoint(x: cr.midX + ox, y: cr.midY), 9 * UU, C(DEEP[f]))
                    }
                }
                var lr = CGRect(x: x, y: uy(213.8) + dip, width: cw, height: 22 * UU)
                save {
                    if today && open > 0 {
                        lr = lr.offsetBy(dx: 0, dy: CGFloat(-5 * open) * UU)
                        ctx.translateBy(x: lr.midX, y: lr.midY); ctx.rotate(by: CGFloat(-9 * open * .pi / 180)); ctx.translateBy(x: -lr.midX, y: -lr.midY)
                        ctx.setShadow(offset: CGSize(width: 0, height: 6 * UU * CGFloat(min(1, open))), blur: 8 * UU, color: C(SHADE, 0.26 * min(1, open)))
                    }
                    let lp = lidPath(lr, top: 7 * UU, bot: 4 * UU)
                    fill(lp, C(LIDS[d]))
                    ctx.setShadow(offset: .zero, blur: 0, color: nil)
                    save { ctx.addPath(lp); ctx.clip(); fillRect(CGRect(x: lr.minX, y: lr.maxY - 2 * UU, width: lr.width, height: 2 * UU), C(0x000000, 0.08)) }
                    text(DAYS[d].0, font(8.5 * UU, .heavy), lr.midX, lr.minY + 10.5 * UU, align: 0.5, .solid(C(0x2B2433)))
                    text(DAYS[d].1, font(7 * UU, .semibold), lr.midX, lr.minY + 18.6 * UU, align: 0.5, .solid(C(0x2B2433, 0.75)))
                }
            }
        }
    }
    let lg = oCubic(pr(b, 15.7, 0.5))
    if lg > 0 {
        save {
            setA(CGFloat(lg))
            formGlyph(3, CGPoint(x: ux(21), y: uy(370.5)), 9 * UU, C(DEEP[3]))
            text("Methotrexate", font(9 * UU, .medium), ux(27), uy(373.6), .solid(C(INKL)))
            formGlyph(2, CGPoint(x: ux(99.5), y: uy(370.5)), 9 * UU, C(DEEP[2]))
            text("Vitamin D", font(9 * UU, .medium), ux(105.5), uy(373.6), .solid(C(INKL)))
        }
    }
}

// L2 · clock (iOS draws this part: status bar, padlock, date, time, bottom controls). Dark on a light photo.
func clockLayer(_ b: Double) {
    let w = CGFloat(wake(b))
    guard w > 0.001 else { return }
    save {
        setA(w)
        let s = simTime(b)
        sym("wifi", 13, CGPoint(x: 330, y: 30), C(LOCK_INK), weight: .semibold)
        sym("battery.100percent", 15, CGPoint(x: 364, y: 30), C(LOCK_INK), weight: .regular)
        sym("lock.fill", 15, CGPoint(x: 201, y: 68), C(LOCK_INK, 0.9))
        text("Saturday, October 17", font(21, .semibold), 201, 106, align: 0.5, .solid(C(LOCK_INK, 0.85)))
        text(clockStr(s), font(112, .semibold), 201, 202, align: 0.5, .solid(C(LOCK_INK, 0.9)), kern: -3.2)
        for (x, name) in [(62.0, "flashlight.off.fill"), (340.0, "camera.fill")] {
            fill(circlePath(CGPoint(x: x, y: 806), 25), C(0x000000, 0.10))
            sym(name, 17, CGPoint(x: x, y: 806), C(LOCK_INK, 0.85))
        }
        fill(rr(CGRect(x: 134, y: 859, width: 134, height: 5), 2.5), C(LOCK_INK, 0.85))
    }
}

// L3 · Last Dose widgets: accessoryRectangular + accessoryCircular. Flips to "now" on the bump.
func widgetLayer(_ b: Double) {
    let w = CGFloat(wake(b))
    guard w > 0.001 else { return }
    let s = simTime(b)
    let flipT = oCubic(pr(b, B_BUMP, 0.22))
    let prevElapsed = s + 86400 - (21 * 3600 + 30 * 60)     // Atorvastatin, 9:30 PM yesterday
    let nowElapsed = max(0, s - T_DUE)                       // Metformin, logged at 8:00 AM
    for (k, a) in [(0, 1 - flipT), (1, flipT)] where a > 0.001 {
        let after = k == 1
        let rel = after ? relText(nowElapsed) : relText(prevElapsed)
        let line3 = after ? "Metformin · 8:00 AM" : "Atorvastatin · 9:30 PM"
        let ring = after ? nowElapsed / 86400 : prevElapsed / 86400
        save {
            setA(w * CGFloat(a))
                        let rx: CGFloat = 79, ry: CGFloat = 214
            sym("checkmark.circle.fill", 11, CGPoint(x: rx + 6, y: ry + 17.5), C(LOCK_INK, 0.62), weight: .bold)
            text("LAST DOSE", rfont(12, .bold), rx + 15.5, ry + 21.8, .solid(C(LOCK_INK, 0.62)), kern: 0.6)
            text(rel, rfont(17, .bold), rx, ry + 43, .solid(C(LOCK_INK, 0.92)))
            text(line3, rfont(12, .medium), rx, ry + 60, .solid(C(LOCK_INK, 0.85)))
            let cc = CGPoint(x: 287, y: 250)
            strokeP(circlePath(cc, 32.5), C(LOCK_INK, 0.18), 5.5)
            if ring > 0.002 {
                let path = CGMutablePath()
                path.addArc(center: cc, radius: 32.5, startAngle: -.pi / 2, endAngle: -.pi / 2 + CGFloat(ring) * 2 * .pi, clockwise: false)
                ctx.addPath(path); ctx.setStrokeColor(C(LOCK_INK, 0.92)); ctx.setLineWidth(5.5); ctx.setLineCap(.round); ctx.strokePath()
            }
            sym(after ? "checkmark" : "calendar", 10, CGPoint(x: cc.x, y: cc.y - 9), C(LOCK_INK, 0.92), weight: .heavy)
            text(after ? "8:00 AM" : "9:30 PM", rfont(12, .bold), cc.x, cc.y + 12, align: 0.5, .solid(C(LOCK_INK, 0.92)))
        }
    }
}

// L4 · Live Activity card, light palette (sample app)
func laLayer(_ b: Double) {
    let w = CGFloat(wake(b))
    let a = CGFloat(cl(pr(b, 3.95, 0.25))) * CGFloat(1 - laOut(b)) * w
    guard a > 0.001 else { return }
    let s = simTime(b)
    let taken = b >= B_TAKEN
    let acc = LA_DUE
    let collapse = ioCubic(pr(b, B_TAKEN + 0.1, 0.45))
    let btnFade = oCubic(pr(b, B_TAKEN + 0.05, 0.16))
    let h = CGFloat(148 - 50 * collapse)
    let top = CGFloat(cardTop(b))
    let card = CGRect(x: 10, y: top, width: 382, height: h)
    save {
        setA(a)
        save { ctx.setShadow(offset: CGSize(width: 0, height: 5), blur: 14, color: C(SHADE, 0.18)); fill(rr(card, 24), C(LA_BG)) }
        save {
            ctx.addPath(rr(card, 24)); ctx.clip()
            linear(nil, [C(LA_TOP), C(LA_BG)], CGPoint(x: 0, y: card.minY), CGPoint(x: 0, y: card.maxY))
            radial(CGPoint(x: card.maxX, y: card.minY), 220, [C(acc, 0.22), C(acc, 0)])
        }
        // icon: Metformin's colour (tablet), white glyph, 2 pt inner stroke
        let ic = CGPoint(x: card.minX + 16 + 22, y: top + 14 + 22)
        fill(circlePath(ic, 22), C(FORM_TABLET))
        strokeP(circlePath(ic, 21), C(0xFFFFFF, 0.35), 2)
        tabletGlyph(ic, 22, C(0xFFFFFF))
        // status chip + timer
        let x0 = card.minX + 16 + 44 + 12, x1 = card.maxX - 16
        let sy = top + 14 + 15.5
        let label = taken ? "Taken" : "Due at 8:00 AM", icon = taken ? "checkmark.circle.fill" : "clock.fill"
        let lt = tp(label, rfont(12, .bold))
        let chip = CGRect(x: x0, y: sy - 10, width: 8 + 11 + 4 + lt.width + 8, height: 20)
        fill(rr(chip, 10), C(acc, 0.16))
        sym(icon, 10, CGPoint(x: chip.minX + 8 + 5.5, y: sy), C(acc), weight: .bold)
        drawTP(lt, chip.minX + 8 + 11 + 4, sy + 4.2, .solid(C(acc)))
        let timer: String
        if taken { timer = "8:00 AM" } else { let left = max(0, Int(ceil(T_DUE - s))); timer = "\(left / 60):" + String(format: "%02d", left % 60) }
        text(timer, rmono(26, .bold), x1, sy + 9.4, align: 1, .solid(C(acc)), kern: 0.001)
        let nt = tp("Metformin", rfont(15, .semibold))
        drawTP(nt, x0, sy + 15.5 + 4 + 16, .solid(C(LA_PRIMARY)))
        text(" · 1 tablet", rfont(15, .regular), x0 + nt.width, sy + 15.5 + 4 + 16, .solid(C(LA_PRIMARY, 0.62)))
        // progress: from the card's start (7:45) to the dose time; full once taken
        let by = top + 14 + 55 + 10
        let bar = CGRect(x: card.minX + 16, y: by, width: card.width - 32, height: 5)
        let frac = taken ? 1.0 : cl((s - (T_DUE - 900)) / 900)
        fill(rr(bar, 2.5), C(LA_PRIMARY, 0.1))
        fill(rr(CGRect(x: bar.minX, y: bar.minY, width: bar.width * CGFloat(frac), height: 5), 2.5), C(acc))
        // the Taken button (gone once taken)
        let btnA = 1 - btnFade
        if btnA > 0.01 {
            ctx.addPath(rr(card, 24)); ctx.clip()
            let press = pr(b, B_TAKEN - 0.04, 0.06) * (1 - pr(b, B_TAKEN + 0.1, 0.2))
            var btn = CGRect(x: card.minX + 16, y: by + 5 + 10, width: card.width - 32, height: 40)
            btn = btn.insetBy(dx: CGFloat(6 * press), dy: CGFloat(2.5 * press))
            save {
                setA(CGFloat(btnA))
                fill(rr(btn, btn.height / 2), C(mixU(acc, 0x000000, 0.16 * press)))
                let tt = tp("Taken", rfont(15, .bold))
                let total = 16 + 6 + tt.width
                let cx0 = btn.midX - total / 2
                sym("checkmark.circle.fill", 13, CGPoint(x: cx0 + 8, y: btn.midY), C(0xFFFFFF), weight: .bold)
                drawTP(tt, cx0 + 16 + 6, btn.midY + 5.3, .solid(C(0xFFFFFF)))
            }
        }
    }
}

var lastLayerFrame = -1
func updateLayers(_ b: Double) {
    let k = Int((b * 1000).rounded())
    let w = wake(b)
    refresh(0, CV_WALL, origin: .zero, key: fmt(w)) { wallLayer(b) }
    let boxKey = b < 14.7 ? "none" : (b < 27 ? "\(k)" : "done")
    refresh(1, CV_BOX, origin: .zero, key: boxKey) { weekBox(b) }
    refresh(2, CV_CLOCK, origin: .zero, key: fmt(w) + clockStr(simTime(b))) { clockLayer(b) }
    let s = simTime(b)
    let widKey = fmt(w) + fmt(oCubic(pr(b, B_BUMP, 0.22))) + relText(max(0, s - T_DUE)) + fmt((s - T_DUE) / 86400)
    refresh(3, CV_WID, origin: WID_R.origin, key: widKey) { widgetLayer(b) }
    let laKey = (b > 13.7 || b < 3.9) ? "off" + fmt(w) : "\(k)"
    refresh(4, CV_LA, origin: LA_R.origin, key: laKey) { laLayer(b) }
}

// MARK: - 2D world: cream paper, a soft sun, drifting pastel confetti
let SPRITES: [CGImage] = {
    var out: [CGImage] = []
    let cols: [UInt32] = [0xE8C9A0, 0xF3D67A, 0xBFD6C2, 0xF2B98C, 0xCFE0E6]
    for c in cols {   // little two-tone capsules
        out.append(makeImage(120, 120) { _ in
            save {
                ctx.translateBy(x: 60, y: 60)
                ctx.addPath(rr(CGRect(x: -44, y: -19, width: 88, height: 38), 19)); ctx.clip()
                fillRect(CGRect(x: -44, y: -19, width: 44, height: 38), C(c))
                fillRect(CGRect(x: 0, y: -19, width: 44, height: 38), C(0xFFFFFF))
                fillRect(CGRect(x: -44, y: -19, width: 88, height: 11), C(0xFFFFFF, 0.35))
            }
        })
    }
    for c in cols {   // soft dots
        out.append(makeImage(120, 120) { _ in fill(circlePath(CGPoint(x: 60, y: 60), 30), C(c)) })
    }
    return out
}()
let SPRITES_BLUR: [CGImage] = SPRITES.map { blurImg($0, 7) }
struct Floaty { let x: CGFloat, y: CGFloat, s: CGFloat, sprite: Int, rot: Double, spin: Double, speed: Double, ph: Double, blur: Bool, a: Double }
let FLOATIES: [Floaty] = {
    var s: UInt64 = 17
    func r() -> Double { s = s &* 6364136223846793005 &+ 1442695040888963407; return Double((s >> 11) & 0xFFFFF) / Double(0xFFFFF) }
    return (0..<18).map { i in
        let blur = i % 3 == 0
        return Floaty(x: CGFloat(r()) * FW, y: CGFloat(r()) * FH, s: CGFloat(blur ? 1.0 + r() * 0.8 : 0.45 + r() * 0.45), sprite: Int(r() * 10) % 10,
                      rot: r() * 6.28, spin: (r() - 0.5) * 0.8, speed: 14 + r() * 22, ph: r() * 6.28, blur: blur, a: blur ? 0.32 : 0.55)
    }
}()
func warmWorld(_ b: Double) {
    fillRect(CGRect(x: -200, y: -200, width: FW + 400, height: FH + 400), C(PAPER))
    let lapse = ioCubic(pr(b, 13.6, 1.6))                         // the sun climbs while the morning time-lapses
    let sun = CGPoint(x: FW * (0.86 - 0.08 * CGFloat(lapse)) + CGFloat(sin(b * 0.4)) * 20, y: FH * (0.10 - 0.03 * CGFloat(lapse)))
    radial(sun, 1050, [C(0xFFFCF1, 1), C(0xFBEBC4, 0.7), C(0xFBEBC4, 0)], [0, 0.32, 1])
    radial(CGPoint(x: FW * 0.06, y: FH * 0.88), 1100, [C(LIGHT_GLOW_B, 0.9), C(LIGHT_GLOW_B, 0)])
    radial(CGPoint(x: FW * 1.0, y: FH * 0.70), 760, [C(0xF1E6D6, 0.6), C(0xF1E6D6, 0)])
    radial(CGPoint(x: CX, y: FH * 0.56), 820, [C(0xFFFFFF, 0.55), C(0xFFFFFF, 0)])
    let t = b * BEAT
    for f in FLOATIES {
        var y = f.y - CGFloat(t * f.speed)
        y = y.truncatingRemainder(dividingBy: FH + 240); if y < -120 { y += FH + 240 }
        let x = f.x + CGFloat(sin(t * 0.5 + f.ph)) * 26
        let im = f.blur ? SPRITES_BLUR[f.sprite] : SPRITES[f.sprite]
        let sz = 120 * f.s
        save {
            ctx.translateBy(x: x, y: y); ctx.rotate(by: CGFloat(f.rot + f.spin * t))
            img(im, CGRect(x: -sz / 2, y: -sz / 2, width: sz, height: sz), alpha: CGFloat(f.a))
        }
    }
}

// MARK: - sparkles (2D, at the projected point of an interaction)
struct Spark { let ang: Double, dist: Double, size: CGFloat, col: UInt32, star: Bool, spin: Double, delay: Double }
func sparks(seed: UInt64, _ n: Int) -> [Spark] {
    var s = seed
    func r() -> Double { s = s &* 6364136223846793005 &+ 1442695040888963407; return Double((s >> 11) & 0xFFFFF) / Double(0xFFFFF) }
    let cols: [UInt32] = [0xFFC93C, 0xF59A3C, 0x3DD6B0, 0x8FC8F0, 0xFFE7A3]
    return (0..<n).map { i in
        Spark(ang: -Double.pi / 2 + (Double(i) / Double(n) - 0.5) * 2.6 + (r() - 0.5) * 0.4, dist: 90 + r() * 150, size: CGFloat(9 + r() * 12),
              col: cols[i % cols.count], star: i % 2 == 0, spin: (r() - 0.5) * 6, delay: r() * 0.08)
    }
}
func starPath(_ c: CGPoint, _ r: CGFloat, _ rot: CGFloat) -> CGPath {
    let p = CGMutablePath()
    for k in 0..<8 {
        let a = rot + CGFloat(k) * .pi / 4, rr2 = k % 2 == 0 ? r : r * 0.38
        let pt = CGPoint(x: c.x + cos(a) * rr2, y: c.y + sin(a) * rr2)
        if k == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
    }
    p.closeSubpath(); return p
}
let SPARKS_TAKEN = sparks(seed: 3, 12), SPARKS_BUMP = sparks(seed: 9, 8), SPARKS_TODAY = sparks(seed: 21, 12), SPARKS_END = sparks(seed: 5, 10)
func drawSparks(_ ps: [Spark], _ o: CGPoint, _ b: Double, _ start: Double, _ scale: CGFloat) {
    let p = pr(b, start, 1.3)
    guard p > 0 && p < 1 else { return }
    for q in ps {
        let u = cl((p - q.delay) / (1 - q.delay))
        guard u > 0 else { continue }
        let d = oExpo(u) * q.dist * Double(scale)
        let pt = CGPoint(x: o.x + CGFloat(cos(q.ang) * d), y: o.y + CGFloat(sin(q.ang) * d) + CGFloat(u * u * 60) * scale)
        let a = 1 - pow(u, 1.6), sz = q.size * scale * CGFloat(1 - 0.35 * u)
        if q.star { fill(starPath(pt, sz, CGFloat(q.spin * u)), C(q.col, a)) }
        else { fill(circlePath(pt, sz * 0.4), C(q.col, a)) }
    }
}
/// A little puff of dust where the capsule lands on the floor.
func puff(_ o: CGPoint, _ b: Double, _ start: Double, _ scale: CGFloat) {
    let p = pr(b, start, 0.9)
    guard p > 0 && p < 1 else { return }
    for side in [-1.0, 1.0] {
        for k in 0..<3 {
            let d = CGFloat(oExpo(p)) * CGFloat(60 + 45 * Double(k)) * scale
            let c = CGPoint(x: o.x + CGFloat(side) * d, y: o.y - CGFloat(k) * 8 * scale - CGFloat(p * 18) * scale)
            fill(circlePath(c, CGFloat(14 - 3 * k) * scale * CGFloat(1 + p)), C(0xFFFFFF, 0.7 * pow(1 - p, 1.4)))
        }
    }
}

// MARK: - 2D type (SF Pro Rounded: friendlier than v1's Display)
func chip(_ s: String, x: CGFloat, baseline: CGFloat, fillCol: CGColor, textCol: CGColor, alpha: CGFloat) -> CGFloat {
    let t = tp(s, rfont(22, .heavy), kern: 1.4)
    let r = CGRect(x: x, y: baseline - 27, width: t.width + 26, height: 36)
    save { setA(alpha); fill(rr(r, 18), fillCol); drawTP(t, x + 13, baseline - 1.5, .solid(textCol)) }
    return r.width
}
let HEAD_Y: CGFloat = 330
/// Centred headline: line 1 in warm ink, line 2 in the coral gradient; optional sub line with a chip, optional label above.
func headline(_ l1: [String], _ l2: [String], start: Double, out: Double, b: Double, sub: (String, Double, String?)? = nil, label: (String, Double)? = nil) {
    let ex = ioCubic(pr(b, out, 0.45))
    guard b > start - 0.8, ex < 1 else { return }
    let draw = {
        let size = fitSize([l1.joined(separator: " "), l2.joined(separator: " ")], 96, .heavy, maxW: 940, kern: -2.2, rounded: true)
        let f = rfont(size, .heavy)
        var t = start
        let w1 = l1.map { w -> (String, Double) in defer { t += 0.15 }; return (w, t) }
        t += 0.08
        let w2 = l2.map { w -> (String, Double) in defer { t += 0.15 }; return (w, t) }
        if let (lab, la) = label {
            let a = oCubic(pr(b, la, 0.5))
            if a > 0 { text(lab, rfont(30, .heavy), CX, HEAD_Y - size - 4, align: 0.5, .solid(C(CORAL)), kern: 6, alpha: CGFloat(a)) }
        }
        kinetic(w1, f, x: CX, y: HEAD_Y, align: 0.5, b: b, kern: -2.2 * size / 100, style: .mask, dur: 0.6) { _ in .solid(C(INKW)) }
        kinetic(w2, f, x: CX, y: HEAD_Y + size * 1.06, align: 0.5, b: b, kern: -2.2 * size / 100, style: .mask, dur: 0.6) { _ in .grad([C(CORAL), C(TANGERINE)]) }
        if let (s, a0, chipText) = sub {
            let sa = oCubic(pr(b, a0, 0.5))
            if sa > 0.001 {
                save {
                    ctx.translateBy(x: 0, y: CGFloat(1 - sa) * 14)
                    let st = tp(s, rfont(36, .semibold))
                    var cw: CGFloat = 0
                    if let c = chipText { cw = tp(c, rfont(22, .heavy), kern: 1.4).width + 26 + 16 }
                    let x0 = CX - (st.width + cw) / 2, y = HEAD_Y + size * 1.06 + 76
                    drawTP(st, x0, y, .solid(C(INKW, 0.72)), alpha: CGFloat(sa))
                    if let c = chipText { _ = chip(c, x: x0 + st.width + 16, baseline: y, fillCol: C(LA_DUE), textCol: C(0xFFFFFF), alpha: CGFloat(sa)) }
                }
            }
        }
    }
    if ex > 0.001 { focus(20 * ex, alpha: CGFloat(1 - ex)) { save { ctx.translateBy(x: 0, y: CGFloat(-22 * ex)); draw() } } } else { draw() }
}
func endCard(_ b: Double) {
    let d = oExpo(pr(b, 28.25, 0.7))
    if d > 0 {
        save {
            ctx.translateBy(x: 0, y: CGFloat(1 - d) * 40)
            text(APP_NAME, rfont(150, .heavy), CX, 1300, align: 0.5, .solid(C(INKW)), kern: -3, alpha: CGFloat(cl(d * 1.6)))
        }
    }
    let c = oBack(pr(b, 29.4, 0.6), 1.6)
    if c > 0 {
        let t = tp(END_PILL, rfont(30, .heavy), kern: 5)
        let r = CGRect(x: CX - t.width / 2 - 30, y: 1700 - 40, width: t.width + 60, height: 58)
        save {
            scaleAbout(r.midX, r.midY, CGFloat(0.6 + 0.4 * c)); setA(CGFloat(cl(c * 1.5)))
            linear(rr(r, 29), [C(CORAL), C(TANGERINE)], CGPoint(x: r.minX, y: r.minY), CGPoint(x: r.maxX, y: r.maxY))
            drawTP(t, r.minX + 30, r.midY + 10.5, .solid(C(0xFFFFFF)))
        }
    }
}

// MARK: - frame
func render(_ t: Double, frame: Int) {
    _ = SETUP3D
    let b = t / BEAT
    warmWorld(b)
    if frame != lastLayerFrame { updateLayers(Double(frame) / Double(FPS) / BEAT); lastLayerFrame = frame }
    pose3D(b)
    // a soft shadow pool on the paper under the floating phone
    let pa = phoneRise(b) * (1 - phoneSink(b))
    if pa > 0.01 {
        let pb = proj(phoneOff(b) + SIMD3(0, -Double(PH_H) / 2 - 18, -10))
        save { ctx.translateBy(x: pb.x, y: pb.y); ctx.scaleBy(x: 1, y: 0.18); radial(.zero, 520, [C(SHADE, 0.18 * pa), C(SHADE, 0)]) }
    }
    // pass 1: phone, floor and the capsule's shadows (the capsule itself is invisible but still casts)
    for m in CAP_MATS { m.colorBufferWriteMask = []; m.writesToDepthBuffer = true }   // depth stays on: the shadow map needs it
    PHONE.root.isHidden = PHONE_HIDDEN; FLOOR.isHidden = FLOOR_HIDDEN; VERSION3D.isHidden = true
    img(R3.render(at: t), CGRect(x: 0, y: 0, width: FW, height: FH))
    // cream scrim under the headlines whenever the phone runs up behind them (deeper over the pill box, where the clock sits under the copy)
    let scrimA = cl((b - 3.6) / 0.6) * (1 - pr(b, 26.4, 0.8))
    let scrimEnd = CGFloat(720 + 110 * pr(b, 15.6, 0.6) * (1 - pr(b, 22.3, 0.8)))
    if scrimA > 0 { linear(nil, [C(PAPER, 0.99 * scrimA), C(PAPER, 0.98 * scrimA), C(PAPER, 0)], CGPoint(x: 0, y: 0), CGPoint(x: 0, y: scrimEnd), [0, 0.68, 1]) }
    // pass 2: the capsule and the 3D version number, above the scrim
    for m in CAP_MATS { m.colorBufferWriteMask = .all; m.writesToDepthBuffer = true }
    PHONE.root.isHidden = true; FLOOR.isHidden = true; VERSION3D.isHidden = VERSION_HIDDEN
    img(R3.render(at: t), CGRect(x: 0, y: 0, width: FW, height: FH))
    // interaction sparkles and dust
    drawSparks(SPARKS_TAKEN, proj(standButton(B_TAKEN)), b, B_TAKEN, 1.0)
    drawSparks(SPARKS_BUMP, proj(bumpPoint(B_BUMP) + SIMD3(0, 2 * CAP_HALF * SZ_LA, 0)), b, B_BUMP, 0.8)
    drawSparks(SPARKS_TODAY, proj(standLid(6, B_TODAY + 0.3)), b, B_TODAY, 1.0)
    for (at, s) in [(1.0, 1.0), (1.75, 0.6), (28.0, 1.0)] { puff(proj(FLOOR_PT), b, at, CGFloat(s)) }
    drawSparks(SPARKS_END, proj(FLOOR_PT + SIMD3(0, 2 * CAP_HALF * SZ_HERO + 4, 0)), b, 28.0, 1.1)
    // copy
    headline(["Your", "meds,"], ["right", "where", "you", "look."], start: 1.25, out: 3.1, b: b, label: (LABEL, 0.6))
    headline(["A", "little", "heads-up"], ["before", "each", "dose."], start: 4.4, out: 11.3, b: b, sub: ("Took it? Tap Taken on the Lock Screen.", 8.0, "PRO"))
    headline(["“Did", "I", "take", "it?”"], ["Just", "glance."], start: 12.15, out: 15.25, b: b)
    headline(["Your", "whole", "week,"], ["always", "in", "sight."], start: 16.15, out: 23.3, b: b, sub: ("Your pill box, as your wallpaper.", 18.0, "PRO"))
    headline(["Less", "to", "remember."], ["Your", "Lock", "Screen", "has", "it."], start: 24.0, out: 27.1, b: b)
    endCard(b)
    finish(frame: frame, t: t, vignetteStrength: 0.08)
    let fo = pr(t, DURATION - 0.35, 0.35)
    if fo > 0 { fillRect(CGRect(x: 0, y: 0, width: FW, height: FH), C(PAPER, ioCubic(fo))) }
}
