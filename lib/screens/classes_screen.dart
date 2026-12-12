// HAMNA Academy — Classes screen (tabbed list of the current user's classes).
import 'package:flutter/material.dart';
import '../localization.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'class_detail_screen.dart';
import 'student_cards_screen.dart';
import 'support_chatbot_screen.dart';
import 'voice_call_screen.dart';
import 'zoom_screen.dart';

/// Start (teacher) / Join (student) the class on the in-app video call.
/// Primary option; Zoom is the fallback in the same place (2026-12-12:
/// never remove Zoom — if the in-app call does not work, the class can
/// also be taken on Zoom).
Future<void> startClassCall(BuildContext context, ClassSession c) async {
  final state = AppState.instance;
  final me = state.currentUser;
  if (me == null) return;
  final other = state.userById(
    me.role == Role.teacher ? c.studentId : c.teacherId,
  );
  // Zoom fallback for this same class, reachable straight from a call
  // problem — not hidden in a menu. The class card/detail button stays
  // visible too.
  void offerZoom(String message) {
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(tr(message)),
        duration: const Duration(seconds: 10),
        // Zoom join exists only for an existing scheduled or
        // rescheduled class, never as a general student entry.
        action:
            (c.status == ClassStatus.scheduled ||
                c.status == ClassStatus.rescheduled)
            ? SnackBarAction(
                label: tr(
                  me.role == Role.teacher ? 'Start on Zoom' : 'Join on Zoom',
                ),
                onPressed: () => openZoomClass(context, c),
              )
            : null,
      ),
    );
  }

  if (other.backendId == null || other.backendId!.isEmpty) {
    offerZoom('Class is not synced yet. Please reopen the app and try again.');
    return;
  }
  await Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => VoiceCallScreen(
        otherName: other.name,
        isCaller: true,
        calleeBackendId: other.backendId,
        video: true,
      ),
    ),
  );
  // Back from the call screen: if the in-app call had a problem, the
  // same class can be taken on Zoom with one tap.
  if (c.status == ClassStatus.scheduled ||
      c.status == ClassStatus.rescheduled) {
    offerZoom('If the in-app call had a problem, take this class on Zoom.');
  }
}

String _statusLabel(ClassStatus s) => switch (s) {
  ClassStatus.scheduled => 'Scheduled',
  ClassStatus.completed => 'Completed',
  ClassStatus.cancelled => 'Cancelled',
  ClassStatus.rescheduled => 'Rescheduled',
  ClassStatus.notHeld => 'Not held',
};

class ClassesScreen extends StatefulWidget {
  const ClassesScreen({super.key});

  @override
  State<ClassesScreen> createState() => _ClassesScreenState();
}

class _ClassesScreenState extends State<ClassesScreen> {
  int _tab = 1; // 0 Ongoing, 1 Upcoming, 2 Completed

