// HAMNA Academy — Chat list screen (names only, no contact details).
import 'package:flutter/material.dart';
import '../localization.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'chat_detail_screen.dart';

class ChatListScreen extends StatelessWidget {
  const ChatListScreen({super.key});

  String _otherName(Conversation conv, String meId) {
    final others =
        conv.participantIds.where((id) => id != meId).toList();
    if (others.isEmpty) return conv.title;
    return AppState.instance.userById(others.first).name;
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('Chats'))),
            body: Center(child: Text(tr('Please log in to see chats.'))),
          );
        }
        final convs = AppState.instance.conversationsFor(user.id);
        return Scaffold(
          appBar: AppBar(title: Text(tr('Chats'))),
          body: Column(
            children: [
              Container(
                width: double.infinity,
                margin: const EdgeInsets.all(12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: HamnaColors.goldSoft,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: HamnaColors.gold),
                ),
                child: Row(
                  children: [
                    Icon(Icons.privacy_tip, color: HamnaColors.navy),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(tr('Chats show names only. Never share phone numbers or emails.'),
                        style: TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: convs.isEmpty
                    ? Center(
                        child: Text(tr('No chats yet.'),
                            style: TextStyle(color: Colors.grey)))
                    : ListView.builder(
                        itemCount: convs.length,
                        itemBuilder: (context, i) {
                          final conv = convs[i];
                          final msgs =
                              AppState.instance.messagesFor(conv.id);
                          final last = msgs.isEmpty ? null : msgs.last;
                          final unread =
                              AppState.instance.unreadCount(conv.id, user.id);
                          final name = _otherName(conv, user.id);
                          final otherId = conv.participantIds
                              .where((id) => id != user.id)
                              .firstOrNull;
                          final other = otherId == null
                              ? null
                              : AppState.instance.userById(otherId);
                          return Card(
                            margin: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 4),
                            child: ListTile(
                              leading: AvatarCircle(
                                  name: name,
                                  color: other?.avatarColor ?? 0xFF0B1F3A),
                              title: Text(name,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700)),
                              subtitle: Text(
                                user.role == Role.student
                                    ? '${conv.status} • ${tr('Unlimited messages')}'
                                    : '${conv.status} • ${AppState.instance.messagesRemainingInConversation(conv.id)} messages left'
                                '${last == null ? '' : '\n${last.text}'}',
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                              trailing: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(
                                      last == null
                                          ? ''
                                          : timeAgo(last.time),
                                      style: const TextStyle(
                                          fontSize: 12, color: Colors.grey)),
                                  if (unread > 0)
                                    Container(
                                      margin: const EdgeInsets.only(top: 4),
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 8, vertical: 2),
                                      decoration: const BoxDecoration(
                                        color: HamnaColors.gold,
                                        shape: BoxShape.circle,
                                      ),
                                      child: Text(tr('$unread'),
                                          style: const TextStyle(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w700,
                                              color: HamnaColors.navy)),
                                    ),
                                ],
                              ),
                              onTap: () => Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => ChatDetailScreen(
                                      conversationId: conv.id),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        );
      },
    );
  }
}
