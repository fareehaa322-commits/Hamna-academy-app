import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/models.dart';

void main() {
  test('ZoomException carries honest setup message', () {
    const e = ZoomException('Zoom setup required');
    expect(e.toString(), contains('setup required'));
  });

  test('ensureZoomMeeting fails honestly without backend session', () async {
    final c = ClassSession(
      id: 'cls1',
      teacherId: 't1',
      studentId: 's1',
      course: 'Nazra',
      dateTime: DateTime.now(),
      timezone: 'UTC',
      zoomLink: '',
      zoomMeetingId: '',
      backendId: '00000000-0000-0000-0000-000000000001',
    );
    await expectLater(
      AppState.instance.ensureZoomMeeting(c),
      throwsA(isA<ZoomException>()),
    );
    // No fake meeting link is invented.
    expect(c.zoomLink, isEmpty);
    expect(c.zoomMeetingId, isEmpty);
  });

  test('saveZoomCredentials fails honestly without backend session', () async {
    final error = await AppState.instance.saveZoomCredentials(
      accountId: 'acc123456',
      clientId: 'cid123456',
      clientSecret: 'secret123456',
    );
    expect(error, isNotNull);
    expect(error, contains('log in'));
  });

  test('zoomStatus is null without backend session', () async {
    expect(await AppState.instance.zoomStatus(), isNull);
  });
}
