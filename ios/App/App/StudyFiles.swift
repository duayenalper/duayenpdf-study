import Capacitor
import UIKit

final class StudyViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(StudyFiles())
        bridge?.registerPluginInstance(StudyVideo())
    }
}

@objc(StudyFiles)
final class StudyFiles: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    let identifier = "StudyFiles"
    let jsName = "StudyFiles"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "begin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "append", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "discard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "makePDF", returnType: CAPPluginReturnPromise)
    ]

    private let root = FileManager.default.temporaryDirectory.appendingPathComponent("StudyExports", isDirectory: true)
    private var files: [String: URL] = [:]
    private var pending: CAPPluginCall?

    override func load() {
        // A previously interrupted export is no longer in use.
        try? FileManager.default.removeItem(at: root)
    }

    @objc func begin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let name = call.getString("name"), !name.isEmpty,
                  name != ".", name != "..", !name.contains("/"), !name.contains("\\"), !name.contains("\0") else {
                call.reject("Geçersiz dosya adı.")
                return
            }
            let id = UUID().uuidString
            let directory = self.root.appendingPathComponent(id, isDirectory: true)
            let file = directory.appendingPathComponent(name)
            do {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
                try Data().write(to: file)
                self.files[id] = file
                call.resolve(["id": id])
            } catch {
                try? FileManager.default.removeItem(at: directory)
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func append(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = call.getString("id"), let file = self.files[id],
                  let encoded = call.getString("data"), let data = Data(base64Encoded: encoded) else {
                call.reject("Dosya parçası açılamadı.")
                return
            }
            do {
                let handle = try FileHandle(forWritingTo: file)
                defer { try? handle.close() }
                try handle.seekToEnd()
                try handle.write(contentsOf: data)
                call.resolve()
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = call.getString("id"), let file = self.files[id],
                  let presenter = self.bridge?.viewController, presenter.presentedViewController == nil,
                  presenter.viewIfLoaded?.window != nil, self.pending == nil else {
                call.reject("Dosya menüsü açılamadı. Lütfen yeniden dene.")
                return
            }
            if call.getBool("share") == true {
                let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
                sheet.popoverPresentationController?.sourceView = presenter.view
                sheet.popoverPresentationController?.sourceRect = CGRect(
                    x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1
                )
                sheet.completionWithItemsHandler = { _, completed, _, error in
                    if let error {
                        call.reject(error.localizedDescription)
                    } else {
                        call.resolve(["completed": completed])
                    }
                }
                presenter.present(sheet, animated: true)
            } else {
                let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
                picker.delegate = self
                self.pending = call
                presenter.present(picker, animated: true)
            }
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        pending?.resolve(["completed": !urls.isEmpty])
        pending = nil
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        pending?.resolve(["completed": false])
        pending = nil
    }

    @objc func makePDF(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let html = call.getString("html"), !html.isEmpty else {
                call.reject("PDF içeriği boş.")
                return
            }
            let renderer = StudyPrintRenderer()
            renderer.addPrintFormatter(UIMarkupTextPrintFormatter(markupText: html), startingAtPageAt: 0)
            let pages = renderer.numberOfPages
            guard pages > 0 else {
                call.reject("PDF oluşturulamadı.")
                return
            }
            renderer.prepare(forDrawingPages: NSRange(location: 0, length: pages))
            let pdf = UIGraphicsPDFRenderer(bounds: renderer.paperRect).pdfData { context in
                for page in 0..<pages {
                    context.beginPage()
                    renderer.drawPage(at: page, in: renderer.paperRect)
                }
            }
            call.resolve(["data": pdf.base64EncodedString()])
        }
    }

    @objc func discard(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id"), let file = self.files.removeValue(forKey: id) {
                try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
            }
            call.resolve()
        }
    }
}


private final class StudyPrintRenderer: UIPrintPageRenderer {
    override var paperRect: CGRect { CGRect(x: 0, y: 0, width: 595, height: 842) }
    override var printableRect: CGRect { paperRect.insetBy(dx: 36, dy: 36) }
}
