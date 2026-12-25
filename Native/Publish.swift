import Foundation
import Darwin

// Swap whole, already signed bundles. A failed build leaves the current app intact.
let fm = FileManager.default
let root = URL(fileURLWithPath: fm.currentDirectoryPath)
let staged = URL(fileURLWithPath: CommandLine.arguments[1])
let local = root.appendingPathComponent("Daymark.app")
let installed = URL(fileURLWithPath: "/Applications/Daymark.app")
let install = CommandLine.arguments.dropFirst(2).contains("--install")
let link = try? fm.destinationOfSymbolicLink(atPath: local.path)

func checkDaymark(_ url: URL) throws {
    guard (try? fm.destinationOfSymbolicLink(atPath: url.path)) == nil,
          Bundle(url: url)?.bundleIdentifier == "local.kashw1n.daymark" else {
        throw NSError(domain: "Daymark", code: 1, userInfo: [NSLocalizedDescriptionKey: "Unexpected app at \(url.path). Nothing was replaced."])
    }
}

func publish() throws {
    if let link, link != installed.path {
        throw CocoaError(.fileWriteFileExists)
    }
    let destination = (install || link != nil) ? installed : local
    let migrating = install && link == nil && fm.fileExists(atPath:local.path)
    if migrating { try checkDaymark(local) }
    try checkDaymark(staged)
    if fm.fileExists(atPath:destination.path) {
        try checkDaymark(destination)
        guard renamex_np(staged.path,destination.path,UInt32(RENAME_SWAP)) == 0 else {
            throw POSIXError(POSIXErrorCode(rawValue:errno) ?? .EIO)
        }
        // Keep the previous build out of Spotlight and Launch Services.
        try fm.moveItem(at:staged,to:staged.deletingLastPathComponent().appendingPathComponent("Previous"))
    } else {
        try fm.moveItem(at:staged,to:destination)
    }
    if install && link == nil {
        if migrating {
            try fm.moveItem(at:local,to:staged.deletingLastPathComponent().appendingPathComponent("BeforeInstall"))
        }
        try fm.createSymbolicLink(at:local,withDestinationURL:installed)
    }
    print("Built \(destination.path)")
}
do { try publish() } catch {
    fputs("Daymark build failed. \(error.localizedDescription)\n",stderr)
    exit(1)
}
