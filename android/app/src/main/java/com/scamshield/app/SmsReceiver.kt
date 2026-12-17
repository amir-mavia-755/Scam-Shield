package com.scamshield.app

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.ContactsContract
import android.provider.Telephony
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * Receives incoming SMS. Messages from phone numbers that aren't in the contacts are checked
 * with ScamShield's message detector on the phone, saved to Recent checks and announced with
 * a notification. Contacts and business sender IDs (like "VM-HDFCBK") are skipped.
 * The message is only read; it isn't changed, blocked or sent anywhere.
 */
class SmsReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
        if (!AutoScanStore.isEnabled(context)) return

        val parts = try {
            Telephony.Sms.Intents.getMessagesFromIntent(intent)
        } catch (e: Exception) {
            Log.w(TAG, "Unreadable SMS broadcast", e)
            return
        } ?: return
        if (parts.isEmpty()) return

        // A long SMS arrives in several parts; join them per sender.
        val bySender = linkedMapOf<String, StringBuilder>()
        for (part in parts) {
            val sender = part?.displayOriginatingAddress ?: part?.originatingAddress ?: continue
            bySender.getOrPut(sender) { StringBuilder() }.append(part.displayMessageBody ?: part.messageBody ?: "")
        }

        val app = context.applicationContext
        val pending = goAsync()
        AutoScanner.executor.execute {
            try {
                for ((sender, body) in bySender) {
                    val text = body.toString().trim()
                    if (text.isEmpty() || !isPhoneNumber(sender) || isContact(app, sender)) continue
                    AutoScanner.scanAndNotify(app, AutoScanner.SMS, sender, text)
                }
            } catch (e: Throwable) {
                Log.e(TAG, "Automatic SMS check failed", e)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        private const val TAG = "ScamShieldSms"

        /** Real phone numbers only: business sender IDs contain letters, short codes have few digits. */
        fun isPhoneNumber(address: String): Boolean {
            if (address.any { it.isLetter() }) return false
            return address.count { it.isDigit() } >= 7
        }

        fun isContact(context: Context, number: String): Boolean {
            val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS) ==
                PackageManager.PERMISSION_GRANTED
            // Without contacts access we can't tell, so treat the sender as unknown and check it.
            if (!granted) return false
            val uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number))
            return try {
                context.contentResolver.query(uri, arrayOf(ContactsContract.PhoneLookup._ID), null, null, null)
                    ?.use { it.count > 0 } ?: false
            } catch (e: Exception) {
                false
            }
        }
    }
}
