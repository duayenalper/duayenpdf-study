import Flutter
import UIKit
import WebKit

@main
@objc class AppDelegate: FlutterAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    if let registrar = registrar(forPlugin: "DuayenStudyLocalView") {
      registrar.register(StudyViewFactory(messenger: registrar.messenger()), withId: "duayen.study/local")
    }
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}

private final class StudyViewFactory: NSObject, FlutterPlatformViewFactory {
  let messenger: FlutterBinaryMessenger

  init(messenger: FlutterBinaryMessenger) {
    self.messenger = messenger
  }

  func createArgsCodec() -> FlutterMessageCodec & NSObjectProtocol {
    FlutterStandardMessageCodec.sharedInstance()
  }

  func create(withFrame frame: CGRect, viewIdentifier viewId: Int64, arguments args: Any?) -> FlutterPlatformView {
    StudyView(frame: frame, viewId: viewId, url: (args as? String).flatMap { URL(string: $0) }, messenger: messenger)
  }
}

private final class StudyNavigationHandler: NSObject, WKScriptMessageHandler {
  weak var view: StudyView?

  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    let origin = message.frameInfo.securityOrigin
    guard message.frameInfo.isMainFrame, origin.protocol == "http", origin.host == "localhost", origin.port == 42158,
          let text = message.body as? String, text.utf8.count <= 256 else { return }
    view?.publishWorkspace(text)
  }
}

private final class StudyView: NSObject, FlutterPlatformView, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
  private let webView: WKWebView
  private let startURL: URL?
  private let channel: FlutterMethodChannel
  private var downloads: [ObjectIdentifier: URL] = [:]

  init(frame: CGRect, viewId: Int64, url: URL?, messenger: FlutterBinaryMessenger) {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .default()
    webView = WKWebView(frame: frame, configuration: config)
    startURL = url
    channel = FlutterMethodChannel(name: "duayen.study/view/\(viewId)", binaryMessenger: messenger)
    super.init()
    let navigation = StudyNavigationHandler()
    navigation.view = self
    config.userContentController.add(navigation, name: "StudyNavigation")
    webView.navigationDelegate = self
    webView.uiDelegate = self
    webView.scrollView.contentInsetAdjustmentBehavior = .never
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self else { result(FlutterMethodNotImplemented); return }
      if call.method == "navigate", let tab = call.arguments as? String,
         let data = try? JSONEncoder().encode(tab), let encoded = String(data: data, encoding: .utf8) {
        self.webView.evaluateJavaScript("document.dispatchEvent(new CustomEvent('study:navigate',{detail:\(encoded)}))")
        result(nil)
        return
      }
      guard call.method == "load" else { result(FlutterMethodNotImplemented); return }
      guard let url = self.startURL, self.isStudyURL(url) else {
        result(FlutterError(code: "study_origin", message: "Study adresi doğrulanamadı.", details: nil))
        return
      }
      self.webView.load(URLRequest(url: url))
      result(nil)
    }
  }

  func view() -> UIView { webView }

  fileprivate func publishWorkspace(_ message: String) { channel.invokeMethod("workspace", arguments: message) }

  private func isStudyURL(_ url: URL) -> Bool {
    url.scheme == "http" && url.host == "localhost" && url.port == 42158 &&
      url.user == nil && url.password == nil
  }

  private func isStudyDownload(_ url: URL) -> Bool {
    if isStudyURL(url) { return true }
    guard url.scheme == "blob", let origin = URL(string: String(url.absoluteString.dropFirst(5))) else { return false }
    return isStudyURL(origin)
  }

  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
               decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let url = action.request.url else { decisionHandler(.cancel); return }
    if action.shouldPerformDownload && isStudyDownload(url) { decisionHandler(.download); return }
    if url.absoluteString == "about:blank" && action.targetFrame?.isMainFrame == false {
      decisionHandler(.allow)
      return
    }
    decisionHandler(isStudyURL(url) ? .allow : .cancel)
  }

  func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
               decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
    guard let url = response.response.url else { decisionHandler(.cancel); return }
    if url.absoluteString == "about:blank" && !response.isForMainFrame { decisionHandler(.allow); return }
    guard isStudyDownload(url) else { decisionHandler(.cancel); return }
    let disposition = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")
    decisionHandler(response.canShowMIMEType && disposition?.lowercased().hasPrefix("attachment") != true ? .allow : .download)
  }

  func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
               for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
    if let url = navigationAction.request.url, isStudyURL(url) { webView.load(navigationAction.request) }
    return nil
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    channel.invokeMethod("loaded", arguments: nil)
  }

  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
    reportLoadFailure(error)
  }

  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
    reportLoadFailure(error)
  }

  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

  private func reportLoadFailure(_ error: Error) {
    if (error as NSError).code != NSURLErrorCancelled { channel.invokeMethod("loadFailed", arguments: nil) }
  }

  func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
    download.delegate = self
  }

  func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
    download.delegate = self
  }

  func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
    let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
    do {
      try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
      let name = (suggestedFilename as NSString).lastPathComponent
      let filename = name.isEmpty || name == "." || name == ".." || name == "/" ? "DuayenStudy" : name
      let destination = directory.appendingPathComponent(filename)
      downloads[ObjectIdentifier(download)] = destination
      completionHandler(destination)
    } catch {
      completionHandler(nil)
      showDownloadError()
    }
  }

  func downloadDidFinish(_ download: WKDownload) {
    guard let url = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
    guard let presenter = presenter() else {
      try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
      return
    }
    let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
    share.popoverPresentationController?.sourceView = webView
    share.popoverPresentationController?.sourceRect = CGRect(x: webView.bounds.midX, y: webView.bounds.midY, width: 1, height: 1)
    share.completionWithItemsHandler = { _, _, _, _ in
      try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
    }
    presenter.present(share, animated: true)
  }

  func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
    if let url = downloads.removeValue(forKey: ObjectIdentifier(download)) {
      try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
    }
    showDownloadError()
  }

  private func presenter() -> UIViewController? {
    var controller = webView.window?.rootViewController
    while let presented = controller?.presentedViewController { controller = presented }
    return controller
  }

  private func showDownloadError() {
    let alert = UIAlertController(title: "Dosya kaydedilemedi", message: nil, preferredStyle: .alert)
    alert.addAction(UIAlertAction(title: "Kapat", style: .cancel))
    presenter()?.present(alert, animated: true)
  }
}
