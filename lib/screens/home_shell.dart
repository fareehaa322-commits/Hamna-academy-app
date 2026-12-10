// Home shell: Teacher/Student navigation (FINAL spec — mobile app only).
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../logo_asset.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'attendance_screen.dart';
import 'bank_account_screen.dart';
import 'contact_us_screen.dart';
import 'earnings_screen.dart';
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

class HomeShell extends StatefulWidget {
  final int initialIndex;
  const HomeShell({super.key, this.initialIndex = 0});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  late int _index;

  @override
  void initState() {
    super.initState();
    _index = widget.initialIndex;
    // Pull live backend data (teachers, trials, classes, chat, …).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (AppState.instance.hasBackendSession) {
        AppState.instance.refreshFromBackend();
      }
    });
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
              count > 9 ? '9+' : '$count',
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
          return const Scaffold(body: Center(child: Text('Please sign in.')));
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
                tooltip: 'Menu',
                onPressed: () => Scaffold.of(ctx).openDrawer(),
              ),
            ),
            title: const Row(
              children: [
                HamnaLogo(size: 38),
                SizedBox(width: 10),
                Text('Hamna International'),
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
                          unreadNotifs > 9 ? '9+' : '$unreadNotifs',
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
                tooltip: 'More options',
                onSelected: (value) {
                  if (value == 'settings') {
                    Navigator.of(context).push(MaterialPageRoute(
                        builder: (_) => const SettingsScreen()));
                  }
                },
                itemBuilder: (context) => const [
                  PopupMenuItem<String>(
                    value: 'settings',
                    child: ListTile(
                      leading: Icon(Icons.settings_outlined),
                      title: Text('Settings'),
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
                      child: const Text('Retry sync'),
                    ),
                  ],
                ),
              Expanded(child: tabs[_index]),
            ],
          ),
          bottomNavigationBar: BottomNavigationBar(
            currentIndex: _index,
            onTap: (i) => setState(() => _index = i),
            items: [
              const BottomNavigationBarItem(
                icon: Icon(Icons.home_outlined),
                activeIcon: Icon(Icons.home),
                label: 'Home',
              ),
              const BottomNavigationBarItem(
                icon: Icon(Icons.menu_book_outlined),
                activeIcon: Icon(Icons.menu_book),
                label: 'Classes',
              ),
              BottomNavigationBarItem(
                icon: Icon(
                  isTeacher ? Icons.people_outline : Icons.groups_outlined,
                ),
                activeIcon: Icon(isTeacher ? Icons.people : Icons.groups),
                label: teachersLabel,
              ),
              BottomNavigationBarItem(
                icon: _badgeIcon(Icons.chat_bubble_outline, unreadMessages),
                activeIcon: _badgeIcon(Icons.chat_bubble, unreadMessages),
                label: 'Chat',
              ),
              const BottomNavigationBarItem(
                icon: Icon(Icons.person_outline),
                activeIcon: Icon(Icons.person),
                label: 'Profile',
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
          child: Text(title,
              style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.2,
                  color: HamnaColors.textMuted)),
        );
    Widget item(IconData icon, String label, VoidCallback onTap) => ListTile(
          leading: Icon(icon, color: HamnaColors.navyMid),
          title: Text(label,
              style: const TextStyle(fontWeight: FontWeight.w600)),
          onTap: () {
            Navigator.pop(context); // close drawer
            onTap();
          },
        );
    void push(Widget screen) => Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => screen));
    void tab(int i) => setState(() => _index = i);

    return Drawer(
      child: SafeArea(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            Container(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 16),
              decoration:
                  const BoxDecoration(gradient: HamnaColors.heroGradient),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const HamnaLogo(size: 52),
                  const SizedBox(height: 10),
                  Text(me.name,
                      style: const TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.w800)),
                  Text(isTeacher ? 'Teacher account' : 'Student account',
                      style: const TextStyle(
                          color: HamnaColors.goldLight,
                          fontWeight: FontWeight.w700)),
                ],
              ),
            ),
            section('MY ACCOUNT'),
            item(Icons.person_outline, 'My Profile', () => tab(4)),
            item(Icons.notifications_outlined, 'Notifications',
                () => push(const NotificationsScreen())),
            item(Icons.settings_outlined, 'Settings',
                () => push(const SettingsScreen())),
            section('PAYMENTS'),
            if (!isTeacher) ...[
              item(Icons.payments_outlined, 'Pay Fee / My Payments',
                  () => push(const PaymentsScreen())),
              item(Icons.credit_card, 'My Cards',
                  () => push(const StudentCardsScreen())),
            ],
            if (isTeacher) ...[
              item(Icons.workspace_premium_outlined, 'Subscription Plans',
                  () => push(const TeacherSubscriptionScreen())),
              item(Icons.attach_money, 'My Earnings / Withdrawals',
                  () => push(const EarningsScreen())),
              item(Icons.account_balance_outlined, 'Bank Account Details',
                  () => push(const BankAccountScreen())),
            ],
            section('CLASSES'),
            item(Icons.menu_book_outlined, 'My Classes', () => tab(1)),
            item(
                isTeacher ? Icons.people_outline : Icons.groups_outlined,
                isTeacher ? 'My Students / New Students' : 'Browse Teachers',
                () => tab(2)),
            item(Icons.fact_check_outlined, 'Attendance',
                () => push(const AttendanceScreen())),
            if (isTeacher) ...[
              section('TEACHER'),
              item(Icons.verified_user_outlined, 'Documents / Verification',
                  () => push(const TeacherDocumentsScreen())),
            ],
            section('SUPPORT'),
            item(Icons.support_agent_outlined, 'Support Chat',
                () => push(const SupportChatbotScreen())),
            item(Icons.contact_mail_outlined, 'Contact Us',
                () => push(const ContactUsScreen())),
            item(Icons.privacy_tip_outlined, 'Policies',
                () => push(const PoliciesScreen())),
            const Divider(height: 24),
            ListTile(
              leading: const Icon(Icons.logout, color: HamnaColors.red),
              title: const Text('Logout',
                  style: TextStyle(
                      color: HamnaColors.red, fontWeight: FontWeight.w700)),
              onTap: () async {
                Navigator.pop(context);
                final ok = await showConfirm(
                    context, 'Logout', 'Are you sure you want to logout?');
                if (ok == true && context.mounted) {
                  AppState.instance.logout();
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                    (route) => false,
                  );
                }
              },
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}
