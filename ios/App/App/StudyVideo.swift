import Capacitor
import UIKit
import WebKit

@objc(StudyVideo)
final class StudyVideo: CAPPlugin, CAPBridgedPlugin {
    let identifier = "StudyVideo"
    let jsName = "StudyVideo"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise)]

    @objc func open(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = call.getString("id"),
                  id.range(of: "^[A-Za-z0-9_-]{11}$", options: .regularExpression) != nil,
                  let presenter = self.bridge?.viewController,
                  presenter.presentedViewController == nil else {
                call.reject("Video açılamadı.")
                return
            }
            let player = StudyPlayer(id: id)
            presenter.present(UINavigationController(rootViewController: player), animated: true)
            call.resolve()
        }
    }
}

private final class StudyPlayer: UIViewController, WKNavigationDelegate {
    private let id: String

    init(id: String) {
        self.id = id
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Video dersi"
        view.backgroundColor = .systemBackground
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            title: "Kapat", style: .done, target: self, action: #selector(close)
        )
        navigationItem.rightBarButtonItem = UIBarButtonItem(
            title: "YouTube’da aç", style: .plain, target: self, action: #selector(openInYouTube)
        )

        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        configuration.websiteDataStore = .nonPersistent()
        let player = WKWebView(frame: .zero, configuration: configuration)
        player.navigationDelegate = self
        player.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(player)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            player.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            player.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            player.topAnchor.constraint(equalTo: safe.topAnchor),
            player.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
        ])

        // Google's embedded-player identification format for a local iOS app.
        let bundleID = Bundle.main.bundleIdentifier ?? "com.duayenalper.study"
        let referrer = URL(string: "https://\(bundleID)/")
        player.loadHTMLString("""
        <!doctype html><html lang="tr"><head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="referrer" content="strict-origin-when-cross-origin">
        <style>body{margin:0;background:#000;display:grid;min-height:100vh;place-items:center}
        iframe{width:100%;height:56.25vw;min-height:200px;border:0}</style></head>
        <body><iframe title="Video dersi" src="https://www.youtube-nocookie.com/embed/\(id)?playsinline=1&amp;rel=0"
        allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></body></html>
        """, baseURL: referrer)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        // Keep the player in this view and give other links to the system.
        if action.navigationType == .linkActivated,
           action.targetFrame?.isMainFrame != false,
           let url = action.request.url,
           url.scheme == "https" {
            await UIApplication.shared.open(url)
            return .cancel
        }
        return .allow
    }

    @objc private func close() { dismiss(animated: true) }

    @objc private func openInYouTube() {
        if let url = URL(string: "https://www.youtube.com/watch?v=\(id)") {
            UIApplication.shared.open(url, options: [:])
        }
    }
}
