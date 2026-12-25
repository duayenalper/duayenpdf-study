package com.duayenalper.study

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.StandardMessageCodec
import io.flutter.plugin.platform.PlatformView
import io.flutter.plugin.platform.PlatformViewFactory
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import org.json.JSONObject

class MainActivity : FlutterActivity() {
    private var picker: ValueCallback<Array<Uri>>? = null
    private var export: File? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val messenger = flutterEngine.dartExecutor.binaryMessenger
        flutterEngine.platformViewsController.registry.registerViewFactory(
            "duayen.study/local", StudyViewFactory(this, messenger),
        )
    }

    internal fun pick(callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams) {
        if (picker != null) {
            callback.onReceiveValue(null)
            return
        }
        picker = callback
        try {
            startActivityForResult(params.createIntent(), PICK)
        } catch (_: ActivityNotFoundException) {
            picker = null
            callback.onReceiveValue(null)
            notifyFailure("Dosya seçilemedi.")
        }
    }

    internal fun save(file: File, name: String, type: String) {
        if (export != null || isFinishing || isDestroyed) {
            file.delete()
            notifyFailure("Dosya kaydedilemedi.")
            return
        }
        export = file
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            this.type = type.ifBlank { "application/octet-stream" }
            putExtra(Intent.EXTRA_TITLE, name)
        }
        try {
            startActivityForResult(intent, SAVE)
        } catch (_: ActivityNotFoundException) {
            export = null
            file.delete()
            notifyFailure("Dosya kaydedilemedi.")
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == PICK) {
            val callback = picker
            picker = null
            callback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
        }
        if (requestCode == SAVE) {
            val file = export ?: return
            export = null
            val destination = data?.data
            if (resultCode != Activity.RESULT_OK || destination == null) {
                file.delete()
                return
            }
            Thread {
                try {
                    val stream = contentResolver.openOutputStream(destination, "w") ?: error("No output stream")
                    stream.use { output -> file.inputStream().use { it.copyTo(output) } }
                } catch (_: Exception) {
                    runOnUiThread { notifyFailure("Dosya kaydedilemedi.") }
                } finally { file.delete() }
            }.start()
        }
    }

    override fun onDestroy() {
        picker?.onReceiveValue(null)
        picker = null
        export?.delete()
        export = null
        super.onDestroy()
    }

    private fun notifyFailure(message: String) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()

    private companion object {
        const val PICK = 4211
        const val SAVE = 4212
    }
}

private class StudyViewFactory(private val activity: MainActivity, private val messenger: BinaryMessenger) :
    PlatformViewFactory(StandardMessageCodec.INSTANCE) {
    override fun create(context: android.content.Context, id: Int, args: Any?) =
        StudyView(activity, messenger, id, (args as? String)?.let(Uri::parse))
}

private fun Uri.isStudyOrigin() = scheme == "http" && host == "localhost" && port == 42158 && userInfo == null

private class StudyView(activity: MainActivity, messenger: BinaryMessenger, id: Int, origin: Uri?) : PlatformView {
    private val web = WebView(activity)
    private val channel = MethodChannel(messenger, "duayen.study/view/$id")
    private val exportBridge = StudyExports(activity)

    init {
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            // SAF uploads use the content URI granted by the open-document picker.
            allowContentAccess = true
            setSupportMultipleWindows(false)
        }
        web.addJavascriptInterface(exportBridge, "StudyAndroidFiles")
        web.addJavascriptInterface(object {
            @JavascriptInterface fun postMessage(message: String) {
                if (message.length > 256) return
                web.post {
                    if (web.url?.let(Uri::parse)?.isStudyOrigin() == true) channel.invokeMethod("workspace", message)
                }
            }
        }, "StudyNavigation")
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                activity.pick(callback, params)
                return true
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = !request.url.isStudyOrigin()
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (request.url.isStudyOrigin() || request.url.scheme in listOf("blob", "data", "about")) return null
                return WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", emptyMap(), ByteArrayInputStream(byteArrayOf()))
            }
            override fun onPageFinished(view: WebView, url: String) {
                if (Uri.parse(url).isStudyOrigin()) channel.invokeMethod("loaded", null)
            }
            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) channel.invokeMethod("loadFailed", null)
            }
        }
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "load" -> {
                    if (origin?.isStudyOrigin() == true) {
                        web.loadUrl(origin.toString())
                        result.success(null)
                    } else result.error("study_origin", "Study adresi doğrulanamadı.", null)
                }
                "back" -> {
                    if (web.canGoBack()) web.goBack() else activity.moveTaskToBack(true)
                    result.success(null)
                }
                "navigate" -> {
                    val tab = JSONObject.quote(call.arguments as? String ?: "")
                    web.evaluateJavascript("document.dispatchEvent(new CustomEvent('study:navigate',{detail:$tab}))", null)
                    result.success(null)
                }
                else -> result.notImplemented()
            }
        }
    }

    override fun getView(): View = web
    override fun dispose() {
        channel.setMethodCallHandler(null)
        web.removeJavascriptInterface("StudyAndroidFiles")
        web.removeJavascriptInterface("StudyNavigation")
        exportBridge.clear()
        web.destroy()
    }
}

private class StudyExports(private val activity: MainActivity) {
    private data class Pending(val id: String, val file: File, val out: FileOutputStream, val name: String,
                               val type: String, val size: Long, var written: Long = 0)
    private var pending: Pending? = null

    @JavascriptInterface @Synchronized
    fun begin(name: String, type: String, size: Long): String? {
        if (pending != null || size !in 0L..(1024L * 1024 * 1024)) return null
        val clean = name.substringAfterLast('/').substringAfterLast('\\').filter { !it.isISOControl() }.take(180)
        val filename = if (clean.isBlank() || clean == "." || clean == "..") "DuayenStudy" else clean
        return try {
            val file = File.createTempFile("study-export-", ".tmp", activity.cacheDir)
            try {
                val id = UUID.randomUUID().toString()
                pending = Pending(id, file, FileOutputStream(file), filename, type, size)
                id
            } catch (error: Exception) {
                file.delete()
                throw error
            }
        } catch (_: Exception) { null }
    }

    @JavascriptInterface @Synchronized
    fun append(id: String, chunk: String): Boolean {
        val item = pending?.takeIf { it.id == id } ?: return false
        if (chunk.length > 360_000) return false
        return try {
            val bytes = Base64.decode(chunk, Base64.NO_WRAP)
            if (item.written + bytes.size > item.size) return false
            item.out.write(bytes)
            item.written += bytes.size
            true
        } catch (_: Exception) { false }
    }

    @JavascriptInterface @Synchronized
    fun finish(id: String): Boolean {
        val item = pending?.takeIf { it.id == id && it.written == it.size } ?: return false
        try { item.out.close() } catch (_: Exception) { clear(); return false }
        pending = null
        activity.runOnUiThread { activity.save(item.file, item.name, item.type) }
        return true
    }

    @JavascriptInterface @Synchronized
    fun cancel(id: String) { if (pending?.id == id) clear() }

    @Synchronized fun clear() {
        val item = pending ?: return
        pending = null
        runCatching { item.out.close() }
        item.file.delete()
    }
}
