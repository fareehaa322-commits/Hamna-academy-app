// Student fee payment (2026-12-12). The student has NO fee option:
// no plans, no radios, no amount anywhere on this page. The teacher
// sets the confirmed fee, course and classes/week after the free
// trial; here the student sees only teacher + course + classes/week
// and one Pay button, and Stripe charges the server-side amount for
// the assignment id. Stripe's own sheet shows the amount before the
// student confirms (and cancelling there takes no money). With no
// teacher-set fee there is nothing to pay -- trial/message instead,
// never a fallback teacher or price.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../config.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'booking_screen.dart';
import 'chat_detail_screen.dart';
import 'checkout_screen.dart';
import 'save_card_screen.dart';

class FeePaymentScreen extends StatefulWidget {
  final String? teacherId;
  const FeePaymentScreen({super.key, this.teacherId});
  @override
  State<FeePaymentScreen> createState() => _FeePaymentScreenState();
}

class _FeePaymentScreenState extends State<FeePaymentScreen> {
  PaymentRecord? _receipt;

  Future<void> _messageTeacher(AppUser teacher) async {
    try {
      final conv = await AppState.instance.openConversationBackend(
        teacher.id,
        teacher.name,
      );
      if (mounted) {
        pushScreen(context, ChatDetailScreen(conversationId: conv.id));
      }
    } catch (e) {
      if (mounted) showSnack(context, '$e', error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.student) {
          return Scaffold(
            body: Center(child: Text(tr('Student account required.'))),
          );
        }
        final profile = state.studentByUserId(me.id);
        // A fee is payable only for the teacher who set it. Opening
        // this page from another teacher's profile never re-aims it.
        final payable =
            profile.hasTeacherSetFee &&
            profile.teacherId != null &&
            (widget.teacherId == null || widget.teacherId == profile.teacherId);
        final teacherId = payable
            ? profile.teacherId
            : (widget.teacherId ?? profile.teacherId);
        final teacher = teacherId == null
            ? null
            : state.users.where((u) => u.id == teacherId).firstOrNull;
        final canPay = payable && teacher != null;
        return Scaffold(
          appBar: AppBar(title: Text(tr('Pay Fee'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (teacher != null)
                  Card(
                    child: ListTile(
                      leading: AvatarCircle(
                        name: teacher.name,
                        color: teacher.avatarColor,
                      ),
                      title: Text(
                        tr('Teacher: ${teacher.name}'),
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      subtitle: Text(
                        canPay
                            ? tr(
                                '${profile.course}'
                                '${profile.feeClassesPerWeek == null ? '' : ' • ${profile.feeClassesPerWeek} classes/week'}',
                              )
                            : tr(kFeeAgreedWithTeacher),
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                if (!canPay) ...[
                  Text(
                    tr(kFeeAgreedWithTeacher),
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    tr(
                      teacher == null
                          ? 'Browse teachers and book a free trial first. '
                                'After the trial your teacher sets your fee, '
                                'and you pay it here.'
                          : 'Book your free trial or message your teacher. '
                                'After the trial your teacher sets your fee, '
                                'and you pay it here.',
                    ),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                  if (teacher != null) ...[
                    const SizedBox(height: 16),
                    GoldButton(
                      label: tr('Book Free Trial'),
                      icon: Icons.calendar_today,
                      onPressed: () => pushScreen(
                        context,
                        BookingScreen(teacherUserId: teacher.id),
                      ),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      icon: const Icon(Icons.chat_bubble_outline),
                      label: Text(tr('Message teacher')),
                      onPressed: () => _messageTeacher(teacher),
                    ),
                  ],
                ] else ...[
                  Text(
                    tr(
                      'Your teacher has set your fee. Stripe shows the '
                      'amount in its secure payment sheet before you '
                      'confirm — you can cancel there and no money is '
                      'taken.',
                    ),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    icon: const Icon(Icons.add_card),
                    label: Text(tr('Add Card / Save Card')),
                    onPressed: () =>
                        pushScreen(context, const SaveCardScreen()),
                  ),
                  const SizedBox(height: 16),
                  GoldButton(
                    label: tr('Pay fee'),
                    icon: Icons.lock_outline,
                    onPressed: () async {
                      if (ServiceGateways.stripePayments !=
                          ServiceStatus.connected) {
                        showSnack(
                          context,
                          'Setup required: payments are not connected yet. '
                          'Your teacher-set fee is saved; pay once Stripe '
                          'is configured.',
                          error: true,
                        );
                        return;
                      }
                      final record = await Navigator.push<PaymentRecord>(
                        context,
                        MaterialPageRoute(
                          builder: (_) => CheckoutScreen<PaymentRecord>(
                            itemName: profile.course,
                            itemSubtitle:
                                '${profile.feeClassesPerWeek == null ? '' : '${profile.feeClassesPerWeek} classes/week • '}'
                                'Teacher: ${teacher.name}',
                            hideAmount: true,
                            savedCards: state.cardsForStudent(me.id),
                            onPay: (pmId) => state.payStudentFeeWithStripe(
                              studentId: me.id,
                              paymentMethodId: pmId ?? '',
                            ),
                          ),
                        ),
                      );
                      if (!context.mounted || record == null) return;
                      setState(() => _receipt = record);
                      showSnack(context, 'Payment confirmed.');
                    },
                  ),
                  if (_receipt != null) ...[
                    const SectionTitle(title: 'Confirmation & receipt'),
                    Card(
                      color: HamnaColors.greenSoft,
                      child: ListTile(
                        leading: const Icon(
                          Icons.check_circle,
                          color: HamnaColors.green,
                          size: 32,
                        ),
                        title: Text(
                          tr('Payment confirmed'),
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                        subtitle: Text(
                          'Course: ${_receipt!.course}\n'
                          'Receipt: ${_receipt!.receiptNumber}\n'
                          'Date: ${fmtDate(_receipt!.date)} ${fmtTime(_receipt!.date)}\n'
                          'Method: ${_receipt!.method}\n'
                          'This payment is now in your Payment History.',
                        ),
                      ),
                    ),
                  ],
                ],
                const SizedBox(height: 12),
                const Text(
                  'Only brand/last4/expiry/'
                  'cardholder are ever stored — never the full card number.',
                  style: TextStyle(color: HamnaColors.textMuted, fontSize: 12),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
