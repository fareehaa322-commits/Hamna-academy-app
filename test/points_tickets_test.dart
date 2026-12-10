import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/models.dart';

void main() {
  test('points package row mapping matches Stripe packages', () {
    final pkg = pointsPackageFromRow({
      'id': 'pkg-1', 'slug': 'points-1200', 'name': '1200 points',
      'amount_cents': 1000, 'currency': 'USD', 'points': 1200,
      'is_active': true,
    });
    expect(pkg.amount, 10);
    expect(pkg.points, 1200);
  });

  test('support ticket row keeps HAM number and status', () {
    final t = supportTicketFromRow({
      'id': 't1', 'ticket_number': 'HAM-2026-000001',
      'department': 'Finance', 'category': 'Refund Request',
      'subject': 'Refund', 'description': 'Please refund',
      'priority': 'normal', 'status': 'waiting_for_response',
      'created_at': '2026-12-10T00:00:00Z',
    }, history: ['created']);
    expect(t.ticketNumber, 'HAM-2026-000001');
    expect(t.statusLabel, 'waiting for response');
    expect(kSupportTicketCategories, contains('Points Wallet Issue'));
  });

  test('conversation row carries status, limit and points charged', () {
    final c = conversationFromRow({
      'id': 'c1', 'teacher_id': 'teacher-1', 'student_id': 'student-1',
      'status': 'closed', 'message_limit': 6, 'points_charged': 10,
      'last_student_reply_at': '2026-12-10T00:00:00Z',
      'closed_at': '2026-12-11T00:00:00Z',
    }, (id) => id, 'Student');
    expect(c.isOpen, isFalse);
    expect(c.messageLimit, 6);
    expect(c.pointsCharged, 10);
  });
}
