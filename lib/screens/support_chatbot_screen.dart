// Support chatbot screen: the chatbot talks first (rule-based answers,
// English + Urdu), then live-agent escalation, then ONE calling
// number — UK only — pinned at the bottom.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../links_service.dart';
import '../models.dart';
import '../support_chatbot.dart';
import '../support_guide.dart';
import '../teacher_activation.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'contact_us_screen.dart';
import 'live_support_screen.dart';
import 'support_tickets_screen.dart';

class _ChatLine {
  final bool fromBot;
  final String text;
  const _ChatLine(this.fromBot, this.text);
}

class SupportChatbotScreen extends StatefulWidget {
  /// Injectable only so the Pakistan-weekend rule can be tested.
  final DateTime? now;
  const SupportChatbotScreen({super.key, this.now});

  @override
  State<SupportChatbotScreen> createState() => _SupportChatbotScreenState();
}

class _SupportChatbotScreenState extends State<SupportChatbotScreen> {
  final _ctrl = TextEditingController();
  final _scroll = ScrollController();
  final List<_ChatLine> _lines = [];
  SupportLanguage _language = supportLanguageForApp(appLanguage.value);

  bool get _weekend => isAcademyWeekend(widget.now);

  @override
  void initState() {
    super.initState();
    // The chatbot talks first.
    _lines.add(_ChatLine(true, chatbotGreeting()));
    _lines.add(_ChatLine(true, supportGuideIntro(_language)));
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _ask(String question) {
    final q = question.trim();
    if (q.isEmpty) return;
    final role = AppState.instance.currentUser?.role;
    final reply = chatbotAnswer(q, role: role, language: _language);
    setState(() {
      _lines.add(_ChatLine(false, q));
      _lines.add(_ChatLine(true, reply.text));
    });
    _ctrl.clear();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _openTopic(SupportTopic topic) {
    setState(() {
      _lines.add(_ChatLine(false, supportTopicTitle(topic, _language)));
      _lines.add(_ChatLine(true, supportGuideAnswer(topic, _language)));
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _talkToLiveAgent() {
    if (_weekend) {
      // Stay in the built-in guidance: no live session is created on
      // Saturday/Sunday Pakistan time, and this is not live AI.
      setState(() {
        _lines.add(
          _ChatLine(
            true,
            '${tr(kHumanLiveChatWeekendClosed)} '
            '${tr(kWeekendBuiltInSupportBody)}',
          ),
        );
      });
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_scroll.hasClients) {
          _scroll.animateTo(
            _scroll.position.maxScrollExtent,
            duration: const Duration(milliseconds: 250),
            curve: Curves.easeOut,
          );
        }
      });
      return;
    }
    final me = AppState.instance.currentUser;
    if (me == null) return;
    final lastQuestion = _lines
        .where((l) => !l.fromBot)
        .map((l) => l.text)
        .lastOrNull;
    final session = AppState.instance.requestLiveSupport(
      me.id,
      firstMessage: lastQuestion == null
          ? 'I need help from a live agent (via support chatbot).'
          : 'Via support chatbot: $lastQuestion',
    );
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => LiveSupportScreen(initialSessionId: session.id),
      ),
    );
  }

  Future<void> _callUk() async {
    final ok = await LinksService.dial(kSupportCallNumberDial);
    if (!ok && mounted) {
      showSnack(
        context,
        'Could not open the dialer. Please call $kSupportCallNumberDisplay.',
        error: true,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Support Chat'))),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              controller: _scroll,
              padding: const EdgeInsets.all(16),
              children: [
                for (final line in _lines)
                  Align(
                    alignment: line.fromBot
                        ? Alignment.centerLeft
                        : Alignment.centerRight,
                    child: Container(
                      margin: const EdgeInsets.symmetric(vertical: 4),
                      padding: const EdgeInsets.all(12),
                      constraints: const BoxConstraints(maxWidth: 320),
                      decoration: BoxDecoration(
                        color: line.fromBot
                            ? Colors.white
                            : HamnaColors.goldSoft,
                        border: Border.all(color: HamnaColors.cardBorder),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr(line.fromBot ? 'HAMNA Support' : 'You'),
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: HamnaColors.textMuted,
                            ),
                          ),
                          Text(line.text),
                        ],
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final l in SupportLanguage.values)
                      ChoiceChip(
                        label: Text(l.label),
                        selected: _language == l,
                        onSelected: (_) => setState(() {
                          _language = l;
                          _lines.add(_ChatLine(true, supportGuideIntro(l)));
                        }),
                      ),
                    for (final topic in supportTopicsFor(
                      teacher: AppState.instance.currentUser == null
                          ? null
                          : AppState.instance.currentUser!.role ==
                                Role.teacher,
                    ))
                      ActionChip(
                        label: Text(supportTopicTitle(topic, _language)),
                        onPressed: () => _openTopic(topic),
                      ),
                    for (final q in chatbotQuickQuestionsFor(
                        AppState.instance.currentUser?.role))
                      ActionChip(label: Text(q), onPressed: () => _ask(q)),
                  ],
                ),
              ],
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 6, 12, 12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_weekend) ...[
                    Text(
                      tr(kHumanLiveChatWeekendClosed),
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    Text(tr(kWeekendBuiltInSupportBody)),
                    const SizedBox(height: 8),
                  ],
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _ctrl,
                          decoration: InputDecoration(
                            hintText: tr('Ask a question… / سوال پوچھیں…'),
                          ),
                          onSubmitted: _ask,
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.send, color: HamnaColors.navy),
                        onPressed: () => _ask(_ctrl.text),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  GoldButton(
                    label: tr('Talk to live agent'),
                    icon: Icons.support_agent,
                    onPressed: _talkToLiveAgent,
                  ),
                  const SizedBox(height: 8),
                  if (_weekend)
                    OutlinedButton.icon(
                      icon: const Icon(Icons.confirmation_number_outlined),
                      label: Text(tr('Support Tickets')),
                      onPressed: () =>
                          pushScreen(context, const SupportTicketsScreen()),
                    ),
                  TextButton(
                    onPressed: () =>
                        pushScreen(context, const ContactUsScreen()),
                    child: Text(tr('Contact Us')),
                  ),
                  OutlinedButton.icon(
                    icon: const Icon(Icons.call_outlined),
                    label: Text(tr('Call $kSupportCallNumberDisplay (UK)')),
                    onPressed: _callUk,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
