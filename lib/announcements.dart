// Academy announcements: management publishes for teachers, for
// students, or for everyone, with an optional picture (web panel).
// The app only ever reads real backend rows — no local/seed/sample
// announcement exists, so an empty table, no backend session or no
// internet all show the same honest empty state.
//
// Audience safety is enforced by Postgres RLS (migration
// 20261212005700): a teacher/student token can only read active,
// in-window rows for their own audience or 'all', and the picture
// bucket is private with the same rule. The client filter below is
// a second check, never the only one.
import 'dart:typed_data';

import 'data/repository.dart';
import 'models.dart';

const kAnnouncementsBucket = 'announcements';

class Announcement {
  final String id;

  /// 'teacher', 'student' or 'all' (as stored by management).
  final String audience;

  /// Title/body exactly as management wrote them — never translated.
  final String title;
  final String body;

  /// Path in the private announcements bucket, or null.
  final String? picturePath;
  final bool isActive;
  final DateTime? startsAt;
  final DateTime? endsAt;
  final DateTime createdAt;

  const Announcement({
    required this.id,
    required this.audience,
    required this.title,
    required this.body,
    this.picturePath,
    this.isActive = true,
    this.startsAt,
    this.endsAt,
    required this.createdAt,
  });

  static DateTime? _date(Object? v) =>
      v is String && v.isNotEmpty ? DateTime.tryParse(v)?.toLocal() : null;

  /// Null for a malformed row, so one bad row never breaks the screen.
  static Announcement? fromRow(Object? row) {
    if (row is! Map) return null;
    final id = '${row['id'] ?? ''}';
    final audience = '${row['audience'] ?? ''}';
    final title = '${row['title'] ?? ''}'.trim();
    final created = _date(row['created_at']);
    if (id.isEmpty ||
        title.isEmpty ||
        created == null ||
        !const {'teacher', 'student', 'all'}.contains(audience)) {
      return null;
    }
    final picture = '${row['picture_path'] ?? ''}'.trim();
    return Announcement(
      id: id,
      audience: audience,
      title: title,
      body: '${row['body'] ?? ''}'.trim(),
      picturePath: picture.isEmpty ? null : picture,
      isActive: row['is_active'] == true,
      startsAt: _date(row['starts_at']),
      endsAt: _date(row['ends_at']),
      createdAt: created,
    );
  }

  bool visibleTo(Role role, DateTime now) =>
      isActive &&
      (startsAt == null || !startsAt!.isAfter(now)) &&
      (endsAt == null || endsAt!.isAfter(now)) &&
      (audience == 'all' || audience == role.name);
}

/// Active, in-window announcements for [role], newest first.
List<Announcement> announcementsForRole(
  Iterable<Announcement> rows,
  Role role, {
  DateTime? now,
}) {
  final at = now ?? DateTime.now();
  return rows.where((a) => a.visibleTo(role, at)).toList()
    ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
}

/// UI label key for an audience chip (translated by the caller).
String announcementAudienceLabel(String audience) => switch (audience) {
  'teacher' => 'For teachers',
  'student' => 'For students',
  _ => 'For everyone',
};

/// Reads the real announcements visible to the signed-in user.
/// created_by is deliberately not selected. Any failure (offline,
/// expired session, table missing) returns empty, never an error
/// screen and never invented content.
Future<List<Announcement>> fetchAnnouncements(
  SupabaseRepository supabase,
  Role role,
) async {
  if (!supabase.isConfigured || !supabase.hasSession) return const [];
  try {
    final rows = await supabase.select(
      'announcements',
      query:
          'select=id,audience,title,body,picture_path,is_active,'
          'starts_at,ends_at,created_at&order=created_at.desc&limit=50',
    );
    if (rows is! List) return const [];
    return announcementsForRole(
      rows.map(Announcement.fromRow).whereType<Announcement>(),
      role,
    );
  } catch (_) {
    return const [];
  }
}

// Picture bytes already downloaded this run (private bucket, so there
// is no URL to hand Image.network; the token-checked download is the
// only route, which is what keeps a teachers-only picture private).
final _pictureCache = <String, Uint8List>{};

Future<Uint8List?> fetchAnnouncementPicture(
  SupabaseRepository supabase,
  String? path,
) async {
  if (path == null || path.isEmpty) return null;
  final cached = _pictureCache[path];
  if (cached != null) return cached;
  if (!supabase.isConfigured || !supabase.hasSession) return null;
  try {
    final bytes = await supabase.downloadObject(kAnnouncementsBucket, path);
    if (bytes.isEmpty) return null;
    _pictureCache[path] = bytes;
    return bytes;
  } catch (_) {
    return null; // picture trouble never hides the announcement text
  }
}
