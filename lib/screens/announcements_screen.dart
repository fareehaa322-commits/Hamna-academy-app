// Announcements screen + dashboard announcement bar. Same option for
// teachers and students; which announcements each one sees is decided
// by backend RLS (their audience or everyone). UI labels are in the
// app's 4 languages, the announcement title/body stay exactly as
// management wrote them.
import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../announcements.dart';
import '../app_state.dart';
import '../localization.dart';
import '../theme.dart';
import '../widgets/common.dart';

typedef AnnouncementLoader = Future<List<Announcement>> Function();
typedef AnnouncementPictureLoader = Future<Uint8List?> Function(String? path);

Future<List<Announcement>> _realAnnouncements() {
  final state = AppState.instance;
  final me = state.currentUser;
  if (me == null || !state.hasBackendSession) {
    return Future.value(const []);
  }
  return fetchAnnouncements(state.supabase, me.role);
}

Future<Uint8List?> _realPicture(String? path) =>
    fetchAnnouncementPicture(AppState.instance.supabase, path);

bool _dark(BuildContext context) =>
    Theme.of(context).brightness == Brightness.dark;

Color _muted(BuildContext context) =>
    _dark(context) ? HamnaDarkColors.textMuted : HamnaColors.textMuted;

BoxDecoration _card(BuildContext context) => BoxDecoration(
  color: Theme.of(context).colorScheme.surface,
  borderRadius: BorderRadius.circular(18),
  border: Border.all(
    color: _dark(context) ? HamnaDarkColors.border : HamnaColors.cardBorder,
  ),
);

class _AnnouncementPicture extends StatelessWidget {
  final String? path;
  final double height;
  final AnnouncementPictureLoader loader;
  const _AnnouncementPicture({
    required this.path,
    required this.height,
    required this.loader,
  });

  @override
  Widget build(BuildContext context) {
    if (path == null || path!.isEmpty) return const SizedBox.shrink();
    return FutureBuilder<Uint8List?>(
      future: loader(path),
      builder: (context, snap) {
        final bytes = snap.data;
        if (bytes == null) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: Image.memory(
              bytes,
              width: double.infinity,
              height: height,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => const SizedBox.shrink(),
            ),
          ),
        );
      },
    );
  }
}

Widget _audienceChip(BuildContext context, Announcement a) => Container(
  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
  decoration: BoxDecoration(
    color: _dark(context) ? HamnaDarkColors.greenTint : HamnaColors.goldSoft,
    borderRadius: BorderRadius.circular(20),
  ),
  child: Text(
    tr(announcementAudienceLabel(a.audience)),
    style: TextStyle(
      fontSize: 12,
      fontWeight: FontWeight.w700,
      color: _dark(context) ? HamnaColors.goldLight : HamnaColors.greenDeep,
    ),
  ),
);

class AnnouncementCard extends StatelessWidget {
  final Announcement announcement;
  final AnnouncementPictureLoader pictureLoader;
  const AnnouncementCard({
    super.key,
    required this.announcement,
    this.pictureLoader = _realPicture,
  });

  @override
  Widget build(BuildContext context) {
    final a = announcement;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: _card(context),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _AnnouncementPicture(
            path: a.picturePath,
            height: 180,
            loader: pictureLoader,
          ),
          Row(
            children: [
              _audienceChip(context, a),
              const Spacer(),
              Text(
                fmtDate(a.createdAt),
                style: TextStyle(fontSize: 12, color: _muted(context)),
              ),
            ],
          ),
          const SizedBox(height: 10),
          // Management's own words, untranslated.
          Text(a.title, style: hamnaHeading(19)),
          if (a.body.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(a.body, style: const TextStyle(height: 1.45)),
          ],
        ],
      ),
    );
  }
}

/// Latest announcement for this user on the dashboard. Renders
/// nothing at all when there is none (empty table / offline / no
/// backend session), so the dashboard never shows an empty box.
class AnnouncementBar extends StatefulWidget {
  final AnnouncementLoader? loader;
  final AnnouncementPictureLoader pictureLoader;
  const AnnouncementBar({
    super.key,
    this.loader,
    this.pictureLoader = _realPicture,
  });

  @override
  State<AnnouncementBar> createState() => _AnnouncementBarState();
}

class _AnnouncementBarState extends State<AnnouncementBar> {
  late final Future<List<Announcement>> _future =
      (widget.loader ?? _realAnnouncements)();

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<Announcement>>(
      future: _future,
      builder: (context, snap) {
        final list = snap.data ?? const <Announcement>[];
        if (list.isEmpty) return const SizedBox.shrink();
        final a = list.first;
        return Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: () => pushScreen(context, const AnnouncementsScreen()),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: _card(context),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.campaign_outlined,
                        size: 20,
                        color: hamnaAccentColor(),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          tr('Announcements'),
                          style: hamnaHeading(17),
                        ),
                      ),
                      Text(
                        tr('See All'),
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: hamnaAccentColor(),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _AnnouncementPicture(
                    path: a.picturePath,
                    height: 140,
                    loader: widget.pictureLoader,
                  ),
                  Text(
                    a.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  if (a.body.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      a.body,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: _muted(context), height: 1.4),
                    ),
                  ],
                  const SizedBox(height: 8),
                  Text(
                    fmtDate(a.createdAt),
                    style: TextStyle(fontSize: 12, color: _muted(context)),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class AnnouncementsScreen extends StatefulWidget {
  final AnnouncementLoader? loader;
  final AnnouncementPictureLoader pictureLoader;
  const AnnouncementsScreen({
    super.key,
    this.loader,
    this.pictureLoader = _realPicture,
  });

  @override
  State<AnnouncementsScreen> createState() => _AnnouncementsScreenState();
}

class _AnnouncementsScreenState extends State<AnnouncementsScreen> {
  late Future<List<Announcement>> _future;

  @override
  void initState() {
    super.initState();
    _future = (widget.loader ?? _realAnnouncements)();
  }

  Future<void> _refresh() async {
    final next = (widget.loader ?? _realAnnouncements)();
    setState(() => _future = next);
    await next;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Announcements'))),
      body: FutureBuilder<List<Announcement>>(
        future: _future,
        builder: (context, snap) {
          if (snap.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          final list = snap.data ?? const <Announcement>[];
          return RefreshIndicator(
            onRefresh: _refresh,
            child: list.isEmpty
                ? ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(24),
                    children: [
                      const SizedBox(height: 80),
                      Icon(
                        Icons.campaign_outlined,
                        size: 52,
                        color: _muted(context),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        tr('No announcements yet.'),
                        textAlign: TextAlign.center,
                        style: hamnaHeading(19),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        tr('Academy announcements will appear here.'),
                        textAlign: TextAlign.center,
                        style: TextStyle(color: _muted(context)),
                      ),
                    ],
                  )
                : ListView.separated(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, i) => AnnouncementCard(
                      announcement: list[i],
                      pictureLoader: widget.pictureLoader,
                    ),
                  ),
          );
        },
      ),
    );
  }
}
