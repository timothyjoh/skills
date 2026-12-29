// s3d.swift — offscreen SceneKit layer for the motion-video engine.
// Paste/concatenate after video_core.swift. Defines no globals that clash with the engine (W, H, ctx, img, C ...).
// Output of S3D.render(at:) is a CGImage in the engine's exact pixel format:
//   sRGB, 8-bit BGRA, premultipliedFirst | byteOrder32Little, row 0 = top.
import AppKit
import SceneKit
import Metal
import CoreText

let s3dSpace = CGColorSpace(name: CGColorSpace.sRGB)!
let s3dBitmapInfo = CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
var s3dFlushTransactions = true   // SCNTransaction.flush() before each render (spike toggles it to test necessity)

// MARK: - live CoreGraphics -> Metal texture (phone screen etc.)
/// A CoreGraphics canvas (top-left origin, y down, like the engine ctx) backed by an sRGB Metal texture.
/// Call update { cg in ... } once per frame; mipmaps are regenerated on the GPU inside the next S3D.render.
final class S3DCanvas {
    let width: Int, height: Int
    let cg: CGContext
    let texture: MTLTexture
    fileprivate var dirty = false
    init(device: MTLDevice, width: Int, height: Int, mipmapped: Bool = true) {
        self.width = width; self.height = height
        cg = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                       space: s3dSpace, bitmapInfo: s3dBitmapInfo)!
        cg.translateBy(x: 0, y: CGFloat(height)); cg.scaleBy(x: 1, y: -1)
        cg.interpolationQuality = .high
        let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .bgra8Unorm_srgb, width: width, height: height,
                                                         mipmapped: mipmapped)
        d.usage = [.shaderRead, .renderTarget]
        d.storageMode = .shared
        texture = device.makeTexture(descriptor: d)!
    }
    func update(_ draw: (CGContext) -> Void) {
        cg.saveGState()
        cg.clear(CGRect(x: 0, y: 0, width: width, height: height))
        draw(cg)
        cg.restoreGState()
        texture.replace(region: MTLRegionMake2D(0, 0, width, height), mipmapLevel: 0,
                        withBytes: cg.data!, bytesPerRow: cg.bytesPerRow)
        dirty = true
    }
    fileprivate func encodeMips(_ cb: MTLCommandBuffer) {
        guard dirty else { return }
        dirty = false
        if texture.mipmapLevelCount > 1, let b = cb.makeBlitCommandEncoder() { b.generateMipmaps(for: texture); b.endEncoding() }
    }
}

// MARK: - renderer
/// Linear premultiplied rgba16Float  ->  sRGB-encoded, premultiplied-in-sRGB BGRA8 (what CoreGraphics expects).
/// Light that alpha cannot carry (bloom/glow over a transparent background) is kept as additive rgb > a.
/// Calibrated: sRGB 0x808080 -> 128, white@50% -> (128,128,128,128). Apple's snapshot() gives (188,188,188,128) there.
private let s3dFixSource = """
#include <metal_stdlib>
using namespace metal;
inline float3 enc(float3 c) {
    c = saturate(c);
    return select(1.055 * pow(c, 1.0 / 2.4) - 0.055, c * 12.92, c <= 0.0031308);
}
kernel void s3dFix(texture2d<float, access::read> src [[texture(0)]],
                   texture2d<float, access::write> dst [[texture(1)]],
                   uint2 g [[thread_position_in_grid]]) {
    if (g.x >= dst.get_width() || g.y >= dst.get_height()) return;
    float4 p = src.read(g);
    float a = saturate(p.a);
    float3 lin = max(p.rgb, 0.0);
    float3 body = a > 1e-4 ? min(lin / a, 1.0) : float3(0.0);
    float3 extra = max(lin - body * a, 0.0);
    float3 o = saturate(enc(body) * a + enc(extra) * (1.0 - a));
    // CoreGraphics skips a == 0 source pixels under normal blending, but applies S + D(1-Sa) for any a > 0.
    // A 1/255 alpha floor keeps bloom halos that fall on the transparent background (additive, rgb > a).
    float ao = (a < 1.0 / 255.0 && max3(o.r, o.g, o.b) > 0.5 / 255.0) ? 1.0 / 255.0 : a;
    dst.write(float4(o, ao), g);
}
"""

