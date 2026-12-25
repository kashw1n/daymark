import AppKit
import WebKit

final class Daymark: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private enum Appearance: String { case light, dark, system }
    private var appearance = Appearance(rawValue: UserDefaults.standard.string(forKey: "appearance") ?? "") ?? .light
    private func applyAppearance() {
        switch appearance {
        case .light: window.appearance = NSAppearance(named: .aqua)
        case .dark: window.appearance = NSAppearance(named: .darkAqua)
        case .system: window.appearance = nil
        }
        window.backgroundColor = .windowBackgroundColor
        web.underPageBackgroundColor = .windowBackgroundColor
    }
    private var window: NSWindow!
    private var web: WKWebView!
    private var displayEnteredFullscreen = false
    private var loaded = false
    private let file = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Daymark/calendar.json")

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        func submenu(_ title: String) -> NSMenu {
            let child = NSMenu(title: title)
            menu.addItem(withTitle: title, action: nil, keyEquivalent: "").submenu = child
            return child
        }
        let main = submenu("Daymark")
        main.addItem(withTitle: "About Daymark", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        main.addItem(.separator())
        main.addItem(withTitle: "Hide Daymark", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        main.addItem(withTitle: "Quit Daymark", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let fileMenu = submenu("File")
        fileMenu.addItem(withTitle: "New Item", action: #selector(newItem), keyEquivalent: "n").target = self
        fileMenu.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        let edit = submenu("Edit")
        for (title, selector, key) in [("Undo","undo:","z"),("Redo","redo:","Z"),("Cut","cut:","x"),("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")] {
            edit.addItem(withTitle: title, action: Selector(selector), keyEquivalent: key)
        }
        edit.addItem(withTitle: "Find", action: #selector(findItem), keyEquivalent: "f").target = self
        let view = submenu("View")
        view.addItem(withTitle:"Toggle Display Mode", action:#selector(displayMode), keyEquivalent:"D").target = self
        view.addItem(withTitle:"Toggle Full Screen", action:#selector(NSWindow.toggleFullScreen(_:)), keyEquivalent:"f").keyEquivalentModifierMask = [.command, .control]
        let windows = submenu("Window")
        windows.addItem(withTitle:"Minimize", action:#selector(NSWindow.performMiniaturize(_:)), keyEquivalent:"m")
        windows.addItem(withTitle:"Zoom", action:#selector(NSWindow.performZoom(_:)), keyEquivalent:"")
        NSApp.windowsMenu = windows
        NSApp.mainMenu = menu

        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440,height: 900)
        let size = NSSize(width:min(1520, screen.width * 0.94), height:min(1550,screen.height * 0.94))
        window = NSWindow(contentRect:NSRect(origin:.zero, size:size), styleMask:[.titled,.closable,.miniaturizable,.resizable,.fullSizeContentView], backing:.buffered, defer:false)
        window.title = "Daymark"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.minSize = NSSize(width:760,height:615)
        window.delegate = self
        window.center()
        window.setFrameAutosaveName("DaymarkMain")
        window.isReleasedWhenClosed = false

        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name:"daymark")
        config.websiteDataStore = .nonPersistent()
        web = WKWebView(frame: .zero,configuration:config)
        web.navigationDelegate = self
        window.contentView = web
        applyAppearance()
        load()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }

    func load() {
        var json = "null"
        loaded = false
        do {
            try FileManager.default.createDirectory(at:file.deletingLastPathComponent(),withIntermediateDirectories:true)
            let bytes: Data
            if FileManager.default.fileExists(atPath:file.path) {
                bytes = try Data(contentsOf:file)
            } else {
                bytes = Data(#"{"items":[],"notes":{}}"#.utf8)
            }
            let value = try JSONSerialization.jsonObject(with:bytes)
            guard let contents = value as? [String:Any], contents["items"] is [[String:Any]], contents["notes"] is [String:String] else {
                throw CocoaError(.fileReadCorruptFile)
            }
            json = String(decoding:try JSONSerialization.data(withJSONObject:contents),as:UTF8.self)
            loaded = true
        } catch {
            NSLog("Calendar unavailable: %@", error.localizedDescription)
        }
        let controller = web.configuration.userContentController
        controller.removeAllUserScripts()
        let initial = "window.initialAppearance = '\(appearance.rawValue)'; window.initialCalendar = \(json);"
        controller.addUserScript(WKUserScript(source:initial,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        let folder = Bundle.main.resourceURL!.appendingPathComponent("Web")
        web.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo:folder)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String:Any] else {return}
        switch body["action"] as? String {
        case "appearance":
            guard let value = body["choice"] as? String, let choice = Appearance(rawValue: value) else { return }
            appearance = choice
            UserDefaults.standard.set(value, forKey: "appearance")
            applyAppearance()
        case "save":
            guard loaded, let state = body["data"] as? [String:Any] else {return}
            do {
                let bytes = try JSONSerialization.data(withJSONObject:state,options:[.prettyPrinted,.sortedKeys])
                try bytes.write(to:file,options:.atomic)
            } catch {
                web.evaluateJavaScript("storageError('Could not save changes to disk. Please check available storage.')")
            }
        case "display":
            let on = body["on"] as? Bool == true
            if on {displayEnteredFullscreen = !window.styleMask.contains(.fullScreen)}
            if displayEnteredFullscreen && on != window.styleMask.contains(.fullScreen) {
                window.toggleFullScreen(nil)
            }
        default:break
        }
    }
    func windowDidExitFullScreen(_ notification: Notification) {
        displayEnteredFullscreen = false
        web.evaluateJavaScript("display(false,false)")
    }
    @objc func newItem() { web.evaluateJavaScript("if(!wall && !document.querySelector('dialog[open]')) editor()") }
    @objc func findItem() { web.evaluateJavaScript("if(!wall && !document.querySelector('dialog[open]')) browse('search')") }
    @objc func displayMode() { web.evaluateJavaScript("if(!document.querySelector('dialog[open]')) display(!wall)") }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

let app = NSApplication.shared
let delegate = Daymark()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
