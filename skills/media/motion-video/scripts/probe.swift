// probe <video.mp4> <outDir> [t1,t2,...]  — prints duration/tracks and saves exact frames as PNGs.
import AVFoundation
let a = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
let outDir = CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : "."
let times = CommandLine.arguments.count > 3 ? CommandLine.arguments[3].split(separator: ",").compactMap { Double($0) } : []
let s = DispatchSemaphore(value: 0)
Task {
    do {
        let d = try await a.load(.duration); print("duration", d.seconds)
        for t in try await a.load(.tracks) {
            let fr = try await t.load(.nominalFrameRate), sz = try await t.load(.naturalSize), br = try await t.load(.estimatedDataRate)
            print(t.mediaType.rawValue, fr, sz, Int(br / 1000), "kbps")
        }
        let g = AVAssetImageGenerator(asset: a); g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero
        for sec in times {
            let (im, _) = try await g.image(at: CMTime(seconds: sec, preferredTimescale: 600))
            let u = URL(fileURLWithPath: "\(outDir)/probe_\(sec).png")
            let dst = CGImageDestinationCreateWithURL(u as CFURL, "public.png" as CFString, 1, nil)!
            CGImageDestinationAddImage(dst, im, nil); CGImageDestinationFinalize(dst)
            print("frame", u.path)
        }
    } catch { print("error", error) }
    s.signal()
}
s.wait()