final class S3D {
    let device: MTLDevice
    let queue: MTLCommandQueue
    let renderer: SCNRenderer
    let scene = SCNScene()
    let cameraNode = SCNNode()
    let width: Int, height: Int, samples: Int
    private let colorMS: MTLTexture?
    let color: MTLTexture          // rgba16Float, linear, premultiplied (SceneKit's own output)
    private let depth: MTLTexture
    private let out: MTLTexture    // bgra8Unorm, sRGB-encoded premultiplied
    private let fix: MTLComputePipelineState
    private var canvases: [S3DCanvas] = []
    var camera: SCNCamera { cameraNode.camera! }
    private(set) var lastGPUms = 0.0     // GPU execution time of the last render(at:) command buffer

    init(width: Int, height: Int, samples: Int = 4) {
        guard let dev = MTLCreateSystemDefaultDevice() else { fatalError("S3D: no Metal device") }
        device = dev
        queue = dev.makeCommandQueue()!
        self.width = width; self.height = height; self.samples = samples
        renderer = SCNRenderer(device: dev, options: nil)
        renderer.scene = scene
        scene.background.contents = NSColor.clear
        let cam = SCNCamera()
        cam.zNear = 0.01; cam.zFar = 50
        cam.focalLength = 50; cam.sensorHeight = 24
        cam.wantsExposureAdaptation = false
        cameraNode.camera = cam
        scene.rootNode.addChildNode(cameraNode)
        renderer.pointOfView = cameraNode

        func tex(_ f: MTLPixelFormat, _ n: Int, _ usage: MTLTextureUsage, _ s: MTLStorageMode) -> MTLTexture {
            let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: f, width: width, height: height, mipmapped: false)
            if n > 1 { d.textureType = .type2DMultisample; d.sampleCount = n }
            d.usage = usage; d.storageMode = s
            return dev.makeTexture(descriptor: d)!
        }
        colorMS = samples > 1 ? tex(.rgba16Float, samples, [.renderTarget], .private) : nil
        color = tex(.rgba16Float, 1, [.renderTarget, .shaderRead], .shared)
        depth = tex(.depth32Float, samples, [.renderTarget], .private)
        out = tex(.bgra8Unorm, 1, [.shaderWrite], .shared)
        let lib = try! dev.makeLibrary(source: s3dFixSource, options: nil)
        fix = try! dev.makeComputePipelineState(function: lib.makeFunction(name: "s3dFix")!)
    }

    func canvas(width: Int, height: Int, mipmapped: Bool = true) -> S3DCanvas {
        let c = S3DCanvas(device: device, width: width, height: height, mipmapped: mipmapped)
        canvases.append(c)
        return c
    }

    /// Main path: render into our own MSAA rgba16Float target, fix alpha/gamma on the GPU, read back.
    func render(at t: Double) -> CGImage {
        autoreleasepool {
            if s3dFlushTransactions { SCNTransaction.flush() }
            let cb = queue.makeCommandBuffer()!
            for c in canvases { c.encodeMips(cb) }
            let pd = MTLRenderPassDescriptor()
            let ca = pd.colorAttachments[0]!
            if let ms = colorMS { ca.texture = ms; ca.resolveTexture = color; ca.storeAction = .multisampleResolve }
            else { ca.texture = color; ca.storeAction = .store }
            ca.loadAction = .clear; ca.clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
            pd.depthAttachment.texture = depth; pd.depthAttachment.loadAction = .clear
            pd.depthAttachment.clearDepth = 1; pd.depthAttachment.storeAction = .dontCare
            renderer.render(atTime: t, viewport: CGRect(x: 0, y: 0, width: width, height: height),
                            commandBuffer: cb, passDescriptor: pd)
            let ce = cb.makeComputeCommandEncoder()!
            ce.setComputePipelineState(fix)
            ce.setTexture(color, index: 0); ce.setTexture(out, index: 1)
            ce.dispatchThreads(MTLSize(width: width, height: height, depth: 1),
                               threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
            ce.endEncoding()
            cb.commit(); cb.waitUntilCompleted()
            if let e = cb.error { print("S3D GPU error: \(e)") }
            lastGPUms = (cb.gpuEndTime - cb.gpuStartTime) * 1000
            let bpr = width * 4
            let data = NSMutableData(length: bpr * height)!
            out.getBytes(data.mutableBytes, bytesPerRow: bpr, from: MTLRegionMake2D(0, 0, width, height), mipmapLevel: 0)
            return CGImage(width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: bpr,
                           space: s3dSpace, bitmapInfo: CGBitmapInfo(rawValue: s3dBitmapInfo),
                           provider: CGDataProvider(data: data)!, decode: nil, shouldInterpolate: true, intent: .defaultIntent)!
        }
    }

    /// Reference path (Apple's API). Canvas mipmaps are flushed on our queue first.
    func snapshot(at t: Double, aa: SCNAntialiasingMode = .multisampling4X) -> CGImage {
        autoreleasepool {
            if s3dFlushTransactions { SCNTransaction.flush() }
            if canvases.contains(where: { $0.dirty }) {
                let cb = queue.makeCommandBuffer()!
                for c in canvases { c.encodeMips(cb) }
                cb.commit(); cb.waitUntilCompleted()
            }
            let ns = renderer.snapshot(atTime: t, with: CGSize(width: width, height: height), antialiasingMode: aa)
            var r = CGRect(x: 0, y: 0, width: width, height: height)
            return ns.cgImage(forProposedRect: &r, context: nil, hints: nil)!
        }
    }
}

