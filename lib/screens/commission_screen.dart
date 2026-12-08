// HAMNA Academy — Commission screen.
import 'package:flutter/material.dart';
import '../models.dart';
import '../app_state.dart';
import '../widgets/common.dart';

class CommissionScreen extends StatefulWidget {
  const CommissionScreen({super.key});

  @override
  State<CommissionScreen> createState() => _CommissionScreenState();
}

class _CommissionScreenState extends State<CommissionScreen> {
  late final TextEditingController _academyCtrl;
  late final TextEditingController _teacherCtrl;
  late final TextEditingController _bankFeeCtrl;
  late final TextEditingController _academyFeeCtrl;
  late final TextEditingController _referralCtrl;

  @override
  void initState() {
    super.initState();
    final c = AppState.instance.commission;
    _academyCtrl =
        TextEditingController(text: c.academyProvidedAcademyPct.toString());
    _teacherCtrl =
        TextEditingController(text: c.teacherProvidedAcademyPct.toString());
    _bankFeeCtrl =
        TextEditingController(text: c.bankFeePct.toString());
    _academyFeeCtrl =
        TextEditingController(text: c.academyFeePct.toString());
    _referralCtrl = TextEditingController(
        text: c.referralRewardPct.toStringAsFixed(0));
  }

  @override
  void dispose() {
    _academyCtrl.dispose();
    _teacherCtrl.dispose();
    _bankFeeCtrl.dispose();
    _academyFeeCtrl.dispose();
    _referralCtrl.dispose();
    super.dispose();
  }

