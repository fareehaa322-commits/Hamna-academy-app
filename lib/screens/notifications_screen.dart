// HAMNA Academy — Notifications screen.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';

IconData _iconFor(String key) => switch (key) {
      'class' => Icons.school,
      'payment' => Icons.payment,
      'chat' => Icons.chat,
      'approval' => Icons.verified,
      _ => Icons.info,
    };

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('Notifications'))),
            body: Center(
                child: Text(tr('Please log in to see notifications.'))),
          );
        }
        final list = AppState.instance.notificationsFor(user.id);
        final unread = list.where((n) => !n.read).length;
        return Scaffold(
          appBar: AppBar(
            title: Text(tr('Notifications')),
            actions: [
              if (unread > 0)
                TextButton(
                  onPressed: () {
                    AppState.instance.markNotificationsRead(user.id);
                    showSnack(context, 'All notifications marked as read.');
                  },
                  child: Text(tr('Mark all read'),
                      style: TextStyle(color: Colors.white)),
                ),
            ],
          ),
          body: list.isEmpty
              ? Center(
                  child: Text(tr('No notifications yet.'),
                      style: TextStyle(color: Colors.grey)))
              : ListView.builder(
                  padding: const EdgeInsets.all(12),
                  itemCount: list.length,
                  itemBuilder: (context, i) {
                    final n = list[i];
                    return Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: HamnaColors.goldSoft,
                          child: Icon(_iconFor(n.icon),
                              color: HamnaColors.navy, size: 20),
                        ),
                        title: Text(n.title,
                            style: TextStyle(
                                fontWeight: n.read
                                    ? FontWeight.w600
                                    : FontWeight.w800)),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(n.body),
                            const SizedBox(height: 2),
                            Text(timeAgo(n.time),
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.grey)),
                          ],
                        ),
                        trailing: n.read
                            ? null
                            : Container(
                                width: 10,
                                height: 10,
                                decoration: const BoxDecoration(
                                  color: HamnaColors.gold,
                                  shape: BoxShape.circle,
                                ),
                              ),
                      ),
                    );
                  },
                ),
        );
      },
    );
  }
}