// MARK: - helpers
extension SCNNode {
    func lookAt(_ p: SCNVector3) { look(at: p, up: SCNVector3(0, 1, 0), localFront: SCNVector3(0, 0, -1)) }
}

func s3dPBR(_ color: NSColor, metal: CGFloat, rough: CGFloat) -> SCNMaterial {
    let m = SCNMaterial()
    m.lightingModel = .physicallyBased
    m.diffuse.contents = color
    m.metalness.contents = metal
    m.roughness.contents = rough
    return m
}

/// Rounded (convex quarter-circle) chamfer profile for SCNShape / SCNText.
func s3dRoundProfile() -> NSBezierPath {
    let p = NSBezierPath()
    p.move(to: NSPoint(x: 0, y: 1))
    p.curve(to: NSPoint(x: 1, y: 0), controlPoint1: NSPoint(x: 0.5523, y: 1), controlPoint2: NSPoint(x: 1, y: 0.5523))
    return p
}

/// Studio light-probe as an equirectangular image: dark cyclorama + soft boxes.
/// hdr = true gives a half-float extended-linear image whose soft boxes exceed 1.0.
func s3dStudioEnvironment(hdr: Bool, w: Int = 2048) -> CGImage {
    let h = w / 2
    let space = hdr ? CGColorSpace(name: CGColorSpace.extendedLinearSRGB)! : s3dSpace
    let info: UInt32 = hdr
        ? CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.floatComponents.rawValue | CGBitmapInfo.byteOrder16Little.rawValue
        : s3dBitmapInfo
    let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: hdr ? 16 : 8, bytesPerRow: 0,
                      space: space, bitmapInfo: info)!
    func col(_ v: CGFloat, _ tint: (CGFloat, CGFloat, CGFloat) = (1, 1, 1)) -> CGColor {
        CGColor(colorSpace: space, components: [v * tint.0, v * tint.1, v * tint.2, 1])!
    }
    // y up in this context: top rows = sky (up). Vertical gradient sky -> floor.
    let g = CGGradient(colorsSpace: space, colors: [col(hdr ? 0.004 : 0.03), col(hdr ? 0.03 : 0.16), col(hdr ? 0.08 : 0.28)] as CFArray,
                       locations: [0, 0.5, 1])!
    c.drawLinearGradient(g, start: CGPoint(x: 0, y: 0), end: CGPoint(x: 0, y: h), options: [])
    let k: CGFloat = hdr ? 6 : 1
    // u = 0.5 is -Z (in front of the camera looking down -Z it is behind the subject). Boxes as soft blurred rects.
    func box(_ u: CGFloat, _ v: CGFloat, _ bw: CGFloat, _ bh: CGFloat, _ val: CGFloat, _ tint: (CGFloat, CGFloat, CGFloat) = (1, 1, 1)) {
        let r = CGRect(x: u * CGFloat(w) - bw * CGFloat(w) / 2, y: v * CGFloat(h) - bh * CGFloat(h) / 2,
                       width: bw * CGFloat(w), height: bh * CGFloat(h))
        c.saveGState()
        c.setShadow(offset: .zero, blur: 40, color: col(val, tint))
        c.setFillColor(col(val, tint))
        c.addPath(CGPath(roundedRect: r, cornerWidth: 12, cornerHeight: 12, transform: nil)); c.fillPath()
        c.restoreGState()
    }
    box(0.5, 0.92, 0.5, 0.10, 1.0 * k)                         // overhead strip
    box(0.30, 0.62, 0.07, 0.40, 0.95 * k)                     // key strip (front-left)
    box(0.78, 0.60, 0.05, 0.45, 0.80 * k, (0.75, 1.0, 0.95))   // teal-ish rim strip (right/back)
    box(0.02, 0.58, 0.05, 0.35, 0.55 * k)                     // back fill
    box(0.98, 0.58, 0.05, 0.35, 0.55 * k)
    return c.makeImage()!
}

