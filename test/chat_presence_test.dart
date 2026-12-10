import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/data/serialization.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/chat_detail_screen.dart';

import 'fixture.dart';

void main() {
  tearDown(() => appLanguage.value = 'English');

  test('message receipts map from backend and persist locally', () {
    final msg = messageFromRow({
      'id': 'm1',
      'sender_id': 't1',
      'body': 'Assalamu Alaikum',
      'message_type': 'text',
      'created_at': '2026-12-10T05:00:00Z',
      'delivered_at': '2026-12-10T05:01:00Z',
      'read_at': '2026-12-10T05:02:00Z',
    }, (id) => id, 'cv1');
    expect(msg.isDelivered, isTrue);
    expect(msg.isRead, isTrue);
    final restored = messageFromJson(messageToJson(msg));
    expect(restored.deliveredAt, msg.deliveredAt);
    expect(restored.readAt, msg.readAt);
  });

  test('counterpart profile has safe ID/course and no contact fields', () {
    final profile = chatCounterpartFromRow({
      'conversation_id': 'cv1',
      'user_id': 's1',
      'public_id': 'HAM-1234ABCD',
      'full_name': 'Student One',
      'role': 'student',
      'country': 'USA',
      'timezone': 'America/New_York',
      'is_online': true,
      'local_time': '1:00 AM',
      'course_name': 'Nazra Quran',
      'age_years': 10,
    });
    expect(profile.publicId, 'HAM-1234ABCD');
    expect(profile.course, 'Nazra Quran');
    expect(profile.isOnline, isTrue);
  });

  test('chat presence labels localize in Arabic Chinese Malay', () {
    for (final lang in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = lang;
      for (final source in ['Online', 'Student ID', 'Studying', 'Delivered', 'Read']) {
        expect(tr(source), isNot(source), reason: '$lang $source');
      }
    }
  });

  testWidgets('chat header shows online ID course, ticks and profile tap',
      (tester) async {
    final state = buildFixture();
    state.login('teacher1@test.dev', 'teacher123');
    state.chatCounterparts['cv1'] = ChatCounterpartProfile(
      conversationId: 'cv1',
      userId: 's1',
      publicId: 'HAM-1234ABCD',
      name: 'Student One',
      role: Role.student,
      country: 'USA',
      timezone: 'America/New_York',
      isOnline: true,
      localTime: '1:00 AM',
      course: 'Quran with Tajweed',
      age: 10,
    );
    state.messages.addAll([
      ChatMessage(
        id: 'sent',
        conversationId: 'cv1',
        senderId: 't1',
        text: 'sent message',
        time: DateTime.now(),
      ),
      ChatMessage(
        id: 'delivered',
        conversationId: 'cv1',
        senderId: 't1',
        text: 'delivered message',
        time: DateTime.now(),
        deliveredAt: DateTime.now(),
      ),
      ChatMessage(
        id: 'read',
        conversationId: 'cv1',
        senderId: 't1',
        text: 'read message',
        time: DateTime.now(),
        deliveredAt: DateTime.now(),
        readAt: DateTime.now(),
      ),
    ]);
    await tester.pumpWidget(
      const MaterialApp(home: ChatDetailScreen(conversationId: 'cv1')),
    );
    await tester.pump();
    expect(find.text('Student One'), findsOneWidget);
    expect(find.textContaining('Online'), findsOneWidget);
    expect(find.textContaining('HAM-1234ABCD'), findsOneWidget);
    expect(find.textContaining('Quran with Tajweed'), findsWidgets);
    expect(find.byIcon(Icons.done), findsOneWidget);
    expect(find.byIcon(Icons.done_all), findsNWidgets(2));

    await tester.tap(find.text('Student One'));
    await tester.pumpAndSettle();
    expect(find.text('Student ID'), findsOneWidget);
    expect(find.text('Studying'), findsOneWidget);
    expect(find.text('Your local time'), findsOneWidget);
    expect(find.text('Their local time'), findsOneWidget);
    expect(find.textContaining('@'), findsNothing);
  });
}
