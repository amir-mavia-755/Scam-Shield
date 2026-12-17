package com.scamshield.app

import android.content.Context
import android.util.Log
import org.json.JSONObject
import java.util.concurrent.Executors

/** Checks one incoming message on the phone, saves the result and shows the pop-up notification. */
object AutoScanner {
    const val SMS = "SMS"
    const val WHATSAPP = "WhatsApp"

    private const val TAG = "ScamShieldScan"

    /** One background thread for both readers, so checks run one after another. */
    val executor = Executors.newSingleThreadExecutor()

    /** Call from [executor] only: starting Python and scanning are too slow for the main thread. */
    fun scanAndNotify(context: Context, source: String, sender: String, text: String) {
        try {
            val resultJson = ScamEngine.python(context)
                .getModule("sms_scanner")
                .callAttr("scan", text)
                .toString()
            val data = JSONObject(resultJson)
            val now = System.currentTimeMillis()
            val entry = JSONObject()
                .put("id", now)
                .put("time", now)
                .put("type", "message")
                .put("auto", true)
                .put("source", source)
                .put("sender", sender)
                .put("title", text.replace(Regex("\\s+"), " ").take(90))
                .put("input", text)
                .put("level", data.optString("overall_risk_level", "Low"))
                .put("score", data.optInt("overall_risk_score", 0))
                .put("data", data)
            AutoScanStore.add(context, entry)
            ScanNotifier.show(context, entry)
            MainActivity.notifyAutoScan()
        } catch (e: Throwable) {
            Log.e(TAG, "Automatic $source check failed", e)
        }
    }
}