// MARK: - text into a top-left/y-down CGContext
func s3dFont(_ size: CGFloat, _ w: NSFont.Weight, rounded: Bool = false) -> NSFont {
    let f = NSFont.systemFont(ofSize: size, weight: w)
    if rounded, let d = f.fontDescriptor.withDesign(.rounded), let r = NSFont(descriptor: d, size: size) { return r }
    return f
}
/// align: 0 left, 0.5 centre, 1 right. y = baseline (y-down space).
@discardableResult
func s3dText(_ c: CGContext, _ s: String, _ f: NSFont, _ color: CGColor, x: CGFloat, y: CGFloat, align: CGFloat = 0, kern: CGFloat = 0) -> CGFloat {
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: s, attributes: [.font: f, .kern: kern,
                                                                                          .foregroundColor: NSColor(cgColor: color)!]))
    let w = CGFloat(CTLineGetTypographicBounds(line, nil, nil, nil))
    c.saveGState()
    c.translateBy(x: x - w * align, y: y); c.scaleBy(x: 1, y: -1)
    c.textMatrix = .identity; c.textPosition = .zero
    CTLineDraw(line, c)
    c.restoreGState()
    return w
}

// MARK: - models (built in millimetres under a 0.001 scale node -> metres)
struct S3DPhone {
    let node: SCNNode          // scale 0.001; rotate/translate this one
    let screen: SCNMaterial
    let body: SCNShape
}
func s3dPhone(screen tex: Any, w: CGFloat = 71.5, h: CGFloat = 147.6, d: CGFloat = 7.8,
              corner: CGFloat = 11.5, finish: NSColor = NSColor(srgbRed: 0.60, green: 0.58, blue: 0.55, alpha: 1)) -> S3DPhone {
    let root = SCNNode(); root.scale = SCNVector3(0.001, 0.001, 0.001)
    let path = NSBezierPath(roundedRect: NSRect(x: -w / 2, y: -h / 2, width: w, height: h), xRadius: corner, yRadius: corner)
    path.flatness = 0.02                                     // mm; default 0.6 gives visible facets on the corners
    let shape = SCNShape(path: path, extrusionDepth: d)
    shape.chamferMode = .both
    shape.chamferRadius = 2.2
    shape.chamferProfile = s3dRoundProfile()
    let ti = s3dPBR(finish, metal: 1, rough: 0.28)
    let glass = s3dPBR(NSColor(white: 0.015, alpha: 1), metal: 0, rough: 0.05)
    let back = s3dPBR(finish.blended(withFraction: 0.35, of: .black)!, metal: 0, rough: 0.55)
    // SCNShape elements: front cap, back cap, sides, front chamfer, back chamfer
    shape.materials = [glass, back, ti, ti, ti]
    let body = SCNNode(geometry: shape)
    root.addChildNode(body)

    let sw = w - 5.9, sh = h - 5.5
    let plane = SCNPlane(width: sw, height: sh)
    plane.cornerRadius = corner - 2.6
    plane.cornerSegmentCount = 24
    let scr = SCNMaterial()
    scr.lightingModel = .physicallyBased
    scr.diffuse.contents = NSColor.black
    scr.emission.contents = tex
    scr.metalness.contents = 0.0
    scr.roughness.contents = 0.04
    scr.emission.mipFilter = .linear
    scr.emission.maxAnisotropy = 8
    plane.materials = [scr]
    let sn = SCNNode(geometry: plane)
    sn.position = SCNVector3(0, 0, d / 2 + 0.03)
    root.addChildNode(sn)

    // side buttons
    func btn(_ x: CGFloat, _ y: CGFloat, _ len: CGFloat) {
        let b = SCNBox(width: 1.4, height: len, length: 3.2, chamferRadius: 0.6)
        b.materials = [ti]
        let n = SCNNode(geometry: b); n.position = SCNVector3(x, y, 0)
        root.addChildNode(n)
    }
    btn(-w / 2 - 0.35, 42, 7); btn(-w / 2 - 0.35, 25, 13); btn(-w / 2 - 0.35, 9, 13)
    btn(w / 2 + 0.35, 30, 20)
    return S3DPhone(node: root, screen: scr, body: shape)
}

