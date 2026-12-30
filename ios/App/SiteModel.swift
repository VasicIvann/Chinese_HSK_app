import Combine
import os
import SwiftUI
import WebKit

private let log = Logger(subsystem: "com.hsktrainer.app", category: "site")

/// The web view that shows the site, and what the rest of the app asks of it.
@MainActor
final class SiteModel: NSObject, ObservableObject {
    static let shared = SiteModel()

    enum State { case loading, shown, offline }

    @Published private(set) var state = State.loading
    /// Colour of the page, behind the status bar.
    @Published private(set) var background = UIColor(named: "LaunchBackground") ?? .systemBackground

    let web: WKWebView
    private var wanted = Links.home
    private var watching: Set<AnyCancellable> = []

    override init() {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        // Tells the site it runs in the app (frontend/lib/native.ts).
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1"
        configuration.applicationNameForUserAgent = "HSKTrainerApp/\(version)"
        web = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        configuration.userContentController.addScriptMessageHandler(Bridge(), contentWorld: .page, name: "hsk")
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        let refresh = UIRefreshControl()
        refresh.addAction(UIAction { [weak self] _ in self?.web.reload() }, for: .valueChanged)
        web.scrollView.refreshControl = refresh
        #if DEBUG
        web.isInspectable = true
        #endif
        web.publisher(for: \.themeColor)
            .combineLatest(web.publisher(for: \.underPageBackgroundColor))
            .receive(on: DispatchQueue.main)
            .sink { [weak self] theme, page in self?.follow(theme ?? page) }
            .store(in: &watching)
        #if DEBUG
        // Launched with "-offline yes": the screen shown without a connection.
        if UserDefaults.standard.bool(forKey: "offline") {
            state = .offline
            return
        }
        // "-page signup": another first page (the pictures of ios/tools/simulator.sh).
        if let page = UserDefaults.standard.string(forKey: "page") { wanted = Links.page(page) }
        #endif
        web.load(URLRequest(url: wanted))
    }

    private func follow(_ color: UIColor?) {
        if state == .shown, let color { background = color }
    }

    func open(_ url: URL) {
        guard let page = Links.page(from: url) else { return }
        wanted = page
        // Already there, maybe in the middle of an exercise: the page is left alone.
        if state == .shown, let current = web.url, current.path == page.path { return }
        web.load(URLRequest(url: page))
    }

    func open(_ shortcut: UIApplicationShortcutItem) {
        if let url = URL(string: "hsktrainer://\(shortcut.type)") { open(url) }
    }

    func retry() {
        state = .loading
        web.load(URLRequest(url: wanted))
    }

    private func share(_ file: URL) {
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = web
        sheet.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX, y: web.bounds.midY, width: 1, height: 1)
        top?.present(sheet, animated: true)
    }

    private var top: UIViewController? {
        var controller = web.window?.rootViewController
        while let next = controller?.presentedViewController { controller = next }
        return controller
    }

    private var downloads: [ObjectIdentifier: URL] = [:]
}

// MARK: - Pages

extension SiteModel: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        log.notice("asked: \(url.absoluteString, privacy: .public)")
        if action.shouldPerformDownload { return .download }
        // Frames of a page (none today) and pages made by the site itself.
        if action.targetFrame?.isMainFrame == false || ["about", "blob", "data"].contains(url.scheme) { return .allow }
        if Links.isOurs(url) {
            wanted = url
            return .allow
        }
        // Another site, an e-mail address…: in its own app.
        if action.navigationType == .linkActivated || action.targetFrame == nil { await UIApplication.shared.open(url) }
        return .cancel
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let code = (response.response as? HTTPURLResponse)?.statusCode ?? 0
        log.notice("answered: \(code) \(response.response.mimeType ?? "?", privacy: .public) \(response.response.url?.absoluteString ?? "", privacy: .public)")
        return response.canShowMIMEType ? .allow : .download
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        log.notice("page received")
        guard state != .shown else { return }
        // The splash screen stays until the page has drawn something (3 s at most).
        Task {
            _ = try? await web.callAsyncJavaScript(Self.drawn, contentWorld: .defaultClient)
            show()
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        web.scrollView.refreshControl?.endRefreshing()
    }

    private static let drawn = """
    await new Promise((done) => {
      setTimeout(done, 3000);
      new PerformanceObserver((list) => list.getEntriesByName("first-contentful-paint").length && setTimeout(done, 60)).observe({ type: "paint", buffered: true });
    });
    """

    private func show() {
        guard state != .shown, web.url != nil else { return }
        log.notice("shown")
        state = .shown
        follow(web.themeColor ?? web.underPageBackgroundColor)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        web.scrollView.refreshControl?.endRefreshing()
        let code = (error as NSError).code
        log.error("not loaded: \(error.localizedDescription, privacy: .public) (\(code))")
        // Cancelled for another page, or turned into a download. Never left behind the splash screen.
        if code == NSURLErrorCancelled || (code == 102 && state == .shown) { return }
        state = .offline
    }

    /// iOS closed the page to save memory.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
}

// MARK: - Files: "Download my data", the calendar reminder

extension SiteModel: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename name: String) async -> URL? {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent(name)
        downloads[ObjectIdentifier(download)] = file
        return file
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) { share(file) }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads[ObjectIdentifier(download)] = nil
    }
}

// MARK: - Questions of the page, microphone

extension SiteModel: WKUIDelegate {
    /// iOS asks the learner itself, once; the page must not ask a second time.
    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin, initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        origin.host == Links.host && type == .microphone ? .grant : .deny
    }

    /// Links that ask for a new window.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if Links.isOurs(url) { webView.load(action.request) } else { UIApplication.shared.open(url) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async {
        _ = await ask(message, cancel: false)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        await ask(message, cancel: true)
    }

    private func ask(_ message: String, cancel: Bool) async -> Bool {
        guard let top else { return false }
        return await withCheckedContinuation { answer in
            let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            if cancel { alert.addAction(UIAlertAction(title: String(localized: "cancel"), style: .cancel) { _ in answer.resume(returning: false) }) }
            alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in answer.resume(returning: true) })
            top.present(alert, animated: true)
        }
    }
}

struct SiteView: UIViewRepresentable {
    let site: SiteModel
    func makeUIView(context: Context) -> WKWebView { site.web }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

extension UIColor {
    /// Whether white text reads better on it.
    var isDark: Bool {
        var (r, g, b, a) = (CGFloat(0), CGFloat(0), CGFloat(0), CGFloat(0))
        getRed(&r, green: &g, blue: &b, alpha: &a)
        return 0.299 * r + 0.587 * g + 0.114 * b < 0.5
    }
}
