// Subscriptions screen (SPEC v2).
// App plans: Basic $10 / Standard $20 / Unlimited $30 per month — these are
// the NEW app plans, different from the website plans ($30/$40/$49).
// Management view for Super Admin / HR / CEO: whose subscription is active
// and whose is not. Teachers with an active subscription get more students.
// Students & parents can also buy a plan here to unlock unlimited messaging.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class SubscriptionsScreen extends StatelessWidget {
  const SubscriptionsScreen({super.key});

  bool _isStaff(AppUser? user) =>
      user != null &&
      (user.role == Role.admin ||
          user.role == Role.hr ||
          user.role == Role.ceo);

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        final isStaff = _isStaff(me);

        return Scaffold(
          appBar: AppBar(title: const Text('Subscriptions')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'App plans',
                  style: TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w800,
                      color: HamnaColors.navy),
                ),
                const SizedBox(height: 4),
                const Text(
                  'App plans are separate from the website plans (Basic \$30 / Standard \$40 / Premium \$49).',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 12),
                for (final plan in kAppPlans)
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(plan.name,
                                    style: const TextStyle(
                                        fontSize: 18,
                                        fontWeight: FontWeight.w800,
                                        color: HamnaColors.navy)),
                              ),
                              Text(
                                '\$${plan.monthlyFee.toStringAsFixed(0)}/month',
                                style: const TextStyle(
                                    fontSize: 17,
                                    fontWeight: FontWeight.w800,
                                    color: HamnaColors.green),
                              ),
                            ],
                          ),
                          Text(plan.tagline,
                              style: const TextStyle(
                                  color: HamnaColors.textMuted)),
                          const SizedBox(height: 8),
                          for (final f in plan.features)
                            Padding(
                              padding:
                                  const EdgeInsets.symmetric(vertical: 2),
                              child: Row(
                                children: [
                                  const Icon(Icons.check,
                                      size: 16, color: HamnaColors.green),
                                  const SizedBox(width: 6),
                                  Expanded(child: Text(f)),
                                ],
                              ),
                            ),
                          if (me != null &&
                              (me.role == Role.student ||
                                  me.role == Role.parent)) ...[
                            const SizedBox(height: 12),
                            GoldButton(
                              label: state.hasMessagingAccess(me.id)
                                  ? 'Messaging unlocked'
                                  : 'Subscribe — unlock unlimited messaging',
                              icon: Icons.subscriptions,
                              onPressed: state.hasMessagingAccess(me.id)
                                  ? null
                                  : () {
                                      state.buyMessagingPlan(
                                          me.id, plan.name);
                                      showSnack(context,
                                          '${plan.name} plan active — unlimited messaging unlocked (demo).');
                                    },
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                if (me != null &&
                    (me.role == Role.student || me.role == Role.parent)) ...[
                  const SizedBox(height: 8),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Your free messaging',
                              style: TextStyle(fontWeight: FontWeight.w800)),
                          const SizedBox(height: 6),
                          Text(state.hasMessagingAccess(me.id)
                              ? 'Unlimited messaging is active on your account.'
                              : 'Free messages left: ${state.messagesRemaining(me.id)} of ${state.settings.freeMessageQuota}. After that, messaging locks until you subscribe.'),
                        ],
                      ),
                    ),
                  ),
                ],
                if (isStaff) ...[
                  const SectionTitle(
                      title: 'Teacher subscriptions — who is active'),
                  const Text(
                    'Teachers with an active subscription get more students; without one, they do not.',
                    style: TextStyle(fontSize: 12, color: Colors.grey),
                  ),
                  const SizedBox(height: 8),
                  for (final t in state.teachers)
                    _TeacherSubRow(teacher: t),
                  const SectionTitle(title: 'Student subscriptions'),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                              'Active: ${state.subscriptions.where((s) => s.active).length} • Inactive: ${state.subscriptions.where((s) => !s.active).length}'),
                          const SizedBox(height: 8),
                          for (final s in state.subscriptions)
                            Padding(
                              padding:
                                  const EdgeInsets.symmetric(vertical: 4),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                        '${state.userById(s.studentId).name} — ${s.course} (${s.plan}, \$${s.monthlyFee.toStringAsFixed(0)}/mo)'),
                                  ),
                                  chip(s.active ? 'Active' : 'Inactive'),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}

class _TeacherSubRow extends StatelessWidget {
  final TeacherProfile teacher;
  const _TeacherSubRow({required this.teacher});

  @override
  Widget build(BuildContext context) {
    final state = AppState.instance;
    final sub = state.teacherAppSubscription(teacher.userId);
    final user = state.userById(teacher.userId);
    final priority = state.assignmentPriorityLabel(teacher.userId);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                AvatarCircle(name: user.name, color: user.avatarColor),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user.name,
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      Text(sub == null
                          ? 'No app subscription'
                          : '${sub.planName} — \$${sub.monthlyFee.toStringAsFixed(0)}/month'),
                    ],
                  ),
                ),
                chip(sub?.active == true ? 'Active' : 'Inactive'),
              ],
            ),
            const SizedBox(height: 6),
            Text(priority,
                style: const TextStyle(fontSize: 12, color: Colors.grey)),
            if (sub != null) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  const Text('Subscription active'),
                  Switch(
                    value: sub.active,
                    onChanged: (v) {
                      state.setTeacherSubscriptionActive(
                          teacher.userId, v);
                      showSnack(context,
                          '${user.name} subscription ${v ? 'activated' : 'deactivated'}. Assignment priority updated.');
                    },
                  ),
                  Text(sub.active ? 'On' : 'Off'),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