/// Thick glass card (rounded slab) with an image on its front face. Size in mm.
func s3dCardSlab(_ image: CGImage, w: CGFloat, h: CGFloat, radius: CGFloat, depth: CGFloat = 1.6) -> SCNNode {
    let root = SCNNode(); root.scale = SCNVector3(0.001, 0.001, 0.001)
    let path = NSBezierPath(roundedRect: NSRect(x: -w / 2, y: -h / 2, width: w, height: h), xRadius: radius, yRadius: radius)
    path.flatness = 0.02
    let s = SCNShape(path: path, extrusionDepth: depth)
    s.chamferMode = .front; s.chamferRadius = depth * 0.45; s.chamferProfile = s3dRoundProfile()
    let front = s3dPBR(.white, metal: 0, rough: 0.18)
    front.diffuse.contents = image
    front.diffuse.mipFilter = .linear
    let edge = s3dPBR(NSColor(white: 0.97, alpha: 1), metal: 0, rough: 0.12)
    s.materials = [front, edge, edge, edge]
    root.addChildNode(SCNNode(geometry: s))
    return root
}

/// Flat rounded card with a (possibly translucent) image. Size in mm.
func s3dCardPlane(_ image: CGImage, w: CGFloat, h: CGFloat, radius: CGFloat, lit: Bool = false) -> SCNNode {
    let p = SCNPlane(width: w, height: h)
    p.cornerRadius = radius; p.cornerSegmentCount = 20
    let m = SCNMaterial()
    m.lightingModel = lit ? .physicallyBased : .constant
    m.diffuse.contents = image
    m.diffuse.mipFilter = .linear
    if lit { m.roughness.contents = 0.2; m.metalness.contents = 0.0 }
    m.isDoubleSided = true
    m.blendMode = .alpha
    m.transparencyMode = .aOne
    m.writesToDepthBuffer = false
    p.materials = [m]
    let n = SCNNode(geometry: p)
    n.scale = SCNVector3(0.001, 0.001, 0.001)
    n.renderingOrder = 10
    return n
}

