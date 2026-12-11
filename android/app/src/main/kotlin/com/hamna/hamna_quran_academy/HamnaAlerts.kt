package com.hamna.hamna_quran_academy

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject

// Incoming-call ringing + local class reminders (no FCM in this app).
// Ringing works while the app process is running; class alarms are
// held by Android AlarmManager, persisted here, and re-armed after
// reboot, so they fire with the app UI closed. Force-stop, revoked
// notifications, or an OEM battery killer can still stop them.
object HamnaAlerts {
    private const val PREFS = "hamna_alerts"
    private const val KEY_ALERTS = "class_alerts_json"
    const val ACTION_CLASS_ALERT = "com.hamna.hamna_quran_academy.CLASS_ALERT"
    private var ringtone: Ringtone? = null

    private fun vibrator(context: Context): Vibrator? =
        if (Build.VERSION.SDK_INT >= 31) {
            (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE)
                as? VibratorManager)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }

    fun startRinging(context: Context) {
        stopRinging(context)
        try {
            val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            ringtone = RingtoneManager.getRingtone(context, uri)?.apply {
                audioAttributes = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                if (Build.VERSION.SDK_INT >= 28) isLooping = true
                play()
            }
        } catch (_: Exception) {
            // Vibration below still alerts the user.
        }
        try {
            val pattern = longArrayOf(0, 700, 400, 700, 1200)
            if (Build.VERSION.SDK_INT >= 26) {
                vibrator(context)?.vibrate(
                    VibrationEffect.createWaveform(pattern, 0)
                )
            } else {
                @Suppress("DEPRECATION") vibrator(context)?.vibrate(pattern, 0)
            }
        } catch (_: Exception) {
        }
    }

    fun stopRinging(context: Context) {
        try {
            ringtone?.stop()
        } catch (_: Exception) {
        }
        ringtone = null
        try {
            vibrator(context)?.cancel()
        } catch (_: Exception) {
        }
    }

    fun exactAlarmsAllowed(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < 31) return true
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

    fun openExactAlarmSettings(context: Context) {
        if (Build.VERSION.SDK_INT < 31) return
        try {
            context.startActivity(
                Intent(
                    Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:${context.packageName}")
                ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        } catch (_: Exception) {
        }
    }

    private fun pendingIntent(context: Context, alert: JSONObject): PendingIntent {
        val intent = Intent(context, ClassAlertReceiver::class.java).apply {
            action = ACTION_CLASS_ALERT
            putExtra("id", alert.optInt("id"))
            putExtra("title", alert.optString("title"))
            putExtra("body", alert.optString("body"))
            putExtra("isStart", alert.optBoolean("isStart"))
        }
        return PendingIntent.getBroadcast(
            context, alert.optInt("id"), intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun stored(context: Context): JSONArray = try {
        JSONArray(
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(KEY_ALERTS, "[]")
        )
    } catch (_: Exception) {
        JSONArray()
    }

    /** Replace the whole alert set; returns exact-alarm allowance. */
    fun syncClassAlerts(context: Context, alerts: List<Map<String, Any?>>): Boolean {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val old = stored(context)
        for (i in 0 until old.length()) {
            old.optJSONObject(i)?.let { am.cancel(pendingIntent(context, it)) }
        }
        val json = JSONArray()
        for (a in alerts) {
            json.put(JSONObject().apply {
                put("id", (a["id"] as? Number)?.toInt() ?: 0)
                put("triggerAtMs", (a["triggerAtMs"] as? Number)?.toLong() ?: 0L)
                put("title", a["title"]?.toString() ?: "")
                put("body", a["body"]?.toString() ?: "")
                put("isStart", a["isStart"] == true)
            })
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY_ALERTS, json.toString()).apply()
        arm(context, json)
        return exactAlarmsAllowed(context)
    }

    fun rearmStored(context: Context) = arm(context, stored(context))

    private fun arm(context: Context, alerts: JSONArray) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val exact = exactAlarmsAllowed(context)
        val now = System.currentTimeMillis()
        for (i in 0 until alerts.length()) {
            val alert = alerts.optJSONObject(i) ?: continue
            val at = alert.optLong("triggerAtMs")
            if (at <= now) continue
            val pending = pendingIntent(context, alert)
            try {
                if (exact) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                } else {
                    // Still set, but Android may batch/delay it.
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                }
            } catch (_: SecurityException) {
                try {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                } catch (_: Exception) {
                }
            }
        }
    }

    fun showClassAlert(
        context: Context, id: Int, title: String, body: String, isStart: Boolean
    ) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE)
            as NotificationManager
        val channelId = if (isStart) "hamna_class_start" else "hamna_class_reminder"
        val sound = RingtoneManager.getDefaultUri(
            if (isStart) RingtoneManager.TYPE_RINGTONE
            else RingtoneManager.TYPE_NOTIFICATION
        )
        val pattern = if (isStart) longArrayOf(0, 700, 400, 700, 400, 700)
        else longArrayOf(0, 300, 200, 300)
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(
                NotificationChannel(
                    channelId,
                    if (isStart) "Class starting" else "Class reminders",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = if (isStart) "Rings when your class starts"
                    else "Reminder 10 minutes before your class"
                    setSound(
                        sound,
                        AudioAttributes.Builder()
                            .setUsage(
                                if (isStart) AudioAttributes.USAGE_ALARM
                                else AudioAttributes.USAGE_NOTIFICATION
                            )
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    enableVibration(true)
                    vibrationPattern = pattern
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                }
            )
        }
        val open = PendingIntent.getActivity(
            context, id,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(
                if (isStart) android.R.drawable.ic_lock_idle_alarm
                else android.R.drawable.ic_dialog_info
            )
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(
                if (isStart) NotificationCompat.CATEGORY_ALARM
                else NotificationCompat.CATEGORY_REMINDER
            )
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setSound(sound)
            .setVibrate(pattern)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        if (isStart) {
            // Alarm-style: keep sounding until opened/dismissed,
            // where the Android version honours the flag.
            notification.flags = notification.flags or Notification.FLAG_INSISTENT
        }
        try {
            manager.notify(id, notification)
        } catch (_: SecurityException) {
            // Notifications revoked by the user.
        }
    }

    /** One missed-call notification (backend claims each call once). */
    fun showMissedCall(context: Context, id: Int, title: String, body: String) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE)
            as NotificationManager
        val channelId = "hamna_missed_calls"
        val sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(
                NotificationChannel(
                    channelId, "Missed calls", NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Calls missed while your internet was off"
                    setSound(
                        sound,
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    enableVibration(true)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                }
            )
        }
        val open = PendingIntent.getActivity(
            context, id,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        try {
            manager.notify(
                id,
                NotificationCompat.Builder(context, channelId)
                    .setSmallIcon(android.R.drawable.sym_call_missed)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setCategory(NotificationCompat.CATEGORY_CALL)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setSound(sound)
                    .setContentIntent(open)
                    .setAutoCancel(true)
                    .build()
            )
        } catch (_: SecurityException) {
            // Notifications revoked by the user.
        }
    }
}

class ClassAlertReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        HamnaAlerts.showClassAlert(
            context,
            intent.getIntExtra("id", 1),
            intent.getStringExtra("title") ?: "HAMNA class",
            intent.getStringExtra("body") ?: "",
            intent.getBooleanExtra("isStart", false)
        )
    }
}

class HamnaBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        ) {
            HamnaAlerts.rearmStored(context)
        }
    }
}
