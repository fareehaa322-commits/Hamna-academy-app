// Home shell: role-aware bottom navigation + notifications bell.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import 'chat_list_screen.dart';
import 'classes_screen.dart';
import 'dashboards/admin_dashboard.dart';
import 'dashboards/ceo_dashboard.dart';
import 'dashboards/hr_dashboard.dart';
import 'dashboards/parent_dashboard.dart';
import 'dashboards/student_dashboard.dart';
import 'dashboards/teacher_dashboard.dart';
import 'notifications_screen.dart';
import 'profile_screen.dart';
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
  }

  Widget _homeTab(Role role) {
    switch (role) {
      case Role.admin:
        return const AdminDashboard();
      case Role.hr:
        return const HrDashboard();
      case Role.ceo:
        return const CeoDashboard();
      case Role.teacher:
        return const TeacherDashboard();
      case Role.student:
        return const StudentDashboard();
      case Role.parent:
        return const ParentDashboard();
    }
  }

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
                  fontWeight: FontWeight.w700),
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
          return const Scaffold(
            body: Center(child: Text('Please sign in.')),
          );
        }
        final role = me.role;
        final isTeacher = role == Role.teacher;
        final isStaff = role == Role.admin ||
            role == Role.hr ||
            role == Role.ceo;
        final secondLabel =
            isTeacher ? 'Students' : (isStaff ? 'Teachers' : 'Teachers');

        final unreadNotifs = state.unreadNotifications(me.id);
        int unreadMessages = 0;
        for (final c in state.conversationsFor(me.id)) {
          unreadMessages += state.unreadCount(c.id, me.id);
        }

        final tabs = <Widget>[
          _homeTab(role),
          isTeacher ? const StudentsScreen() : const TeachersScreen(),
          const ClassesScreen(),
          const ChatListScreen(),
          const ProfileScreen(),
        ];

        return Scaffold(
          appBar: AppBar(
            title: const Text('HAMNA Academy'),
            actions: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  IconButton(
                    icon: const Icon(Icons.notifications_outlined),
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                            builder: (_) => const NotificationsScreen()),
                      );
                    },
                  ),
                  if (unreadNotifs > 0)
                    Positioned(
                      right: 6,
                      top: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 5, vertical: 1),
                        decoration: const BoxDecoration(
                          color: HamnaColors.gold,
                          shape: BoxShape.circle,
                        ),
                        constraints: const BoxConstraints(
                            minWidth: 16, minHeight: 16),
                        child: Text(
                          unreadNotifs > 9 ? '9+' : '$unreadNotifs',
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                              color: HamnaColors.navy,
                              fontSize: 10,
                              fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
          body: tabs[_index],
          bottomNavigationBar: BottomNavigationBar(
            currentIndex: _index,
            onTap: (i) => setState(() => _index = i),
            items: [
              const BottomNavigationBarItem(
                  icon: Icon(Icons.home), label: 'Home'),
              BottomNavigationBarItem(
                icon: Icon(isTeacher ? Icons.people : Icons.school),
                label: secondLabel,
              ),
              const BottomNavigationBarItem(
                  icon: Icon(Icons.calendar_today), label: 'Classes'),
              BottomNavigationBarItem(
                icon: _badgeIcon(Icons.chat_bubble_outline, unreadMessages),
                label: 'Messages',
              ),
              const BottomNavigationBarItem(
                  icon: Icon(Icons.person_outline), label: 'Profile'),
            ],
          ),
        );
      },
    );
  }
}
