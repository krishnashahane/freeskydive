#!/usr/bin/env swift
// Generate FreeSkydive's macOS AppIcon.icns from the parachute mark (site/favicon.svg).
// Usage: swift app/scripts/make_icon.swift [output.icns]
import AppKit
import CoreGraphics
import Foundation

let outPath = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "app/Resources/AppIcon.icns"

func color(_ hex: UInt32, alpha: CGFloat = 1.0) -> CGColor {
    CGColor(
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!,
        components: [
            CGFloat((hex >> 16) & 0xFF) / 255.0,
            CGFloat((hex >> 8) & 0xFF) / 255.0,
            CGFloat(hex & 0xFF) / 255.0,
            alpha,
        ]
    )!
}

func drawIcon(size px: Int) -> NSBitmapImageRep {
    let s = CGFloat(px)
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil,
        pixelsWide: px,
        pixelsHigh: px,
        bitsPerSample: 8,
        samplesPerPixel: 4,
        hasAlpha: true,
        isPlanar: false,
        colorSpaceName: .deviceRGB,
        bytesPerRow: 0,
        bitsPerPixel: 0
    )!
    rep.size = NSSize(width: s, height: s)

    NSGraphicsContext.saveGraphicsState()
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!.cgContext
    let cs = CGColorSpace(name: CGColorSpace.sRGB)!

    // Flip to top-left origin so DropShape coordinates match SwiftUI directly.
    ctx.translateBy(x: 0, y: s)
    ctx.scaleBy(x: 1, y: -1)

    // Standard macOS Big Sur+ icon inset (~9.7% margin, continuous-feel rounded rect).
    let inset = s * (100.0 / 1024.0)
    let box = CGRect(x: inset, y: inset, width: s - 2 * inset, height: s - 2 * inset)
    let radius = box.width * 0.225
    let squircle = CGPath(roundedRect: box, cornerWidth: radius, cornerHeight: radius, transform: nil)

    // Subtle outer elevation shadow.
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -s * 0.018), blur: s * 0.032, color: color(0x000000, alpha: 0.32))
    ctx.addPath(squircle)
    ctx.setFillColor(color(0x0E1222))
    ctx.fillPath()
    ctx.restoreGState()

    // Clip to squircle for background + glow + rim.
    ctx.saveGState()
    ctx.addPath(squircle)
    ctx.clip()

    // Stratos midnight gradient background.
    let bgGrad = CGGradient(
        colorsSpace: cs,
        colors: [color(0x1C233B), color(0x12172A), color(0x0B0E1A)] as CFArray,
        locations: [0.0, 0.55, 1.0]
    )!
    ctx.drawLinearGradient(
        bgGrad,
        start: CGPoint(x: box.minX, y: box.minY),
        end: CGPoint(x: box.maxX, y: box.maxY),
        options: []
    )

    // Soft blue ambient glow behind the mark.
    let glowGrad = CGGradient(
        colorsSpace: cs,
        colors: [color(0x3B6CF6, alpha: 0.38), color(0x7C4DFF, alpha: 0.12), color(0x3B6CF6, alpha: 0.0)] as CFArray,
        locations: [0.0, 0.45, 1.0]
    )!
    let glowCenter = CGPoint(x: box.midX + box.width * 0.04, y: box.midY + box.height * 0.06)
    ctx.drawRadialGradient(
        glowGrad,
        startCenter: glowCenter,
        startRadius: 0,
        endCenter: glowCenter,
        endRadius: box.width * 0.58,
        options: []
    )

    // Subtle crisp glass inner rim.
    ctx.addPath(squircle)
    ctx.setStrokeColor(color(0xFFFFFF, alpha: 0.14))
    ctx.setLineWidth(max(1.0, s * 0.008))
    ctx.strokePath()

    // FreeSkydive parachute mark, in a 64x64 box (same geometry as site/favicon.svg):
    // canopy dome, panel seams, rigging lines to the jumper, jumper dot.
    let markSize = box.width * 0.74
    let origin = CGPoint(x: box.midX - markSize * 0.5, y: box.midY - markSize * 0.47)
    let k = markSize / 64.0
    func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
        CGPoint(x: origin.x + x * k, y: origin.y + y * k)
    }

    let canopy = CGMutablePath()
    canopy.move(to: pt(6, 30))
    canopy.addCurve(to: pt(32, 6), control1: pt(6, 15), control2: pt(18, 6))
    canopy.addCurve(to: pt(58, 30), control1: pt(46, 6), control2: pt(58, 15))
    // Scalloped hem: three shallow arcs back to the start.
    canopy.addQuadCurve(to: pt(40.7, 30), control: pt(49.3, 33.5))
    canopy.addQuadCurve(to: pt(23.3, 30), control: pt(32, 33.5))
    canopy.addQuadCurve(to: pt(6, 30), control: pt(14.7, 33.5))
    canopy.closeSubpath()

    // Rigging lines (under the canopy).
    ctx.saveGState()
    ctx.setLineCap(.round)
    ctx.setStrokeColor(color(0x9DB8FF, alpha: 0.85))
    ctx.setLineWidth(max(0.75, 1.6 * k))
    for x in [6.0, 23.3, 40.7, 58.0] as [CGFloat] {
        ctx.move(to: pt(x, 30.5))
        ctx.addLine(to: pt(32, 52))
    }
    ctx.strokePath()
    ctx.restoreGState()

    // Canopy glow and gradient fill.
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -s * 0.02), blur: s * 0.05, color: color(0x3B6CF6, alpha: 0.55))
    ctx.addPath(canopy)
    ctx.setFillColor(color(0x3B82F6))
    ctx.fillPath()
    ctx.restoreGState()

    ctx.saveGState()
    ctx.addPath(canopy)
    ctx.clip()
    let canopyGrad = CGGradient(
        colorsSpace: cs,
        colors: [color(0x8CCBFF), color(0x3B82F6), color(0x5B4BEA)] as CFArray,
        locations: [0.0, 0.5, 1.0]
    )!
    ctx.drawLinearGradient(canopyGrad, start: pt(10, 6), end: pt(54, 32), options: [])
    // Panel seams.
    ctx.setStrokeColor(color(0xFFFFFF, alpha: 0.28))
    ctx.setLineWidth(max(0.75, 1.1 * k))
    ctx.move(to: pt(32, 6))
    ctx.addQuadCurve(to: pt(23.3, 31), control: pt(22, 14))
    ctx.move(to: pt(32, 6))
    ctx.addQuadCurve(to: pt(40.7, 31), control: pt(42, 14))
    ctx.strokePath()
    // Specular highlight.
    ctx.translateBy(x: pt(22, 15).x, y: pt(22, 15).y)
    ctx.rotate(by: -CGFloat.pi / 7.0)
    ctx.setFillColor(color(0xFFFFFF, alpha: 0.30))
    ctx.fillEllipse(in: CGRect(x: -7 * k, y: -2.6 * k, width: 14 * k, height: 5.2 * k))
    ctx.restoreGState()

    // Jumper.
    ctx.saveGState()
    ctx.setShadow(offset: .zero, blur: s * 0.03, color: color(0xFF7A45, alpha: 0.6))
    ctx.setFillColor(color(0xFF7A45))
    let r = 5.2 * k
    let jc = pt(32, 55)
    ctx.fillEllipse(in: CGRect(x: jc.x - r, y: jc.y - r, width: 2 * r, height: 2 * r))
    ctx.restoreGState()

    ctx.restoreGState()  // unclip squircle
    NSGraphicsContext.restoreGraphicsState()
    return rep
}

