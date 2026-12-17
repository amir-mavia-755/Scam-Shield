package com.scamshield.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject

/** Pop-up notifications for automatic SMS and WhatsApp checks. Tapping one opens that result in the app. */
object ScanNotifier {
    private const val CHANNEL_WARN = "sms_warnings"
    private const val CHANNEL_SAFE = "sms_safe_popup"

    /** Version 1.3 showed safe results silently. Android won't raise a channel's importance, so it is replaced. */
    private const val OLD_CHANNEL_SAFE = "sms_safe"

    /** Short names of the warning signs, worded as on the app's result screen. */
    private val REASONS = mapOf(
        "urgent_language" to R.string.reason_urgent,
        "sensitive_information" to R.string.reason_private_details,
        "financial_threats" to R.string.reason_money_bait,
        "threats" to R.string.reason_threats,
        "impersonation" to R.string.reason_impersonation,
        "url_shortener" to R.string.reason_short_link,
        "unencrypted_http" to R.string.reason_http,
        "ip_address" to R.string.reason_ip_address,
        "brand_impersonation" to R.string.reason_fake_brand,
        "prize_bait" to R.string.reason_prize,
        "job_bait" to R.string.reason_job,
        "remote_access" to R.string.reason_remote_access,
        "callback_request" to R.string.reason_callback,
        "suspicious_tld" to R.string.reason_risky_ending,
        "apk_download" to R.string.reason_apk,
    )

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = context.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_WARN, context.getString(R.string.channel_warn), NotificationManager.IMPORTANCE_HIGH)
                .apply { description = context.getString(R.string.channel_warn_desc) }
        )
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_SAFE, context.getString(R.string.channel_safe), NotificationManager.IMPORTANCE_HIGH)
                .apply { description = context.getString(R.string.channel_safe_desc) }
        )
        nm.deleteNotificationChannel(OLD_CHANNEL_SAFE)
    }

    fun show(context: Context, entry: JSONObject) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return  // still saved in Recent checks
        ensureChannels(context)

        val level = entry.optString("level").lowercase()
        val sender = entry.optString("sender")
        val source = entry.optString("source", AutoScanner.SMS)
        val score = entry.optInt("score")
        val reasons = reasons(context, entry.optJSONObject("data"))
        val message = context.getString(R.string.notif_message, entry.optString("title"))

        val title: String
        val channel: String
        val color: Int
        val advice: String
        when {
            "high" in level -> {
                title = context.getString(R.string.notif_high, source, sender)
                channel = CHANNEL_WARN
                color = 0xFFEF4444.toInt()
                advice = context.getString(R.string.advice_high)
            }
            "medium" in level -> {
                title = context.getString(R.string.notif_medium, source, sender)
                channel = CHANNEL_WARN
                color = 0xFFF59E0B.toInt()
                advice = context.getString(R.string.advice_medium)
            }
            else -> {
                title = context.getString(R.string.notif_low, source, sender)
                channel = CHANNEL_SAFE
                color = 0xFF22C55E.toInt()
                advice = context.getString(R.string.advice_low)
            }
        }
        val why = if (reasons.isEmpty()) context.getString(R.string.notif_no_signs) else reasons.joinToString(", ")
        val summary = context.getString(R.string.notif_summary, score, why)
        val details = listOf(summary, advice, message).joinToString("\n")

        val id = entry.optLong("id")
        val open = Intent(context, MainActivity::class.java)
            .setAction("com.scamshield.app.OPEN_SCAN")
            .putExtra(MainActivity.EXTRA_OPEN_SCAN, id)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val tap = PendingIntent.getActivity(
            context, (id % Int.MAX_VALUE).toInt(), open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_stat_shield)
            .setColor(color)
            .setContentTitle(title)
            .setContentText(summary)
            .setStyle(NotificationCompat.BigTextStyle().bigText(details))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)  // needed for a pop-up before Android 8
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setAutoCancel(true)
            .setContentIntent(tap)
            .build()
        try {
            NotificationManagerCompat.from(context).notify((id % Int.MAX_VALUE).toInt(), notification)
        } catch (e: SecurityException) {
            // Notification permission was revoked between the check and now.
        }
    }

    private fun reasons(context: Context, data: JSONObject?): List<String> {
        val indicators = data?.optJSONArray("combined_indicators") ?: return emptyList()
        return (0 until indicators.length())
            .mapNotNull { indicators.optJSONObject(it)?.optString("category") }
            .distinct()
            .mapNotNull { category -> REASONS[category]?.let { context.getString(it) } }
    }
}
