// Teacher-set student fee (2026-12-12): the teacher records the
// confirmed dollars + course + classes/week through the backend; the
// student has no fee option and no student page shows an amount.
// Stripe's own sheet is where the amount appears.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/data/serialization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/policies.dart';
import 'package:hamna_quran_academy/screens/checkout_screen.dart';
import 'package:hamna_quran_academy/screens/fee_payment_screen.dart';
import 'package:hamna_quran_academy/screens/payments_screen.dart';
import 'package:hamna_quran_academy/support_chatbot.dart';
import 'package:hamna_quran_academy/support_guide.dart';
import 'package:hamna_quran_academy/theme.dart';
import 'package:hamna_quran_academy/widgets/home_banners.dart';
import 'package:hamna_quran_academy/widgets/teacher_fee_dialog.dart';

import 'fixture.dart';

const _assignmentId = '11111111-1111-1111-1111-111111111111';

void main() {
  late AppState state;
  setUp(() => state = buildFixture());

  void teacherSetFee([double fee = 35]) => state.recordTeacherSetFee(
    teacherId: 't1',
    studentId: 's1',
    course: 'Mathematics',
    feeUsd: fee,
    classesPerWeek: 3,
    assignmentBackendId: _assignmentId,
  );

  Future<void> pump(WidgetTester tester, Widget home) async {
    await tester.pumpWidget(MaterialApp(theme: hamnaTheme(), home: home));
    await tester.pump();
  }

  group('Teacher-set fee state', () {
    test('a local number alone is never payable', () {
      final s = state.studentByUserId('s1');
      s.teacherSetFee = 35;
      expect(s.hasTeacherSetFee, isFalse);
      teacherSetFee();
      expect(s.hasTeacherSetFee, isTrue);
      expect(s.course, 'Mathematics');
      expect(s.feeClassesPerWeek, 3);
      expect(s.assignmentBackendId, _assignmentId);
    });

    test('assignment id and classes survive the local snapshot', () {
      teacherSetFee();
      final back = studentFromJson(
        studentToJson(state.studentByUserId('s1')).cast<String, dynamic>(),
      );
      expect(back.assignmentBackendId, _assignmentId);
      expect(back.feeClassesPerWeek, 3);
      expect(back.hasTeacherSetFee, isTrue);
    });

    test('backend call refuses offline and changes nothing locally', () async {
      state.currentUser = state.userById('t1');
      await expectLater(
        state.setStudentFeeBackend(
          teacherId: 't1',
          studentId: 's1',
          course: 'Mathematics',
          feeUsd: 35,
          classesPerWeek: 3,
        ),
        throwsStateError,
      );
      expect(state.studentByUserId('s1').teacherSetFee, isNull);
      expect(state.studentByUserId('s1').assignmentBackendId, isNull);
    });

    test('student cannot set a fee, invalid fee refused', () async {
      state.currentUser = state.userById('s1');
      await expectLater(
        state.setStudentFeeBackend(
          teacherId: 't1',
          studentId: 's1',
          course: 'Mathematics',
          feeUsd: 35,
          classesPerWeek: 3,
        ),
        throwsStateError,
      );
      state.currentUser = state.userById('t1');
      await expectLater(
        state.setStudentFeeBackend(
          teacherId: 't1',
          studentId: 's1',
          course: 'Mathematics',
          feeUsd: 0,
          classesPerWeek: 3,
        ),
        throwsStateError,
      );
    });

    test('default course is wanted first, existing fee course kept', () {
      final s = state.studentByUserId('s1');
      expect(
        teacherFeeDefaultCourse(s, ['Mathematics', 'Science']),
        'Mathematics',
      );
      teacherSetFee();
      expect(teacherFeeDefaultCourse(s, ['Science']), 'Mathematics');
      expect(
        teacherFeeCourseOptions(['Admin Subject']),
        contains('Admin Subject'),
      );
    });

    test('student notifications carry no amount', () {
      teacherSetFee();
      final record = state.recordStudentFeePayment(
        studentId: 's1',
        teacherId: 't1',
      );
      state.refundPayment(record.id);
      for (final n in state.notificationsFor('s1')) {
        expect(n.body, isNot(contains('\$')), reason: n.body);
        // Receipt numbers are random and may contain the digits 35;
        // the fee amount must not appear anywhere else.
        final withoutReceipt = n.body.replaceAll(RegExp(r'RCPT-\d+'), '');
        expect(withoutReceipt, isNot(contains('35')), reason: n.body);
      }
    });
  });

  group('Student pages show no fee', () {
    testWidgets('no teacher-set fee: trial/message, nothing to pay', (
      tester,
    ) async {
      state.currentUser = state.userById('s1');
      await pump(tester, const FeePaymentScreen(teacherId: 't1'));
      expect(find.textContaining('agreed with your teacher'), findsWidgets);
      expect(find.text('Book Free Trial'), findsOneWidget);
      expect(find.text('Message teacher'), findsOneWidget);
      expect(find.text('Pay fee'), findsNothing);
      expect(find.textContaining('\$'), findsNothing);
      expect(find.byType(RadioListTile<String>), findsNothing);
    });

    testWidgets('fee set: teacher, course, classes, one Pay, no amount', (
      tester,
    ) async {
      teacherSetFee();
      state.currentUser = state.userById('s1');
      await pump(tester, const FeePaymentScreen());
      expect(find.textContaining('Teacher One'), findsOneWidget);
      expect(find.textContaining('Mathematics'), findsOneWidget);
      expect(find.textContaining('3 classes/week'), findsOneWidget);
      expect(find.text('Pay fee'), findsOneWidget);
      expect(find.textContaining('\$'), findsNothing);
      expect(find.textContaining('35'), findsNothing);
    });

    testWidgets('a fee is not re-aimed at another teacher', (tester) async {
      teacherSetFee();
      state.currentUser = state.userById('s1');
      await pump(tester, const FeePaymentScreen(teacherId: 't2'));
      expect(find.text('Pay fee'), findsNothing);
      expect(find.textContaining('\$'), findsNothing);
    });

    testWidgets('payments page: no plans, history without amounts', (
      tester,
    ) async {
      teacherSetFee();
      state.recordStudentFeePayment(studentId: 's1', teacherId: 't1');
      state.currentUser = state.userById('s1');
      await pump(tester, const PaymentsScreen());
      expect(find.text('Pay fee'), findsOneWidget);
      expect(find.textContaining('Basic'), findsNothing);
      expect(find.textContaining('Premium'), findsNothing);
      expect(find.textContaining('\$'), findsNothing);
    });

    testWidgets('hidden-amount checkout still names the Stripe sheet', (
      tester,
    ) async {
      await pump(
        tester,
        CheckoutScreen<bool>(
          itemName: 'Mathematics',
          itemSubtitle: '3 classes/week • Teacher: Teacher One',
          hideAmount: true,
          onPay: (_) async => true,
        ),
      );
      expect(find.text('Pay fee'), findsOneWidget);
      expect(find.textContaining('Stripe shows the'), findsOneWidget);
      expect(find.text('Total'), findsNothing);
      expect(find.textContaining('\$'), findsNothing);
    });
  });

  group('Teacher dialog', () {
    testWidgets('wanted courses shown, bad fee refused in place', (
      tester,
    ) async {
      state.currentUser = state.userById('t1');
      await pump(
        tester,
        Scaffold(
          body: Builder(
            builder: (context) => ElevatedButton(
              onPressed: () => showTeacherFeeDialog(
                context,
                teacher: state.userById('t1'),
                student: state.userById('s1'),
                wantedCourses: const ['Mathematics', 'Science'],
              ),
              child: const Text('open'),
            ),
          ),
        ),
      );
      await tester.tap(find.text('open'));
      await tester.pumpAndSettle();
      expect(find.text('Set student fee'), findsOneWidget);
      expect(find.textContaining('Mathematics, Science'), findsOneWidget);
      expect(find.text('Classes per week'), findsOneWidget);
      await tester.tap(find.text('Set fee — live now'));
      await tester.pumpAndSettle();
      // Still open with an honest error; nothing was set.
      expect(find.textContaining('Enter the confirmed'), findsOneWidget);
      expect(state.studentByUserId('s1').teacherSetFee, isNull);
    });
  });

  group('Copy and support', () {
    test('no fixed student price in policies, chatbot or banners', () {
      final all = kPolicyDocuments.map((d) => d.text).join('\n');
      for (final price in ['\$30', '\$40', '\$50']) {
        expect(all, isNot(contains(price)));
      }
      expect(chatbotAnswer('What are the fees?').text, isNot(contains('\$')));
      for (final lang in ['English', 'Arabic', 'Chinese', 'Malay']) {
        final text = bannersFor(
          Role.student,
          lang,
        ).map((b) => '${b.title} ${b.body}').join(' ');
        expect(text.toLowerCase(), isNot(contains('choose a plan')));
        expect(text, isNot(contains('\$')));
      }
    });

    test('students are not offered teacher-only support topics', () {
      expect(
        supportTopicsFor(teacher: false),
        isNot(contains(SupportTopic.documents)),
      );
      expect(
        supportTopicsFor(teacher: false),
        isNot(contains(SupportTopic.subscriptionPoints)),
      );
      expect(supportTopicsFor(teacher: true), SupportTopic.values);
      expect(
        matchSupportTopic('my documents were rejected', teacher: false),
        isNot(SupportTopic.documents),
      );
      expect(
        chatbotQuickQuestionsFor(Role.student).join(' '),
        isNot(contains('Teacher documents')),
      );
    });
  });
}
