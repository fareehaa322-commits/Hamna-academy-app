// Incoming-call ringing and local class reminders.
//
// No push provider (FCM) is configured in this app, so these are the
// honest local pieces:
//  * an incoming call detected while the app process is running rings
//    the phone's real ringtone + vibration (Android platform channel);
//  * class/trial times already synced to this device are handed to
//    Android AlarmManager, so the 10-minute reminder and the
//    class-start ringing notification fire even if the app UI is
//    closed (unless the user force-stops the app, revokes
//    notifications, or the OEM blocks alarms). A call that arrives
//    while the app is killed still needs FCM + a server sender.
//
// Times: ClassSession/TrialBooking dateTime values are instants
// (backend ISO timestamps parsed by DateTime.parse), so scheduling by
// millisecondsSinceEpoch is timezone-correct on any device; the
// stored timezone label is display-only. A naive locally-created
// time is treated as device-local, which is how the UI created it.
import 'package:flutter/services.dart';

import 'localization.dart';
import 'models.dart';

class ScheduledClassAlert {
  final int id;
  final String key;
  final DateTime triggerAt;
  final String title;
  final String body;
  final bool isStart;
  const ScheduledClassAlert({
    required this.id,
    required this.key,
    required this.triggerAt,
    required this.title,
    required this.body,
    required this.isStart,
  });

  Map<String, Object?> toChannelMap() => {
    'id': id,
    'key': key,
    'triggerAtMs': triggerAt.millisecondsSinceEpoch,
    'title': title,
    'body': body,
    'isStart': isStart,
  };
}

/// Stable 30-bit id (FNV-1a) so re-syncing replaces the same alarm
/// instead of stacking duplicates, across app restarts.
int classAlertId(String key) {
  var hash = 0x811c9dc5;
  for (final unit in key.codeUnits) {
    hash ^= unit;
    hash = (hash * 0x01000193) & 0xffffffff;
  }
  return (hash & 0x3fffffff) + 1;
}

/// Pure planner (unit-tested): two alerts per upcoming meeting of
/// [userId] — 10 minutes before, and ringing at the start time.
/// Cancelled/completed/not-held classes and unconfirmed trials get
/// nothing; alerts whose moment has already passed are dropped (a
/// class starting in 5 minutes still gets its start ring).
List<ScheduledClassAlert> planClassAlerts({
  required List<ClassSession> classes,
  required List<TrialBooking> trials,
  required String userId,
  required DateTime now,
  String Function(String userId)? nameFor,
  int maxMeetings = 50,
}) {
  final meetings = <({String key, DateTime start, String label})>[];
  String label(String course, String otherId, String kind) {
    final other = nameFor?.call(otherId).trim() ?? '';
    final what = course.trim().isEmpty ? kind : course.trim();
    return other.isEmpty ? what : '$what ${tr('with')} $other';
  }

  for (final c in classes) {
    if (c.teacherId != userId && c.studentId != userId) continue;
    if (c.status != ClassStatus.scheduled &&
        c.status != ClassStatus.rescheduled) {
      continue;
    }
    meetings.add((
      key: 'class:${c.backendId ?? c.id}',
      start: c.dateTime,
      label: label(
        c.course,
        c.teacherId == userId ? c.studentId : c.teacherId,
        tr('Class'),
      ),
    ));
  }
  for (final t in trials) {
    if (t.teacherId != userId && t.studentId != userId) continue;
    // Only a confirmed trial is a real meeting time.
    if (t.status != BookingStatus.confirmed) continue;
    meetings.add((
      key: 'trial:${t.backendId ?? t.id}',
      start: t.dateTime,
      label: label(
        t.course,
        t.teacherId == userId ? t.studentId : t.teacherId,
        tr('Trial class'),
      ),
    ));
  }
  meetings
    ..removeWhere((m) => !m.start.isAfter(now))
    ..sort((a, b) => a.start.compareTo(b.start));

  final alerts = <ScheduledClassAlert>[];
  for (final m in meetings.take(maxMeetings)) {
    final reminderAt = m.start.subtract(const Duration(minutes: 10));
    if (reminderAt.isAfter(now)) {
      final key = '${m.key}:before10';
      alerts.add(
        ScheduledClassAlert(
          id: classAlertId(key),
          key: key,
          triggerAt: reminderAt,
          title: tr('Class in 10 minutes'),
          body: '${m.label} — ${tr('your class starts in 10 minutes.')}',
          isStart: false,
        ),
      );
    }
    final key = '${m.key}:start';
    alerts.add(
      ScheduledClassAlert(
        id: classAlertId(key),
        key: key,
        triggerAt: m.start,
        title: tr('Your class is starting now'),
        body: '${m.label} — ${tr('open the app to join your class.')}',
        isStart: true,
      ),
    );
  }
  return alerts;
}

/// Pure missed-call notification content (unit-tested). The backend
/// claims each missed call exactly once, so this is shown once.
({int id, String title, String body}) missedCallNotification(
  Map<String, dynamic> call,
) {
  final name = '${call['caller_name'] ?? ''}'.trim();
  final who = name.isEmpty ? 'HAMNA user' : name;
  final at = DateTime.tryParse('${call['created_at'] ?? ''}')?.toLocal();
  final when = at == null
      ? ''
      : ' (${at.hour.toString().padLeft(2, '0')}:'
            '${at.minute.toString().padLeft(2, '0')})';
  return (
    id: classAlertId('missed:${call['call_id']}'),
    title: tr('Missed call'),
    body:
        '$who ${tr('called you while you were away or your internet was off.')}$when '
        '${tr('Open the app to call back.')}',
  );
}

class CallAlertsService {
  static const _channel = MethodChannel('hamna/alerts');

  static Future<void> _call(String method, [Object? args]) async {
    try {
      await _channel.invokeMethod(method, args);
    } on MissingPluginException {
      // Tests / non-Android: no native ringing, never faked.
    } on PlatformException {
      // Ringing must never crash a call or the home screen.
    }
  }

  /// Real phone ringtone + repeating vibration until [stopRinging].
  static Future<void> startRinging() => _call('startRinging');

  static Future<void> stopRinging() => _call('stopRinging');

  /// Replace this device's whole class-alert set (old alarms for
  /// cancelled/rescheduled/logged-out meetings are cancelled natively).
  /// Returns whether Android allows exact alarms (false = alarms are
  /// still set, but Android may delay them; null = unavailable).
  static Future<bool?> syncClassAlerts(List<ScheduledClassAlert> alerts) async {
    try {
      return await _channel.invokeMethod<bool>('syncClassAlerts', {
        'alerts': alerts.map((a) => a.toChannelMap()).toList(),
      });
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static Future<void> showMissedCall(Map<String, dynamic> call) {
    final n = missedCallNotification(call);
    return _call('showMissedCall', {
      'id': n.id,
      'title': n.title,
      'body': n.body,
    });
  }

  /// Android "Alarms & reminders" settings for this app, so the user
  /// can allow exact class times. Only ever opened from a user tap.
  static Future<void> openExactAlarmSettings() =>
      _call('openExactAlarmSettings');
}
