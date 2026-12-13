// Home shell: Teacher/Student navigation (FINAL spec — mobile app only).
import 'dart:async';

import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../call_alerts_service.dart';
import '../config.dart';
import '../permissions_service.dart';
import '../logo_asset.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/teacher_activation_banner.dart';
import 'announcements_screen.dart';
import 'attendance_screen.dart';
import 'bank_account_screen.dart';
import 'contact_us_screen.dart';
import 'earnings_screen.dart';
import 'face_verification_screen.dart';
import 'login_screen.dart';
import 'payments_screen.dart';
import 'policies_screen.dart';
import 'settings_screen.dart';
import 'student_cards_screen.dart';
import 'teacher_documents_screen.dart';
import 'teacher_subscription_screen.dart';
import 'chat_list_screen.dart';
import 'classes_screen.dart';
import 'dashboards/student_dashboard.dart';
import 'dashboards/teacher_dashboard.dart';
import 'notifications_screen.dart';
import 'profile_screen.dart';
import 'support_chatbot_screen.dart';
import 'teachers_screen.dart';
import 'voice_call_screen.dart';
import 'zoom_screen.dart';

class HomeShell extends StatefulWidget {
  final int initialIndex;
  const HomeShell({super.key, this.initialIndex = 0});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> with WidgetsBindingObserver {
  late int _index;
  Timer? _callPoll;
  String? _shownCallId;
  Timer? _alertDebounce;
  bool _exactAlarmWarned = false;
  bool _dailyFacePrompted = false;
  int _pollCount = 0;

  /// Hand synced class/trial times to Android alarms: notification
  /// 10 minutes before, ringing notification at class time. Re-run
  /// (debounced) on every state change, so cancellations and
  /// reschedules replace their alarms instead of ringing wrongly.
  Future<void> _syncClassAlerts() async {
    final state = AppState.instance;
    final me = state.currentUser;
    if (me == null) {
      await CallAlertsService.syncClassAlerts(const []);
      return;
    }
    final alerts = planClassAlerts(
      classes: state.classes,
      trials: state.trials,
      userId: me.id,
      now: DateTime.now(),
      nameFor: (id) =>
          state.users.where((u) => u.id == id).firstOrNull?.name ?? '',
    );
    if (alerts.isNotEmpty) {
      final status = await PermissionsService.check();
      if (status['notifications'] == false) {
        await PermissionsService.request(['notifications']);
      }
    }
    final exact = await CallAlertsService.syncClassAlerts(alerts);
    if (exact == false && alerts.isNotEmpty && !_exactAlarmWarned && mounted) {
      _exactAlarmWarned = true;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            tr(
              'Allow alarms for HAMNA so class reminders ring at the exact class time.',
            ),
          ),
          action: SnackBarAction(
            label: tr('Settings'),
            onPressed: CallAlertsService.openExactAlarmSettings,
          ),
        ),
      );
    }
  }

  void _queueClassAlertSync() {
    _alertDebounce?.cancel();
    _alertDebounce = Timer(
      const Duration(seconds: 2),
      () => _syncClassAlerts(),
    );
  }

  /// Net off = the call cannot ring. The first poll/resume that
  /// reaches the backend claims calls missed meanwhile (server-side,
  /// exactly once) and shows a local missed-call notification.
  /// App killed/force-stopped still needs FCM.
  Future<void> _checkMissedCalls() async {
    for (final call in await AppState.instance.claimMissedCalls()) {
      await CallAlertsService.showMissedCall(call);
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _checkMissedCalls();
  }

  @override
  void initState() {
    super.initState();
    _index = widget.initialIndex;
    // Pull live backend data (teachers, trials, classes, chat, …).
    WidgetsBinding.instance.addObserver(this);
    AppState.instance.addListener(_queueClassAlertSync);
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await _syncClassAlerts();
      if (AppState.instance.hasBackendSession) {
        // Reuse the pull login already started/awaited, not a second one.
        await AppState.instance.refreshFromBackend(reuseLoginPull: true);
        await _syncClassAlerts();
      }
      // Daily teacher liveness check, once per local day after
      // onboarding approval. Network error = grace (null), camera
      // trouble has a Later button; never a permanent lockout.
      if (!_dailyFacePrompted && mounted) {
        _dailyFacePrompted = true;
        final due = await AppState.instance.dailyFaceCheckDue();
        if (due == true && mounted) {
          pushScreen(context, const FaceVerificationScreen(daily: true));
        }
      }
    });
    _checkMissedCalls();
    _callPoll = Timer.periodic(const Duration(seconds: 5), (_) async {
      // Every ~30s also claim missed calls: this is what fires when
      // the internet comes back while the app is running.
      if (++_pollCount % 6 == 0) await _checkMissedCalls();
      final call = await AppState.instance.incomingVoiceCall();
      if (call == null || !mounted) return;
      if (_shownCallId == '${call['call_id']}') return;
      _shownCallId = '${call['call_id']}';
      await showIncomingCall(context, call);
    });
  }

  @override
  void dispose() {
    _callPoll?.cancel();
    _alertDebounce?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    AppState.instance.removeListener(_queueClassAlertSync);
    super.dispose();
  }

  Widget _homeTab(Role role) => role == Role.teacher
      ? const TeacherDashboard()
      : const StudentDashboard();

  Widget _badgeIcon(IconData icon, int count) {
    if (count <= 0) return Icon(icon);
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Icon(icon),
        Positioned(
          right: -8,
          top: -6,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
            decoration: const BoxDecoration(
              color: HamnaColors.red,
              shape: BoxShape.circle,
            ),
            constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
            child: Text(
              tr(count > 9 ? '9+' : '$count'),
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 10,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return Scaffold(body: Center(child: Text(tr('Please sign in.'))));
        }
        final role = me.role;
        final isTeacher = role == Role.teacher;
        final teachersLabel = isTeacher ? 'Students' : 'Teachers';

        final unreadNotifs = state.unreadNotifications(me.id);
        int unreadMessages = 0;
        for (final c in state.conversationsFor(me.id)) {
          unreadMessages += state.unreadCount(c.id, me.id);
        }

        // Bottom navigation: Home, Classes, Students/Teachers, Chat,
        // Profile. Chat sits in the bottom bar; Support lives inside
        // the three-lines menu (not a bottom tab, no floating button).
        final tabs = <Widget>[
          _homeTab(role),
          const ClassesScreen(),
          isTeacher ? const StudentsScreen() : const TeachersScreen(),
          const ChatListScreen(),
          const ProfileScreen(),
        ];

        return Scaffold(
          drawer: _menuDrawer(context, me, isTeacher),
          appBar: AppBar(
            leading: Builder(
              builder: (ctx) => IconButton(
                icon: const Icon(Icons.menu),
                tooltip: tr('Menu'),
                onPressed: () => Scaffold.of(ctx).openDrawer(),
              ),
            ),
            title: Row(
              children: [
                HamnaLogo(size: 38),
                SizedBox(width: 10),
                Text(tr('Hamna International')),
              ],
            ),
            actions: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  IconButton(
                    icon: const Icon(Icons.notifications_outlined),
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => const NotificationsScreen(),
                        ),
                      );
                    },
                  ),
                  if (unreadNotifs > 0)
                    Positioned(
                      right: 6,
                      top: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 5,
                          vertical: 1,
                        ),
                        decoration: const BoxDecoration(
                          color: HamnaColors.red,
                          shape: BoxShape.circle,
                        ),
                        constraints: const BoxConstraints(
                          minWidth: 16,
                          minHeight: 16,
                        ),
                        child: Text(
                          tr(unreadNotifs > 9 ? '9+' : '$unreadNotifs'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: HamnaColors.navy,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              PopupMenuButton<String>(
                icon: const Icon(Icons.more_vert),
                tooltip: tr('More options'),
                onSelected: (value) {
                  if (value == 'settings') {
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const SettingsScreen()),
                    );
                  }
                },
                itemBuilder: (context) => [
                  PopupMenuItem<String>(
                    value: 'settings',
                    child: ListTile(
                      leading: Icon(Icons.settings_outlined),
                      title: Text(tr('Settings')),
                      contentPadding: EdgeInsets.zero,
                    ),
                  ),
                ],
              ),
            ],
          ),
          body: Column(
            children: [
              if (state.lastSyncError != null ||
                  state.pendingBackendWrites.isNotEmpty)
                MaterialBanner(
                  content: Text(
                    state.lastSyncError ??
                        'Some changes are waiting to sync to the server.',
                  ),
                  actions: [
                    TextButton(
                      onPressed: state.hasBackendSession
                          ? () => state.refreshFromBackend()
                          : null,
                      child: Text(tr('Retry sync')),
                    ),
                  ],
                ),
              // Teacher only; returns no space for a student.
              const TeacherActivationBanner(),
              Expanded(child: tabs[_index]),
            ],
          ),
          bottomNavigationBar: BottomNavigationBar(
            currentIndex: _index,
            onTap: (i) => setState(() => _index = i),
            items: [
              BottomNavigationBarItem(
                icon: Icon(Icons.home_outlined),
                activeIcon: Icon(Icons.home),
                label: tr('Home'),
              ),
              BottomNavigationBarItem(
                icon: Icon(Icons.menu_book_outlined),
                activeIcon: Icon(Icons.menu_book),
                label: tr('Classes'),
              ),
              BottomNavigationBarItem(
                icon: Icon(
                  isTeacher ? Icons.people_outline : Icons.groups_outlined,
                ),
                activeIcon: Icon(isTeacher ? Icons.people : Icons.groups),
                label: tr(teachersLabel),
              ),
              BottomNavigationBarItem(
                icon: _badgeIcon(Icons.chat_bubble_outline, unreadMessages),
                activeIcon: _badgeIcon(Icons.chat_bubble, unreadMessages),
                label: tr('Chat'),
              ),
              BottomNavigationBarItem(
                icon: Icon(Icons.person_outline),
                activeIcon: Icon(Icons.person),
                label: tr('Profile'),
              ),
            ],
          ),
        );
      },
    );
  }

  // Three-lines (hamburger) menu: everything section-wise, role-aware.
  Widget _menuDrawer(BuildContext context, AppUser me, bool isTeacher) {
    Widget section(String title) => Padding(
      padding: const EdgeInsets.fromLTRB(16, 18, 16, 4),
      child: Text(
        tr(title),
        style: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          letterSpacing: 1.2,
          color: HamnaColors.textMuted,
        ),
      ),
    );
    Widget item(IconData icon, String label, VoidCallback onTap) => ListTile(
      leading: Icon(icon, color: hamnaAccentColor()),
      title: Text(
        tr(label),
        style: const TextStyle(fontWeight: FontWeight.w600),
      ),
      onTap: () {
        Navigator.pop(context); // close drawer
        onTap();
      },
    );
    void push(Widget screen) =>
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => screen));
    void tab(int i) => setState(() => _index = i);

    return Drawer(
      child: SafeArea(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            Container(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 16),
              decoration: const BoxDecoration(
                gradient: HamnaColors.heroGradient,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const HamnaLogo(size: 52),
                  const SizedBox(height: 10),
                  Text(
                    me.name,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    tr(isTeacher ? 'Teacher account' : 'Student account'),
                    style: const TextStyle(
                      color: HamnaColors.goldLight,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
            section('MY ACCOUNT'),
            item(Icons.person_outline, 'My Profile', () => tab(4)),
            item(
              Icons.notifications_outlined,
              'Notifications',
              () => push(const NotificationsScreen()),
            ),
            // Same option for teachers and students; the backend
            // decides which announcements each audience can read.
            item(
              Icons.campaign_outlined,
              'Announcements',
              () => push(const AnnouncementsScreen()),
            ),
            item(
              Icons.settings_outlined,
              'Settings',
              () => push(const SettingsScreen()),
            ),
            section('PAYMENTS'),
            if (!isTeacher) ...[
              item(
                Icons.payments_outlined,
                'Pay Fee / My Payments',
                () => push(const PaymentsScreen()),
              ),
              item(
                Icons.credit_card,
                'My Cards',
                () => push(const StudentCardsScreen()),
              ),
            ],
            if (isTeacher) ...[
              item(
                Icons.workspace_premium_outlined,
                'Subscription Plans',
                () => push(const TeacherSubscriptionScreen()),
              ),
              item(
                Icons.attach_money,
                'My Earnings / Withdrawals',
                () => push(const EarningsScreen()),
              ),
              item(
                Icons.account_balance_outlined,
                'Bank Account Details',
                () => push(const BankAccountScreen()),
              ),
            ],
            section('CLASSES'),
            item(Icons.menu_book_outlined, 'My Classes', () => tab(1)),
            // Zoom connect/setup is TEACHER ONLY (user correction
            // 2026-12-12 15:51: Zoom was to be inside TEACHER, not
            // STUDENT). Students get no drawer Zoom entry at all;
            // they only see Join on Zoom on a scheduled/rescheduled
            // class itself.
            if (isTeacher)
              item(
                Icons.videocam_outlined,
                'Zoom Integration',
                () => push(const ZoomScreen()),
              ),
            if (isTeacher) ...[
              item(
                Icons.people_outline,
                'My Students',
                () => push(const StudentsScreen(standalone: true)),
              ),
              item(
                Icons.person_add_alt_outlined,
                'New Students',
                () =>
                    push(const StudentsScreen(standalone: true, initialTab: 1)),
              ),
            ] else
              item(Icons.groups_outlined, 'Browse Teachers', () => tab(2)),
            item(
              Icons.fact_check_outlined,
              'Attendance',
              () => push(const AttendanceScreen()),
            ),
            if (isTeacher) ...[
              section('TEACHER'),
              item(
                Icons.verified_user_outlined,
                'Documents / Verification',
                () => push(const TeacherDocumentsScreen()),
              ),
            ],
            section('SUPPORT'),
            item(
              Icons.support_agent_outlined,
              'Support Chat',
              () => push(const SupportChatbotScreen()),
            ),
            item(
              Icons.contact_mail_outlined,
              'Contact Us',
              () => push(const ContactUsScreen()),
            ),
            item(
              Icons.privacy_tip_outlined,
              'Policies',
              () => push(const PoliciesScreen()),
            ),
            const Divider(height: 24),
            ListTile(
              leading: const Icon(Icons.logout, color: HamnaColors.red),
              title: Text(
                tr('Logout'),
                style: TextStyle(
                  color: HamnaColors.red,
                  fontWeight: FontWeight.w700,
                ),
              ),
              onTap: () async {
                Navigator.pop(context);
                final ok = await showConfirm(
                  context,
                  'Logout',
                  'Are you sure you want to logout?',
                );
                if (ok == true && context.mounted) {
                  AppState.instance.logout();
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                    (route) => false,
                  );
                }
              },
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
              child: Text(
                'HAMNA ${AppConfig.appVersionLabel}',
                key: const Key('app-version-label'),
                style: const TextStyle(
                  color: HamnaColors.textMuted,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