  List<ClassSession> _classesFor(AppUser user) {
    final state = AppState.instance;
    return user.role == Role.teacher
        ? state.classesForTeacher(user.id)
        : state.classesForStudent(user.id);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('My Classes'))),
            body: Center(child: Text(tr('Please log in to see classes.'))),
          );
        }
        final all = _classesFor(user);
        final now = DateTime.now();
        bool isToday(DateTime d) =>
            d.year == now.year && d.month == now.month && d.day == now.day;
        final ongoing = all
            .where(
              (c) =>
                  (c.status == ClassStatus.scheduled ||
                      c.status == ClassStatus.rescheduled) &&
                  isToday(c.dateTime),
            )
            .toList();
        final upcoming = all
            .where(
              (c) =>
                  (c.status == ClassStatus.scheduled ||
                      c.status == ClassStatus.rescheduled) &&
                  !isToday(c.dateTime) &&
                  c.dateTime.isAfter(now),
            )
            .toList();
        final completed = all
            .where(
              (c) =>
                  c.status == ClassStatus.completed ||
                  c.status == ClassStatus.notHeld ||
                  c.status == ClassStatus.cancelled,
            )
            .toList();
        final shown = _tab == 0
            ? ongoing
            : _tab == 1
            ? upcoming
            : completed;
        final isStudent = user.role == Role.student;
        // Earliest class that has not finished yet (today's ongoing
        // class included — the default Upcoming tab hides it), so the
        // top Zoom card always names the next class time.
        final upcomingAll =
            all
                .where(
                  (c) =>
                      (c.status == ClassStatus.scheduled ||
                          c.status == ClassStatus.rescheduled) &&
                      c.dateTime
                          .add(Duration(minutes: c.durationMin))
                          .isAfter(now),
                )
                .toList()
              ..sort((a, b) => a.dateTime.compareTo(b.dateTime));
        final nextClass = upcomingAll.isEmpty ? null : upcomingAll.first;
        final cards = isStudent
            ? AppState.instance.cardsForStudent(user.id)
            : const [];

        Widget tabPill(int index, String label) {
          final selected = _tab == index;
          return InkWell(
            borderRadius: BorderRadius.circular(24),
            onTap: () => setState(() => _tab = index),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 9),
              decoration: BoxDecoration(
                color: selected ? HamnaColors.navyMid : Colors.white,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: HamnaColors.cardBorder),
              ),
              child: Text(
                label,
                style: TextStyle(
                  fontWeight: FontWeight.w600,
                  color: selected ? Colors.white : HamnaColors.textDark,
                ),
              ),
            ),
          );
        }

        return Scaffold(
          appBar: AppBar(title: Text(tr('My Classes'))),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              // TEACHER ONLY: Zoom setup FIRST in teacher My Classes,
              // before the tabs and the class list, even when no class
              // is scheduled (build 48950031456 buried it under the
              // class list). Students get NO top Zoom setup/integration
              // card; Join on Zoom appears only on their scheduled or
              // rescheduled class (card/detail/live/snackbar).
              if (user.role == Role.teacher)
                Card(
                  key: const Key('zoom-top-card'),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.videocam_outlined,
                              color: HamnaColors.navyMid,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                tr('Zoom Integration'),
                                style: hamnaHeading(16),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          tr(
                            'Account ID, Client ID and Client Secret '
                            '— connect once and each class Zoom '
                            'meeting is created automatically '
                            'at that class time.',
                          ),
                          style: const TextStyle(color: HamnaColors.textMuted),
                        ),
                        const SizedBox(height: 10),
                        if (nextClass != null) ...[
                          Text(
                            '${tr('Next class')}: ${nextClass.course} • '
                            '${fmtDate(nextClass.dateTime)} • '
                            '${fmtTime(nextClass.dateTime)} '
                            '(${tr('Your local time')}) • '
                            '${nextClass.durationMin} min',
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 10),
                          ZoomClassButton(classSession: nextClass),
                          const SizedBox(height: 10),
                        ] else ...[
                          Text(
                            tr(
                              'No class scheduled yet. Zoom stays here '
                              'and the class time will show when a class '
                              'is scheduled.',
                            ),
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 10),
                        ],
                        GoldButton(
                          key: const Key('zoom-top-button'),
                          label: 'Connect your own Zoom',
                          icon: Icons.videocam_outlined,
                          onPressed: () =>
                              pushScreen(context, const ZoomScreen()),
                        ),
                      ],
                    ),
                  ),
                ),
              const SizedBox(height: 12),
              // Ongoing / Upcoming / Completed pills (design reference).
              Row(
                children: [
                  tabPill(0, 'Ongoing'),
                  const SizedBox(width: 8),
                  tabPill(1, 'Upcoming'),
                  const SizedBox(width: 8),
                  tabPill(2, 'Completed'),
                ],
              ),
              const SizedBox(height: 12),
              if (shown.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 28),
                  child: Center(
                    child: Text(
                      _tab == 0
                          ? 'No ongoing classes today.'
                          : _tab == 1
                          ? 'No upcoming classes.'
                          : 'No completed classes yet.',
                      style: const TextStyle(color: HamnaColors.textMuted),
                    ),
                  ),
                ),
              for (final c in shown)
                Card(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ClassDetailScreen(classId: c.id),
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: const BoxDecoration(
                                  color: HamnaColors.greenSoft,
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.menu_book_outlined,
                                  color: HamnaColors.navyMid,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(c.course, style: hamnaHeading(16)),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${user.role == Role.teacher ? 'Student' : 'Teacher'}: '
                                      '${AppState.instance.userById(user.role == Role.teacher ? c.studentId : c.teacherId).name}',
                                      style: const TextStyle(
                                        color: HamnaColors.textMuted,
                                      ),
                                    ),
                                    Text(
                                      tr(
                                        '${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)} (your local time) • ${c.durationMin} min',
                                      ),
                                      style: const TextStyle(
                                        color: HamnaColors.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              chip(_statusLabel(c.status)),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              Expanded(
                                child: ElevatedButton.icon(
                                  onPressed: () => startClassCall(context, c),
                                  icon: const Icon(
                                    Icons.video_call_outlined,
                                    size: 19,
                                  ),
                                  label: Text(
                                    tr(
                                      user.role == Role.teacher
                                          ? 'Start Class'
                                          : 'Join',
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              OutlinedButton(
                                onPressed: () => Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) =>
                                        ClassDetailScreen(classId: c.id),
                                  ),
                                ),
                                child: Text(tr('Details')),
                              ),
                            ],
                          ),
                          if (c.status == ClassStatus.scheduled ||
                              c.status == ClassStatus.rescheduled) ...[
                            const SizedBox(height: 10),
                            SizedBox(
                              width: double.infinity,
                              child: ZoomClassButton(classSession: c),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              tr(
                                'In-app call first — use Zoom if the '
                                'in-app call does not work.',
                              ),
                              style: const TextStyle(
                                color: HamnaColors.textMuted,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              if (isStudent) ...[
                SectionTitle(
                  title: 'My Cards',
                  onSeeAll: () =>
                      pushScreen(context, const StudentCardsScreen()),
                ),
                if (cards.isEmpty)
                  Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.credit_card_outlined,
                        color: HamnaColors.navyMid,
                      ),
                      title: Text(tr('No card saved yet')),
                      subtitle: Text(tr('Add your card to pay your fee.')),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () =>
                          pushScreen(context, const StudentCardsScreen()),
                    ),
                  )
                else
                  SizedBox(
                    height: 168,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: cards.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 12),
                      itemBuilder: (context, i) {
                        final card = cards[i];
                        return Container(
                          width: 240,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            gradient: i.isEven
                                ? HamnaColors.heroGradient
                                : HamnaColors.goldGradient,
                            borderRadius: BorderRadius.circular(18),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                tr('HAMNA'),
                                style: hamnaHeading(
                                  18,
                                  color: i.isEven
                                      ? HamnaColors.goldLight
                                      : HamnaColors.greenDeep,
                                ),
                              ),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    tr('${card.brand} ${card.maskedNumber}'),
                                    style: TextStyle(
                                      color: i.isEven
                                          ? Colors.white
                                          : HamnaColors.greenDeep,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 16,
                                    ),
                                  ),
                                  Text(
                                    tr('Expires ${card.expiryLabel}'),
                                    style: TextStyle(
                                      color: i.isEven
                                          ? Colors.white70
                                          : HamnaColors.greenDeep,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
              ],
              const SizedBox(height: 18),
              // Support & Help card (design reference).
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.headset_mic_outlined,
                            color: HamnaColors.navyMid,
                          ),
                          SizedBox(width: 10),
                          Text(
                            tr('Support & Help'),
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        tr('Need any help?\nOur team is here for you.'),
                        style: TextStyle(color: HamnaColors.textMuted),
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: () =>
                            pushScreen(context, const SupportChatbotScreen()),
                        icon: const Icon(Icons.chat_bubble_outline),
                        label: Text(tr('Chat with Support')),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