let fm = FileManager.default
let tmpDir = URL(fileURLWithPath: NSTemporaryDirectory()).appendingPathComponent("FreeSkydive-\(ProcessInfo.processInfo.processIdentifier).iconset")
try? fm.removeItem(at: tmpDir)
try fm.createDirectory(at: tmpDir, withIntermediateDirectories: true)

// iconset names: icon_<pt>x<pt>.png and the 2x variant with an "@2x" suffix.
let specs: [(String, Int)] = [16, 32, 128, 256, 512].flatMap { pt in
    [1, 2].map { scale in ("icon_\(pt)x\(pt)\(scale == 2 ? "@" + "2x" : "").png", pt * scale) }
}

for (name, px) in specs {
    let rep = drawIcon(size: px)
    let data = rep.representation(using: .png, properties: [:])!
    try data.write(to: tmpDir.appendingPathComponent(name))
}

let outURL = URL(fileURLWithPath: outPath)
try fm.createDirectory(at: outURL.deletingLastPathComponent(), withIntermediateDirectories: true)

let proc = Process()
proc.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
proc.arguments = ["-c", "icns", tmpDir.path, "-o", outURL.path]
try proc.run()
proc.waitUntilExit()
guard proc.terminationStatus == 0 else {
    fputs("iconutil failed with status \(proc.terminationStatus)\n", stderr)
    exit(1)
}

// Keep a 512px preview copy only if FREEFALL_ICON_PREVIEW is set.
if let preview = ProcessInfo.processInfo.environment["FREEFALL_ICON_PREVIEW"], !preview.isEmpty {
    try? fm.removeItem(atPath: preview)
    try fm.copyItem(at: tmpDir.appendingPathComponent("icon_512x512.png"), to: URL(fileURLWithPath: preview))
}

try? fm.removeItem(at: tmpDir)
print("wrote \(outURL.path)")
