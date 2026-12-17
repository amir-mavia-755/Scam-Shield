package com.scamshield.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.Log
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import org.json.JSONObject
import java.util.concurrent.Executors

/**
 * Shows ScamShield's app interface in a full-screen WebView. The Flask app and detectors run
 * on the phone through Chaquopy, on 127.0.0.1, so the app works offline.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var statusText: TextView

    @Volatile
    private var serverReady = false
    private var baseUrl: String? = null

    private var pendingFileCallback: ValueCallback<Array<Uri>>? = null

    private val pickFile =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = pendingFileCallback ?: return@registerForActivityResult
            pendingFileCallback = null
            callback.onReceiveValue(
                WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
            )
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        // Keep the splash up while Python starts (first launch also unpacks the app, ~ a few seconds).
        splash.setKeepOnScreenCondition { !serverReady }

        setContentView(R.layout.activity_main)
        webView = findViewById(R.id.webview)
        statusText = findViewById(R.id.status_text)

        takeShare(intent)
        takeOpenScan(intent)
        setUpWebView()
        setUpBackButton()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        }
        startServer()
    }

    private fun startServer() {
        Executors.newSingleThreadExecutor().execute {
            try {
                val port = ScamEngine.python(applicationContext)
                    .getModule("android_server")
                    .callAttr("start")
                    .toInt()
                runOnUiThread { onServerStarted(port) }
            } catch (e: Throwable) {
                Log.e(TAG, "Could not start the ScamShield engine", e)
                runOnUiThread { onServerFailed(e) }
            }
        }
    }

    private fun onServerStarted(port: Int) {
        baseUrl = "http://127.0.0.1:$port"
        // /m/ is the app-style interface; / is the website. After a rotation/restore the
        // WebView may hold a page from an older port, so always load fresh.
        webView.loadUrl("$baseUrl/m/")
        serverReady = true
    }

    // ---- Text shared from other apps (SMS, WhatsApp, email: Share > ScamShield) ----

    @Volatile
    private var sharedText: String? = null

    private fun takeShare(intent: Intent?): Boolean {
        if (intent?.action != Intent.ACTION_SEND || intent.type?.startsWith("text/") != true) return false
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)?.trim()
        if (text.isNullOrEmpty()) return false
        sharedText = text
        return true
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (takeShare(intent) && serverReady) {
            webView.evaluateJavascript("window.onSharedText && window.onSharedText()", null)
        }
        if (takeOpenScan(intent) && serverReady) {
            webView.evaluateJavascript("window.onAutoScans && window.onAutoScans()", null)
        }
    }

    // ---- Automatic SMS checks ----

    /** Result to open after the user taps an SMS-check notification. */
    @Volatile
    private var openScanId: Long = 0

    private fun takeOpenScan(intent: Intent?): Boolean {
        val id = intent?.getLongExtra(EXTRA_OPEN_SCAN, 0L) ?: 0L
        if (id == 0L) return false
        openScanId = id
        intent?.removeExtra(EXTRA_OPEN_SCAN)
        return true
    }

    private val smsPermissions: Array<String>
        get() = buildList {
            add(Manifest.permission.RECEIVE_SMS)
            add(Manifest.permission.READ_CONTACTS)
            if (Build.VERSION.SDK_INT >= 33) add(Manifest.permission.POST_NOTIFICATIONS)
        }.toTypedArray()

    private val askSmsPermissions =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            val smsGranted = has(Manifest.permission.RECEIVE_SMS)
            AutoScanStore.setEnabled(this, smsGranted)
            if (smsGranted) ScanNotifier.ensureChannels(this)
            // Denied without a dialog: either "Don't ask again" or Android's restricted settings.
            val blocked = !smsGranted && !shouldShowRequestPermissionRationale(Manifest.permission.RECEIVE_SMS)
            pushSmsState(blocked)
        }

    // WhatsApp: ask to post pop-ups (and see contacts) first, then for "Notification access".
    private val askWhatsAppPermissions =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            ScanNotifier.ensureChannels(this)
            if (!WhatsAppListener.hasAccess(this)) openNotificationAccess()
            pushSmsState()
        }

    private fun openNotificationAccess() {
        try {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        } catch (e: ActivityNotFoundException) {
            startActivity(Intent(Settings.ACTION_SETTINGS))
        }
    }

    private fun has(permission: String) =
        ContextCompat.checkSelfPermission(this, permission) == PackageManager.PERMISSION_GRANTED

    private fun smsStateJson(blocked: Boolean = false): String = JSONObject()
        .put("supported", true)
        .put("enabled", AutoScanStore.isEnabled(this) && has(Manifest.permission.RECEIVE_SMS))
        .put("sms", has(Manifest.permission.RECEIVE_SMS))
        .put("contacts", has(Manifest.permission.READ_CONTACTS))
        .put("notifications", Build.VERSION.SDK_INT < 33 || has(Manifest.permission.POST_NOTIFICATIONS))
        .put("blocked", blocked)
        .put("whatsapp", AutoScanStore.isWhatsAppEnabled(this))
        .put("whatsappAccess", WhatsAppListener.hasAccess(this))
        .toString()

    private fun pushSmsState(blocked: Boolean = false) {
        if (!serverReady) return
        webView.evaluateJavascript("window.onSmsState && window.onSmsState(${smsStateJson(blocked)})", null)
    }

    override fun onResume() {
        super.onResume()
        current = this
        // Permissions may have been changed in Settings, and SMS may have arrived meanwhile.
        if (AutoScanStore.isWhatsAppEnabled(this)) WhatsAppListener.reconnect(this)
        if (serverReady) {
            pushSmsState()
            webView.evaluateJavascript("window.onAutoScans && window.onAutoScans()", null)
        }
    }

    override fun onPause() {
        if (current === this) current = null
        super.onPause()
    }

    /** Small API the page can call as `window.ScamShieldAndroid`. Only our local pages load here. */
    private inner class AndroidBridge {
        @JavascriptInterface
        fun readClipboard(): String {
            val clipboard = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
            val clip = clipboard.primaryClip ?: return ""
            if (clip.itemCount == 0) return ""
            return clip.getItemAt(0).coerceToText(this@MainActivity)?.toString() ?: ""
        }

        @JavascriptInterface
        fun takeSharedText(): String {
            val text = sharedText ?: return ""
            sharedText = null
            return text
        }

        @JavascriptInterface
        fun getSmsState(): String = smsStateJson()

        /** Turns automatic SMS checks on, asking for the permissions it needs. */
        @JavascriptInterface
        fun enableSmsScan() {
            runOnUiThread {
                if (has(Manifest.permission.RECEIVE_SMS)) {
                    AutoScanStore.setEnabled(this@MainActivity, true)
                    ScanNotifier.ensureChannels(this@MainActivity)
                    // Ask again for contacts/notifications if they were skipped earlier.
                    val missing = smsPermissions.filterNot { has(it) }
                    if (missing.isNotEmpty()) askSmsPermissions.launch(missing.toTypedArray()) else pushSmsState()
                } else {
                    askSmsPermissions.launch(smsPermissions)
                }
            }
        }

        @JavascriptInterface
        fun disableSmsScan() {
            AutoScanStore.setEnabled(this@MainActivity, false)
            runOnUiThread { pushSmsState() }
        }

        /** Turns WhatsApp checks on; Android's "Notification access" screen opens if needed. */
        @JavascriptInterface
        fun enableWhatsAppScan() {
            runOnUiThread {
                AutoScanStore.setWhatsAppEnabled(this@MainActivity, true)
                val missing = buildList {
                    add(Manifest.permission.READ_CONTACTS)
                    if (Build.VERSION.SDK_INT >= 33) add(Manifest.permission.POST_NOTIFICATIONS)
                }.filterNot { has(it) }
                if (missing.isNotEmpty()) {
                    askWhatsAppPermissions.launch(missing.toTypedArray())
                } else {
                    ScanNotifier.ensureChannels(this@MainActivity)
                    if (!WhatsAppListener.hasAccess(this@MainActivity)) openNotificationAccess()
                    pushSmsState()
                }
            }
        }

        @JavascriptInterface
        fun disableWhatsAppScan() {
            AutoScanStore.setWhatsAppEnabled(this@MainActivity, false)
            runOnUiThread { pushSmsState() }
        }

        @JavascriptInterface
        fun openNotificationAccessSettings() {
            runOnUiThread { openNotificationAccess() }
        }

        @JavascriptInterface
        fun openAppSettings() {
            runOnUiThread {
                startActivity(
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))
                )
            }
        }

        /** SMS and WhatsApp results checked in the background, waiting to be added to Recent checks. */
        @JavascriptInterface
        fun takeAutoScans(): String = AutoScanStore.takeAll(this@MainActivity)

        @JavascriptInterface
        fun takeOpenScanId(): String {
            val id = openScanId
            openScanId = 0
            return if (id == 0L) "" else id.toString()
        }
    }

    private fun onServerFailed(error: Throwable) {
        statusText.text = getString(R.string.engine_failed, error.message ?: error.javaClass.simpleName)
        statusText.visibility = View.VISIBLE
        webView.visibility = View.GONE
        serverReady = true
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setUpWebView() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true          // lets the file picker hand over content:// files
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture = true
            setSupportZoom(false)
        }
        webView.addJavascriptInterface(AndroidBridge(), "ScamShieldAndroid")
        webView.overScrollMode = View.OVER_SCROLL_NEVER

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                val ours = baseUrl?.let { url.toString().startsWith(it) } ?: false
                if (ours) return false
                // Anything outside the local app (links in results, etc.) opens in the browser.
                openExternally(url)
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                pendingFileCallback?.onReceiveValue(null)
                pendingFileCallback = filePathCallback

                val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    // Many file managers report APKs with a generic type, so allow anything and
                    // let the server validate it (it already rejects non-APK files).
                    type = "*/*"
                    putExtra(
                        Intent.EXTRA_MIME_TYPES,
                        arrayOf("application/vnd.android.package-archive", "application/octet-stream", "*/*")
                    )
                }
                return try {
                    pickFile.launch(Intent.createChooser(intent, getString(R.string.choose_apk)))
                    true
                } catch (e: ActivityNotFoundException) {
                    pendingFileCallback = null
                    Toast.makeText(this@MainActivity, R.string.no_file_picker, Toast.LENGTH_LONG).show()
                    false
                }
            }
        }
    }

    private fun openExternally(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show()
        }
    }

    private fun setUpBackButton() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        pendingFileCallback?.onReceiveValue(null)
        pendingFileCallback = null
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val TAG = "ScamShield"
        const val EXTRA_OPEN_SCAN = "com.scamshield.app.OPEN_SCAN_ID"

        @Volatile
        private var current: MainActivity? = null

        /** Called by SmsReceiver so an open app shows a new SMS result right away. */
        fun notifyAutoScan() {
            val activity = current ?: return
            activity.runOnUiThread {
                if (activity.serverReady) {
                    activity.webView.evaluateJavascript("window.onAutoScans && window.onAutoScans()", null)
                }
            }
        }
    }
}