/// Extruded headline (SCNText). The node is scaled so 1 font unit = `unit` metres.
/// Use a NAMED static font (e.g. NSFont(name: "SFProDisplay-Heavy", size: 100)): SCNText drops the weight of
/// NSFont.systemFont(ofSize:weight:) and renders Regular. flatness 0.15 at size 100 is smooth; chamfer > ~0.8
/// produces notches on inner curves of SF Pro glyphs ("2", "5"), so the default is no chamfer.
func s3dHeadline(_ s: String, font: NSFont, depth: CGFloat = 18,
                 chamfer: CGFloat = 0, flatness: CGFloat = 0.15, unit: CGFloat = 0.0005,
                 face: SCNMaterial, side: SCNMaterial, edge: SCNMaterial) -> SCNNode {
    let t = SCNText(string: s, extrusionDepth: depth)
    t.font = font
    t.flatness = flatness
    t.chamferRadius = chamfer
    t.chamferProfile = s3dRoundProfile()
    t.materials = [face, side, side, edge, edge]
    let n = SCNNode(geometry: t)
    let (lo, hi) = n.boundingBox
    n.pivot = SCNMatrix4MakeTranslation((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2)
    let root = SCNNode(); root.scale = SCNVector3(unit, unit, unit)
    root.addChildNode(n)
    return root
}

/// Glyph outlines straight from CoreText (keeps the variable-font weight that SCNText drops).
/// WARNING (measured): SCNShape fails to triangulate some SF Pro glyphs from this path ("2" vanished). Prefer s3dHeadline.
func s3dTextPath(_ s: String, _ f: NSFont, kern: CGFloat = 0) -> CGPath {
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: s, attributes: [.font: f, .kern: kern]))
    let path = CGMutablePath()
    for run in CTLineGetGlyphRuns(line) as! [CTRun] {
        let rf = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
        let n = CTRunGetGlyphCount(run)
        var glyphs = [CGGlyph](repeating: 0, count: n), pos = [CGPoint](repeating: .zero, count: n)
        CTRunGetGlyphs(run, CFRange(location: 0, length: n), &glyphs)
        CTRunGetPositions(run, CFRange(location: 0, length: n), &pos)
        for i in 0..<n {
            if let g = CTFontCreatePathForGlyph(rf, glyphs[i], nil) { path.addPath(g, transform: CGAffineTransform(translationX: pos[i].x, y: pos[i].y)) }
        }
    }
    return path
}
/// Extruded headline via SCNShape(glyph path). size = font size in points; 1pt = `unit` metres.
func s3dHeadlineShape(_ s: String, font: NSFont, depth: CGFloat = 18, chamfer: CGFloat = 2.5, flatness: CGFloat = 0.08,
                      unit: CGFloat = 0.0005, face: SCNMaterial, side: SCNMaterial, edge: SCNMaterial) -> SCNNode {
    let bp = NSBezierPath(cgPath: s3dTextPath(s, font))
    bp.flatness = flatness
    let shape = SCNShape(path: bp, extrusionDepth: depth)
    shape.chamferMode = .both; shape.chamferRadius = chamfer; shape.chamferProfile = s3dRoundProfile()
    shape.materials = [face, side, side, edge, edge]
    let n = SCNNode(geometry: shape)
    let (lo, hi) = n.boundingBox
    n.pivot = SCNMatrix4MakeTranslation((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2)
    let root = SCNNode(); root.scale = SCNVector3(unit, unit, unit)
    root.addChildNode(n)
    return root
}
