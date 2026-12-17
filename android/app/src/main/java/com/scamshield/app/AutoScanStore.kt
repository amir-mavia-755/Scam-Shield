package com.scamshield.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Settings for automatic SMS and WhatsApp checks, plus a small queue of results waiting to be shown.
 * The app's screen takes the queued results and keeps them in its own "Recent checks" history.
 * Everything stays in the app's private storage on the phone.
 */
object AutoScanStore {
    private const val PREFS = "auto_scan"
    private const val KEY_ENABLED = "enabled"
    private const val KEY_QUEUE = "queue"
    private const val MAX_QUEUE = 50
    private const val KEY_WHATSAPP = "whatsapp_enabled"
    private const val KEY_WHATSAPP_SINCE = "whatsapp_since"
    private const val KEY_SEEN = "whatsapp_seen"
    private const val MAX_SEEN = 200

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun isEnabled(context: Context) = prefs(context).getBoolean(KEY_ENABLED, false)

    fun setEnabled(context: Context, enabled: Boolean) {
        prefs(context).edit().putBoolean(KEY_ENABLED, enabled).apply()
    }

    fun isWhatsAppEnabled(context: Context) = prefs(context).getBoolean(KEY_WHATSAPP, false)

    fun setWhatsAppEnabled(context: Context, enabled: Boolean) {
        val edit = prefs(context).edit().putBoolean(KEY_WHATSAPP, enabled)
        // Only messages that arrive from now on are checked, not older unread ones.
        if (enabled && !isWhatsAppEnabled(context)) edit.putLong(KEY_WHATSAPP_SINCE, System.currentTimeMillis())
        edit.apply()
    }

    fun whatsAppSince(context: Context) = prefs(context).getLong(KEY_WHATSAPP_SINCE, 0L)

    /** Remembers a checked message. False if it was already checked. */
    @Synchronized
    fun markSeen(context: Context, key: String): Boolean {
        val seen = JSONArray(prefs(context).getString(KEY_SEEN, "[]"))
        for (i in 0 until seen.length()) if (seen.optString(i) == key) return false
        val kept = JSONArray().put(key)
        for (i in 0 until minOf(seen.length(), MAX_SEEN - 1)) kept.put(seen.get(i))
        prefs(context).edit().putString(KEY_SEEN, kept.toString()).apply()
        return true
    }

    @Synchronized
    fun add(context: Context, entry: JSONObject) {
        val queue = JSONArray(prefs(context).getString(KEY_QUEUE, "[]"))
        val kept = JSONArray().put(entry)
        for (i in 0 until minOf(queue.length(), MAX_QUEUE - 1)) kept.put(queue.get(i))
        prefs(context).edit().putString(KEY_QUEUE, kept.toString()).apply()
    }

    /** Returns queued results (newest first) and empties the queue. */
    @Synchronized
    fun takeAll(context: Context): String {
        val queue = prefs(context).getString(KEY_QUEUE, "[]") ?: "[]"
        prefs(context).edit().putString(KEY_QUEUE, "[]").apply()
        return queue
    }
}
