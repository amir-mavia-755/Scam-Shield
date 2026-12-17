package com.scamshield.app

import android.app.Notification
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * Reads WhatsApp's message notifications, once the user has given ScamShield "Notification access".
 * Only chats from numbers that aren't saved are checked; saved contacts and groups are skipped,
 * and every other app's notifications are ignored. Nothing is sent off the phone.
 *
 * WhatsApp has no way for other apps to read its chats, so this only sees what appears in a
 * notification: muted chats, or messages read while WhatsApp is open, are not checked.
 */
class WhatsAppListener : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName !in PACKAGES) return
        val app = applicationContext
        if (!AutoScanStore.isWhatsAppEnabled(app)) return

        val notification = sbn.notification ?: return
        if (sbn.isOngoing || notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return

        val style = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(notification)
        val extras = notification.extras
        if (style?.isGroupConversation == true ||
            extras.getBoolean(NotificationCompat.EXTRA_IS_GROUP_CONVERSATION, false)
        ) return

        val chatName = cleanName(extras.getCharSequence(Notification.EXTRA_TITLE))

        // (sender, text, time). A message with no sender person is the user's own reply.
        val messages = if (style != null) {
            style.messages.mapNotNull { message ->
                val person = message.person ?: return@mapNotNull null
                Triple(cleanName(person.name).ifEmpty { chatName }, message.text?.toString().orEmpty(), message.timestamp)
            }
        } else if (notification.category == Notification.CATEGORY_MESSAGE) {
            listOf(Triple(chatName, extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty(), notification.`when`))
        } else {
            return  // calls, backups and other WhatsApp notices
        }

        val since = AutoScanStore.whatsAppSince(app)
        for ((sender, rawText, time) in messages) {
            val text = rawText.trim()
            if (text.isEmpty() || MEDIA_ONLY.matches(text)) continue
            if (time < since || !isUnsavedSender(app, sender)) continue
            // WhatsApp posts the same message again when the notification updates.
            if (!AutoScanStore.markSeen(app, "$sender|$time|${text.hashCode()}")) continue
            AutoScanner.executor.execute {
                AutoScanner.scanAndNotify(app, AutoScanner.WHATSAPP, sender, text)
            }
        }
    }

    /** WhatsApp names a chat by its number, or "~name", only when the sender isn't saved. */
    private fun isUnsavedSender(context: Context, sender: String): Boolean {
        if (sender.startsWith("~")) return true
        return SmsReceiver.isPhoneNumber(sender) && !SmsReceiver.isContact(context, sender)
    }

    /** Drops the invisible direction marks around numbers and a trailing "(2 messages)". */
    private fun cleanName(name: CharSequence?): String =
        name?.toString().orEmpty()
            .replace(INVISIBLE, "")
            .replace(MESSAGE_COUNT, "")
            .trim()

    companion object {
        private val PACKAGES = setOf("com.whatsapp", "com.whatsapp.w4b")
        private val INVISIBLE = Regex("[\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069]")
        private val MESSAGE_COUNT = Regex("\\s*\\(\\d+ [^)0-9]+\\)$")
        private val MEDIA_ONLY = Regex(
            "(📷 Photo|🎥 Video|🎤 Voice message.*|💟 Sticker|Sticker|(👾 )?GIF|📍 (Live )?[Ll]ocation|" +
                "Sensitive notification content hidden)"
        )

        fun hasAccess(context: Context): Boolean =
            context.packageName in NotificationManagerCompat.getEnabledListenerPackages(context)

        /** Some phones drop the connection after an app update; this asks Android to restore it. */
        fun reconnect(context: Context) {
            if (Build.VERSION.SDK_INT >= 24 && hasAccess(context)) {
                requestRebind(ComponentName(context, WhatsAppListener::class.java))
            }
        }
    }
}
