// Home shell: Teacher/Student navigation (FINAL spec — mobile app only).
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../logo_asset.dart';
import '../models.dart';
import '../theme.dart';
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

        // Bottom navigation exactly as the design reference:
        // Home, Classes, Teachers, Support, Profile.
        final tabs = <Widget>[
          _homeTab(role),
          const ClassesScreen(),
          isTeacher ? const StudentsScreen() : const TeachersScreen(),
          const SupportChatbotScreen(),
          const ProfileScreen(),
        ];

        return Scaffold(
          appBar: AppBar(
            title: const Row(
              children: [
                HamnaLogo(size: 38),
                SizedBox(width: 10),
                Text('Hamna International'),
              ],
            ),
            actions: [
              IconButton(
                icon: _badgeIcon(Icons.chat_bubble_outline, unreadMessages),
                tooltip: 'Messages',
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const ChatListScreen()),
                  );
                },
              ),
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
          floatingActionButton: FloatingActionButton.extended(
            icon: const Icon(Icons.support_agent),
            label: const Text('Support chat'),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const SupportChatbotScreen()),
            ),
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
              const BottomNavigationBarItem(
                icon: Icon(Icons.support_agent_outlined),
                activeIcon: Icon(Icons.support_agent),
                label: 'Support',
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
}