  Widget _exampleRow(
      String label, double fee, StudentSource source, double academyPct) {
    final state = AppState.instance;
    final academy = state.academyCut(fee, source);
    final teacher = state.teacherCut(fee, source);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            Text('Monthly fee: \$${fee.toStringAsFixed(2)}'),
            Text(
                'Academy (${academyPct.toStringAsFixed(0)}%): \$${academy.toStringAsFixed(2)}'),
            Text(
                'Teacher (${(100 - academyPct).toStringAsFixed(0)}%): \$${teacher.toStringAsFixed(2)}'),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: const Text('Commission')),
            body: const Center(child: Text('Please log in.')),
          );
        }
        final state = AppState.instance;
        final c = state.commission;
        const exampleFee = 40.0;

        Widget teacherSection;
        if (user.role == Role.teacher) {
          final mine = state.payments
              .where((p) =>
                  p.teacherId == user.id &&
                  p.status == PaymentStatus.succeeded)
              .toList();
          double academySum = 0;
          for (final p in mine) {
            academySum += p.academyCommission;
          }
          // Grouped by source: academy-provided students vs teacher-referred.
          final academyProvided = mine
              .where((p) =>
                  state.studentByUserId(p.studentId).source ==
                  StudentSource.academy)
              .fold(0.0, (s, p) => s + p.teacherShare);
          final teacherReferred = mine
              .where((p) =>
                  state.studentByUserId(p.studentId).source ==
                  StudentSource.teacherReferral)
              .fold(0.0, (s, p) => s + p.teacherShare);
          teacherSection = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SectionTitle(title: 'My earnings by student source'),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                childAspectRatio: 1.6,
                children: [
                  StatCard(
                      label: 'Academy-provided students (my share)',
                      value: '\$${academyProvided.toStringAsFixed(2)}',
                      icon: Icons.school),
                  StatCard(
                      label: 'Teacher-referred students (my share)',
                      value: '\$${teacherReferred.toStringAsFixed(2)}',
                      icon: Icons.person_add),
                  StatCard(
                      label: 'Total earnings',
                      value:
                          '\$${state.teacherEarnings(user.id).toStringAsFixed(2)}',
                      icon: Icons.account_balance_wallet),
                  StatCard(
                      label: 'Pending payout',
                      value:
                          '\$${state.teacherPendingPayout(user.id).toStringAsFixed(2)}',
                      icon: Icons.pending_actions),
                ],
              ),
              Text(
                'Academy commission paid on my students: \$${academySum.toStringAsFixed(2)}. '
                'Teacher-referred students keep ${100 - c.teacherProvidedAcademyPct}% with the teacher.',
                style: const TextStyle(color: Colors.grey, fontSize: 12),
              ),
            ],
          );
        } else {
          teacherSection = const SizedBox.shrink();
        }

        Widget adminSection;
        final canEditRates =
            user.role == Role.admin || user.role == Role.ceo;
        if (canEditRates) {
          final succeeded = state.payments
              .where((p) => p.status == PaymentStatus.succeeded)
              .toList();
          final academyTotal =
              succeeded.fold(0.0, (s, p) => s + p.academyCommission);
          final teacherTotal =
              succeeded.fold(0.0, (s, p) => s + p.teacherShare);
          adminSection = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SectionTitle(title: 'Edit commission rates'),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      TextField(
                        controller: _academyCtrl,
                        keyboardType:
                            const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                            labelText:
                                'Academy-provided student — academy %'),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _teacherCtrl,
                        keyboardType:
                            const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                            labelText:
                                'Teacher-provided student — academy %'),
                      ),
                      const SizedBox(height: 12),
                      GoldButton(
                        label: 'Save rates',
                        icon: Icons.save,
                        onPressed: () {
                          final a =
                              double.tryParse(_academyCtrl.text.trim());
                          final t =
                              double.tryParse(_teacherCtrl.text.trim());
                          if (a == null ||
                              t == null ||
                              a < 0 ||
                              a > 100 ||
                              t < 0 ||
                              t > 100) {
                            showSnack(context,
                                'Enter valid percentages between 0 and 100.',
                                error: true);
                            return;
                          }
                          c.academyProvidedAcademyPct = a;
                          c.teacherProvidedAcademyPct = t;
                          state.refresh();
                          showSnack(context, 'Commission rates saved.');
                        },
                      ),
                      const Text(
                        'Rates apply to new payments immediately.',
                        style: TextStyle(fontSize: 11, color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              ),
              const SectionTitle(title: 'Referral reward'),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'When a teacher refers a student with their referral code, the teacher keeps this share of the student\'s fee. It is the flip side of the teacher-provided academy cut above.',
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _referralCtrl,
                        keyboardType:
                            const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                            labelText: 'Referring teacher keeps (%)'),
                      ),
                      const SizedBox(height: 12),
                      GoldButton(
                        label: 'Save referral reward',
                        icon: Icons.save,
                        onPressed: () {
                          final r =
                              double.tryParse(_referralCtrl.text.trim());
                          if (r == null || r < 0 || r > 100) {
                            showSnack(context,
                                'Enter a valid percentage between 0 and 100.',
                                error: true);
                            return;
                          }
                          c.referralRewardPct = r;
                          _teacherCtrl.text = c.teacherProvidedAcademyPct
                              .toStringAsFixed(0);
                          state.refresh();
                          showSnack(context, 'Referral reward saved.');
                        },
                      ),
                    ],
                  ),
                ),
              ),
              const SectionTitle(
                  title: 'Payment cutting — Stripe → Payoneer'),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Every Stripe payment is cut twice before the teacher is paid: the bank takes its fee, then the academy takes its fee. Both rates are settings — change them here, never in code.',
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _bankFeeCtrl,
                        keyboardType:
                            const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                            labelText: 'Bank fee (%)'),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: _academyFeeCtrl,
                        keyboardType:
                            const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(
                            labelText: 'Academy fee (%)'),
                      ),
                      const SizedBox(height: 12),
                      GoldButton(
                        label: 'Save cutting rates',
                        icon: Icons.save,
                        onPressed: () {
                          final b =
                              double.tryParse(_bankFeeCtrl.text.trim());
                          final a =
                              double.tryParse(_academyFeeCtrl.text.trim());
                          if (b == null || a == null) {
                            showSnack(context,
                                'Enter valid percentages between 0 and 100.',
                                error: true);
                            return;
                          }
                          final ok = state.updateCuttingSettings(b, a);
                          if (!ok) {
                            showSnack(context,
                                'Invalid rates — each 0–100 and total at most 100.',
                                error: true);
                            return;
                          }
                          showSnack(context, 'Cutting rates saved.');
                        },
                      ),
                      const SizedBox(height: 10),
                      Text(
                        'Worked example — \$20 payment: bank \$${c.bankCut(20).toStringAsFixed(2)} + academy \$${c.academyFee(20).toStringAsFixed(2)} = total cut \$${c.totalCut(20).toStringAsFixed(2)} • teacher keeps \$${c.teacherNet(20).toStringAsFixed(2)}.',
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
              ),
              const SectionTitle(title: 'Academy commission totals'),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                childAspectRatio: 1.6,
                children: [
                  StatCard(
                      label: 'Academy commission (succeeded)',
                      value: '\$${academyTotal.toStringAsFixed(2)}',
                      icon: Icons.percent),
                  StatCard(
                      label: 'Teacher earnings (succeeded)',
                      value: '\$${teacherTotal.toStringAsFixed(2)}',
                      icon: Icons.payments),
                  StatCard(
                      label: 'This month — revenue',
                      value:
                          '\$${state.monthlyRevenue().toStringAsFixed(2)}',
                      icon: Icons.calendar_month),
                  StatCard(
                      label: 'This month — academy commission',
                      value:
                          '\$${state.monthlyAcademyCommission().toStringAsFixed(2)}',
                      icon: Icons.account_balance),
                ],
              ),
            ],
          );
        } else {
          adminSection = const SizedBox.shrink();
        }

        return Scaffold(
          appBar: AppBar(title: const Text('Commission')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Current rates',
                            style: TextStyle(
                                fontSize: 17, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 8),
                        Text(
                            'Academy-provided student: academy ${c.academyProvidedAcademyPct.toStringAsFixed(0)}% / teacher ${(100 - c.academyProvidedAcademyPct).toStringAsFixed(0)}%'),
                        Text(
                            'Teacher-provided student: academy ${c.teacherProvidedAcademyPct.toStringAsFixed(0)}% / teacher ${(100 - c.teacherProvidedAcademyPct).toStringAsFixed(0)}%'),
                      ],
                    ),
                  ),
                ),
                const SectionTitle(
                    title: 'Payment cutting — Stripe → Payoneer'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                            'Bank fee: ${c.bankFeePct.toStringAsFixed(0)}% • Academy fee: ${c.academyFeePct.toStringAsFixed(0)}% • Total cutting: ${c.totalCutPct.toStringAsFixed(0)}%'),
                        Text(
                          'On a \$20 payment: bank \$${c.bankCut(20).toStringAsFixed(2)}, academy \$${c.academyFee(20).toStringAsFixed(2)}, teacher keeps \$${c.teacherNet(20).toStringAsFixed(2)}.',
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        Text(
                          'Referral reward: a teacher who refers a student keeps ${c.referralRewardPct.toStringAsFixed(0)}% of that student\'s fee.',
                          style: const TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                ),
                const SectionTitle(
                    title: 'Worked example — \$40 monthly fee'),
                _exampleRow('Academy-provided student', exampleFee,
                    StudentSource.academy, c.academyProvidedAcademyPct),
                _exampleRow('Teacher-provided student', exampleFee,
                    StudentSource.teacherReferral,
                    c.teacherProvidedAcademyPct),
                teacherSection,
                adminSection,
              ],
            ),
          ),
        );
      },
    );
  }
}
