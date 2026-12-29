// motion-video · video entry point: frame pipeline (sub-frame motion blur), stills, H.264 + AAC encode.
// MARK: - frame pipeline (motion blur by sub-frame accumulation)
let bytesPerRow = W * 4
var buf = [UInt8](repeating: 0, count: W * H * 4)
var acc = [UInt32](repeating: 0, count: W * H * 4)
func makeCtx() -> CGContext {
    let c = buf.withUnsafeMutableBytes { p in
        CGContext(data: p.baseAddress, width: W, height: H, bitsPerComponent: 8, bytesPerRow: bytesPerRow, space: srgb,
                  bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    }
    c.translateBy(x: 0, y: FH); c.scaleBy(x: 1, y: -1)
    c.setShouldAntialias(true); c.setAllowsAntialiasing(true); c.interpolationQuality = .high
    return c
}
ctx = makeCtx()
func frameInto(_ f: Int, _ out: UnsafeMutablePointer<UInt8>, _ outBPR: Int) {
    for i in 0..<acc.count { acc[i] = 0 }
    for s in 0..<SUB {
        let off = SUB == 1 ? 0 : (Double(s) + 0.5) / Double(SUB) - 0.5
        let t = (Double(f) + off * 0.5) / Double(FPS)
        ctx.saveGState()
        ctx.setFillColor(C(0)); ctx.fill(CGRect(x: -10, y: -10, width: FW + 20, height: FH + 20))
        render(max(0, t), frame: f)
        ctx.restoreGState()
        buf.withUnsafeBufferPointer { p in for i in 0..<acc.count { acc[i] &+= UInt32(p[i]) } }
    }
    let sub = UInt32(SUB)
    for y in 0..<H {
        let row = out + y * outBPR
        let a = y * bytesPerRow
        for x in 0..<(W * 4) { row[x] = UInt8((acc[a + x] + sub / 2) / sub) }
    }
}

let args = CommandLine.arguments
if args.count > 3 && args[2] == "--stills" {
    try? FileManager.default.createDirectory(atPath: DIR + "/stills", withIntermediateDirectories: true)
    var out = [UInt8](repeating: 0, count: W * H * 4)
    for f in args[3].split(separator: ",").compactMap({ Int($0) }) {
        out.withUnsafeMutableBufferPointer { frameInto(f, $0.baseAddress!, bytesPerRow) }
        let c = out.withUnsafeMutableBytes { p in
            CGContext(data: p.baseAddress, width: W, height: H, bitsPerComponent: 8, bytesPerRow: bytesPerRow, space: srgb,
                      bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        }
        let im = c.makeImage()!
        let url = URL(fileURLWithPath: String(format: "%@/stills/f%04d.png", DIR, f))
        let d = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
        CGImageDestinationAddImage(d, im, nil); CGImageDestinationFinalize(d)
        print("still \(f)")
    }
    exit(0)
}

// MARK: - encode: H.264 1080x1920 60fps + AAC from music.wav
let outURL = URL(fileURLWithPath: args[2])
try? FileManager.default.removeItem(at: outURL)
let writer = try! AVAssetWriter(outputURL: outURL, fileType: .mp4)
let vIn = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
                                AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
                                AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 28_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
                                      AVVideoExpectedSourceFrameRateKey: FPS, AVVideoMaxKeyFrameIntervalKey: FPS],
])
vIn.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: vIn, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
])
let aIn = AVAssetWriterInput(mediaType: .audio, outputSettings: [
    AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 256_000,
])
aIn.expectsMediaDataInRealTime = false
writer.add(vIn); writer.add(aIn)
let asset = AVURLAsset(url: URL(fileURLWithPath: DIR + "/music.wav"))
let sema = DispatchSemaphore(value: 0)
var aTrack: AVAssetTrack!
Task { aTrack = try! await asset.loadTracks(withMediaType: .audio).first!; sema.signal() }
sema.wait()
let reader = try! AVAssetReader(asset: asset)
reader.timeRange = CMTimeRange(start: .zero, duration: CMTime(seconds: DURATION, preferredTimescale: 48000))   // never outlast the picture
let rOut = AVAssetReaderTrackOutput(track: aTrack, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16,
                                                                     AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false,
                                                                     AVLinearPCMIsNonInterleaved: false])
reader.add(rOut)
reader.startReading()
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let group = DispatchGroup()
group.enter(); group.enter()
let aQ = DispatchQueue(label: "a"), vQ = DispatchQueue(label: "v")
aIn.requestMediaDataWhenReady(on: aQ) {
    while aIn.isReadyForMoreMediaData {
        if let sb = rOut.copyNextSampleBuffer() { aIn.append(sb) } else { aIn.markAsFinished(); group.leave(); return }
    }
}
var fi = 0
let start = Date()
vIn.requestMediaDataWhenReady(on: vQ) {
    while vIn.isReadyForMoreMediaData {
        if fi >= FRAMES { vIn.markAsFinished(); group.leave(); return }
        var pb: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
        let p = pb!
        CVPixelBufferLockBaseAddress(p, [])
        frameInto(fi, CVPixelBufferGetBaseAddress(p)!.assumingMemoryBound(to: UInt8.self), CVPixelBufferGetBytesPerRow(p))
        CVPixelBufferUnlockBaseAddress(p, [])
        adaptor.append(p, withPresentationTime: CMTime(value: CMTimeValue(fi), timescale: CMTimeScale(FPS)))
        fi += 1
        if fi % 60 == 0 { print("frame \(fi)/\(FRAMES)  \(String(format: "%.1f", Date().timeIntervalSince(start)))s"); fflush(stdout) }
    }
}
group.wait()
writer.finishWriting { sema.signal() }
sema.wait()
print("done: \(writer.status.rawValue) \(writer.error?.localizedDescription ?? "")")
