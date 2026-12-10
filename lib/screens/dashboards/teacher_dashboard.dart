// Teacher dashboard: earnings, students, today's classes, pending trials,
// referral code, Zoom and withdrawal request.
// ZoomScreen is built by the other agent.
import 'package:flutter/material.dart';
import '../../localization.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../teacher_documents_screen.dart';
import '../zoom_screen.dart';

class TeacherDashboard extends StatelessWidget {
  const TeacherDashboard({super.key});

  String _money(double v) => '\$${v.toStringAsFixed(2)}';

  bool _isToday(DateTime d) {
    final now = DateTime.now();
    return d.year == now.year && d.month == now.month && d.day == now.day;
  }

  Future<void> _withdrawDialog(
    BuildContext context,
    String teacherId,
    double pendingPayout,
  ) async {
    final amountCtrl = TextEditingController();
    final amount = await showDialog<double>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Request withdrawal')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(tr('Available balance: ${_money(pendingPayout)}')),
            const SizedBox(height: 12),
            TextField(
              controller: amountCtrl,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              decoration: InputDecoration(labelText: tr('Amount (\$)')),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(tr('Cancel')),
          ),
          ElevatedButton(
            onPressed: () {
              final v = double.tryParse(amountCtrl.text.trim());
              Navigator.pop(ctx, v);
            },
            child: Text(tr('Submit')),
          ),
        ],
      ),
    );
    amountCtrl.dispose();
    if (amount == null) return;
    if (amount <= 0 || amount > pendingPayout) {
      if (context.mounted) {
        showSnack(
          context,
          'Enter an amount between \$0 and ${_money(pendingPayout)}.',
          error: true,
        );
      }
      return;
    }
    AppState.instance.requestWithdrawal(teacherId, amount);
    if (context.mounted) {
      showSnack(
        context,
        'Withdrawal request for ${_money(amount)} submitted. Payout is processed to your verified bank account.',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return Center(child: Text(tr('Please sign in.')));
        }
        final profile = state.teacherByUserId(me.id);
        final earnings = state.teacherEarnings(me.id);
        final pendingPayout = state.teacherPendingPayout(me.id);
        final now = DateTime.now();
        final thisMonth = state.payments
            .where(
              (p) =>
                  p.teacherId == me.id &&
                  p.status == PaymentStatus.succeeded &&
                  p.date.year == now.year &&
                  p.date.month == now.month,
            )
            .fold(0.0, (s, p) => s + p.teacherShare);
        final myStudents = state.students
            .where((s) => s.teacherId == me.id)
            .toList();
        final todaysClasses = state
            .classesForTeacher(me.id)
            .where(
              (c) => _isToday(c.dateTime) && c.status == ClassStatus.scheduled,
            )
            .toList();
        final pendingTrials = state.trials
            .where(
              (t) => t.teacherId == me.id && t.status == BookingStatus.pending,
            )
            .toList();

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: HamnaColors.heroGradient,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(tr('Assalamu Alaikum,'),
                            style: TextStyle(color: HamnaColors.goldLight),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            me.name,
                            style: hamnaHeading(24, color: Colors.white),
                          ),
                          const SizedBox(height: 4),
                          Text(tr(profile.status == TeacherStatus.approved
                                ? 'Your teaching dashboard'
                                : 'Your profile is ${profile.status.name} — approval pending'),
                            style: const TextStyle(color: Colors.white70),
                          ),
                        ],
                      ),
                    ),
                    AvatarCircle(
                      name: me.name,
                      color: me.avatarColor,
                      radius: 34,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              const DocumentsBanner(),
              const SizedBox(height: 16),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
                childAspectRatio: 1.6,
                children: [
                  StatCard(
                    label: tr('Total earnings'),
                    value: _money(earnings),
                    icon: Icons.attach_money,
                    color: HamnaColors.green,
                  ),
                  StatCard(
                    label: tr('Pending payout'),
                    value: _money(pendingPayout),
                    icon: Icons.account_balance_wallet,
                    color: HamnaColors.amber,
                  ),
                  StatCard(
                    label: tr('This month'),
                    value: _money(thisMonth),
                    icon: Icons.calendar_month,
                  ),
                  StatCard(
                    label: tr('My students'),
                    value: '${myStudents.length}',
                    icon: Icons.people,
                  ),
                ],
              ),
              const SectionTitle(title: "Today's classes"),
              if (todaysClasses.isEmpty)
                Text(tr('No classes scheduled for today.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final c in todaysClasses)
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                      name: state.userById(c.studentId).name,
                      color: state.userById(c.studentId).avatarColor,
                    ),
                    title: Text(
                      state.userById(c.studentId).name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(tr('${c.course} • ${fmtTime(c.dateTime)}')),
                    trailing: chip(c.status.name),
                  ),
                ),
              const SectionTitle(title: 'New students'),
              if (pendingTrials.isEmpty)
                Text(tr('No new student requests.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final t in pendingTrials)
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                      name: state.userById(t.studentId).name,
                      color: state.userById(t.studentId).avatarColor,
                    ),
                    title: Text(
                      state.userById(t.studentId).name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(tr('${t.course} • ${fmtDate(t.dateTime)} ${fmtTime(t.dateTime)}'),
                    ),
                    trailing: ElevatedButton(
                      onPressed: () {
                        state.confirmTrial(t.id);
                        showSnack(context, 'Trial confirmed.');
                      },
                      child: Text(tr('Confirm')),
                    ),
                  ),
                ),
              const SectionTitle(title: 'New students you can request'),
              Text(
                tr('Student requests this month: ${state.studentRequestsUsedThisMonth}/${state.studentRequestMonthlyLimit} (${state.studentRequestPlanName} plan) • Request Wallet: ${state.requestWalletBalance} points'),
                style: TextStyle(color: HamnaColors.textMuted),
              ),
              const SizedBox(height: 8),
              if (state.newStudents.isEmpty)
                Text(tr('No new students available right now.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final ns in state.newStudents)
                Card(
                  child: ListTile(
                    leading: AvatarCircle(name: ns.name, color: 0xFF0B6B3A),
                    title: Text(ns.name,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(tr([
                      if (ns.courseName.isNotEmpty) ns.courseName,
                      if (ns.country.isNotEmpty) ns.country,
                      if (ns.preferredLanguage.isNotEmpty)
                        ns.preferredLanguage,
                      if (ns.ageYears != null) 'Age ${ns.ageYears}',
                    ].join(' • '))),
                    trailing: ElevatedButton(
                      onPressed: ns.alreadyRequested ||
                              state.studentRequestsRemainingToday <= 0
                          ? null
                          : () async {
                              final err =
                                  await state.sendStudentRequest(ns);
                              if (!context.mounted) return;
                              showSnack(
                                  context,
                                  err ??
                                      'Request sent to ${ns.name}.',
                                  error: err != null);
                            },
                      child: Text(tr(ns.alreadyRequested
                          ? 'Requested'
                          : 'Send request')),
                    ),
                  ),
                ),
              const SectionTitle(title: 'My students & fees'),
              if (myStudents.isEmpty)
                Text(tr('No students assigned yet.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final s in myStudents)
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                      name: state.userById(s.userId).name,
                      color: state.userById(s.userId).avatarColor,
                    ),
                    title: Text(
                      state.userById(s.userId).name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      '${s.course} • ${s.level} • Fee: \$${state.effectiveFeeFor(s.userId, me.id).toStringAsFixed(2)}/month${s.teacherSetFee != null ? ' (set by you)' : ' (standard)'}',
                    ),
                    trailing: TextButton(
                      onPressed: () async {
                        final feeCtrl = TextEditingController(
                          text: state
                              .effectiveFeeFor(s.userId, me.id)
                              .toStringAsFixed(0),
                        );
                        final ok = await showDialog<bool>(
                          context: context,
                          builder: (ctx) => AlertDialog(
                            title: Text(tr('Set fee — ${state.userById(s.userId).name}'),
                            ),
                            content: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(tr('You decide this student\'s fee. It goes live immediately and you can change it any time.'),
                                ),
                                const SizedBox(height: 12),
                                TextField(
                                  controller: feeCtrl,
                                  keyboardType:
                                      const TextInputType.numberWithOptions(
                                        decimal: true,
                                      ),
                                  decoration: InputDecoration(
                                    labelText: tr('Monthly fee (USD \$)'),
                                    prefixText: tr('\$ '),
                                  ),
                                ),
                              ],
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(ctx, false),
                                child: Text(tr('Cancel')),
                              ),
                              ElevatedButton(
                                onPressed: () => Navigator.pop(ctx, true),
                                child: Text(tr('Set fee — live now')),
                              ),
                            ],
                          ),
                        );
                        if (ok != true) return;
                        final fee = double.tryParse(feeCtrl.text.trim());
                        if (fee == null) {
                          if (context.mounted) {
                            showSnack(
                              context,
                              'Enter a valid fee amount.',
                              error: true,
                            );
                          }
                          return;
                        }
                        final saved = state.setStudentFee(me.id, s.userId, fee);
                        if (context.mounted) {
                          showSnack(
                            context,
                            saved
                                ? 'Fee set: \$${fee.toStringAsFixed(2)}/month — live now.'
                                : 'Could not set the fee. Check the amount (0–10000).',
                            error: !saved,
                          );
                        }
                      },
                      child: Text(tr('Edit fee')),
                    ),
                  ),
                ),
              const SectionTitle(title: 'My referral code'),
              Card(
                child: ListTile(
                  leading: const Icon(
                    Icons.card_giftcard,
                    color: HamnaColors.gold,
                  ),
                  title: SelectableText(
                    profile.referralCode,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      color: HamnaColors.navy,
                    ),
                  ),
                  subtitle: Text(tr('Referred students: ${state.referredStudents(me.id).length} • Referral reward earned: ${_money(state.referralRewardEarned(me.id))} (${state.commission.referralRewardPct.toStringAsFixed(0)}% share on referred students). Share your code — students you refer earn you a higher share. Long-press to copy.'),
                  ),
                ),
              ),
              if (state.referredStudents(me.id).isNotEmpty) ...[
                const SectionTitle(title: 'Students you referred'),
                for (final s in state.referredStudents(me.id))
                  Card(
                    child: ListTile(
                      leading: AvatarCircle(
                        name: state.userById(s.userId).name,
                        color: state.userById(s.userId).avatarColor,
                      ),
                      title: Text(
                        state.userById(s.userId).name,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(tr('${s.course} • Your share: ${state.commission.referralRewardPct.toStringAsFixed(0)}%'),
                      ),
                    ),
                  ),
              ],
              const SizedBox(height: 16),
              GoldButton(
                label: profile.zoomConnected
                    ? 'Open Zoom Classroom'
                    : 'Connect Zoom',
                icon: Icons.video_call,
                onPressed: () {
                  Navigator.of(
                    context,
                  ).push(MaterialPageRoute(builder: (_) => const ZoomScreen()));
                },
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: pendingPayout > 0
                      ? () => _withdrawDialog(context, me.id, pendingPayout)
                      : null,
                  icon: const Icon(Icons.payments_outlined),
                  label: Text(tr('Request Withdrawal')),
                ),
              ),

              const SizedBox(height: 16),
            ],
          ),
        );
      },
    );
  }
}
