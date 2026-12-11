import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/call_alerts_service.dart';
import 'package:hamna_quran_academy/models.dart';

ClassSession _class(
  String id,
  DateTime at, {
  String teacherId = 'me',
  String studentId = 'other',
  ClassStatus status = ClassStatus.scheduled,
}) => ClassSession(
  id: id,
  teacherId: teacherId,
  studentId: studentId,
  course: 'Tajweed',
  dateTime: at,
  timezone: 'Asia/Karachi',
  zoomLink: '',
  zoomMeetingId: '',
  status: status,
);

void main() {
  final now = DateTime.utc(2026, 12, 11, 12);

  test('10 minutes before plus ringing at start, stable ids', () {
    final start = now.add(const Duration(hours: 2));
    final alerts = planClassAlerts(
      classes: [_class('c1', start)],
      trials: const [],
      userId: 'me',
      now: now,
      nameFor: (_) => 'Amina',
    );
    expect(alerts, hasLength(2));
    expect(alerts[0].isStart, isFalse);
    expect(alerts[0].triggerAt, start.subtract(const Duration(minutes: 10)));
    expect(alerts[1].isStart, isTrue);
    expect(alerts[1].triggerAt, start);
    expect(alerts[1].body, contains('Tajweed'));
    expect(alerts[1].body, contains('Amina'));
    // Same instant regardless of device timezone label.
    expect(
      alerts[1].triggerAt.millisecondsSinceEpoch,
      start.millisecondsSinceEpoch,
    );
    expect(classAlertId('class:c1:start'), classAlertId('class:c1:start'));
    expect(alerts[0].id, isNot(alerts[1].id));
  });

  test('starting in 5 minutes still rings at start, no late reminder', () {
    final alerts = planClassAlerts(
      classes: [_class('c1', now.add(const Duration(minutes: 5)))],
      trials: const [],
      userId: 'me',
      now: now,
    );
    expect(alerts, hasLength(1));
    expect(alerts.single.isStart, isTrue);
  });

  test('cancelled, past, other people and pending trials get nothing', () {
    final alerts = planClassAlerts(
      classes: [
        _class(
          'x',
          now.add(const Duration(hours: 1)),
          status: ClassStatus.cancelled,
        ),
        _class('past', now.subtract(const Duration(hours: 1))),
        _class(
          'theirs',
          now.add(const Duration(hours: 1)),
          teacherId: 'a',
          studentId: 'b',
        ),
      ],
      trials: [
        TrialBooking(
          id: 't1',
          studentId: 'other',
          teacherId: 'me',
          course: 'Nazra',
          dateTime: now.add(const Duration(hours: 1)),
        ),
      ],
      userId: 'me',
      now: now,
    );
    expect(alerts, isEmpty);
  });

  test('confirmed trial is a meeting too', () {
    final alerts = planClassAlerts(
      classes: const [],
      trials: [
        TrialBooking(
          id: 't1',
          studentId: 'me',
          teacherId: 'other',
          course: 'Nazra',
          dateTime: now.add(const Duration(hours: 3)),
          status: BookingStatus.confirmed,
        ),
      ],
      userId: 'me',
      now: now,
    );
    expect(alerts, hasLength(2));
  });
}
