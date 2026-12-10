// Shared UI widgets for HAMNA Academy.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../config.dart';
import '../theme.dart';

class GoldButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  const GoldButton({super.key, required this.label, this.onPressed, this.icon});
  @override
  Widget build(BuildContext context) {
    // Primary action: green gradient pill, as in the design reference.
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: onPressed == null ? null : HamnaColors.greenGradient,
        color: onPressed == null ? HamnaColors.cardBorder : null,
        borderRadius: BorderRadius.circular(14),
        boxShadow: onPressed == null
            ? null
            : const [
                BoxShadow(
                  color: Color(0x33065F3F),
                  blurRadius: 10,
                  offset: Offset(0, 4),
                ),
              ],
      ),
      child: ElevatedButton.icon(
        onPressed: onPressed,
        icon: icon == null ? const SizedBox.shrink() : Icon(icon, size: 20),
        label: Text(tr(label)),
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.transparent,
          shadowColor: Colors.transparent,
          foregroundColor: Colors.white,
          disabledForegroundColor: HamnaColors.textMuted,
        ),
      ),
    );
  }
}

class StatCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color? color;
  const StatCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    this.color,
  });
  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: const BoxDecoration(
                color: HamnaColors.greenSoft,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color ?? HamnaColors.navyMid, size: 20),
            ),
            const SizedBox(height: 8),
            Text(value, style: hamnaHeading(20)),
            const SizedBox(height: 2),
            Text(
              tr(label),
              style: const TextStyle(
                fontSize: 12,
                color: HamnaColors.textMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  final String title;
  final VoidCallback? onSeeAll;
  const SectionTitle({super.key, required this.title, this.onSeeAll});
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 18, bottom: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(tr(title), style: hamnaHeading(18)),
          if (onSeeAll != null)
            TextButton(onPressed: onSeeAll, child: Text(tr('See All'))),
        ],
      ),
    );
  }
}

class StatusChip extends StatelessWidget {
  final String label;
  final Color color;
  final Color bg;
  const StatusChip({
    super.key,
    required this.label,
    required this.color,
    required this.bg,
  });
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        tr(label),
        style: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: color,
        ),
      ),
    );
  }
}

/// Returns a chip with the label (helper because const constructor needs label).
StatusChip chip(String label) {
  final l = label.toLowerCase();
  if ([
    'approved',
    'succeeded',
    'completed',
    'confirmed',
    'active',
    'paid',
    'resolved',
    'attended',
  ].contains(l)) {
    return StatusChip(
      label: label,
      color: HamnaColors.green,
      bg: HamnaColors.greenSoft,
    );
  }
  if (['pending', 'in review', 'scheduled', 'inreview', 'open'].contains(l)) {
    return StatusChip(
      label: label,
      color: HamnaColors.amber,
      bg: HamnaColors.amberSoft,
    );
  }
  return StatusChip(
    label: label,
    color: HamnaColors.red,
    bg: HamnaColors.redSoft,
  );
}

/// Blue verified tick. Students: every student. Teachers: only when
/// admin approved the blue tick application (backend has_blue_tick).
class BlueTick extends StatelessWidget {
  final double size;
  const BlueTick({super.key, this.size = 18});
  @override
  Widget build(BuildContext context) => Icon(Icons.verified,
      size: size, color: const Color(0xFF1D9BF0));
}

class AvatarCircle extends StatelessWidget {
  final String name;
  final int color;
  final double radius;
  final String? photoPath;
  const AvatarCircle({
    super.key,
    required this.name,
    required this.color,
    this.radius = 24,
    this.photoPath,
  });
  @override
  Widget build(BuildContext context) {
    final initials = name
        .split(' ')
        .where((w) => w.isNotEmpty)
        .take(2)
        .map((w) => w[0])
        .join()
        .toUpperCase();
    final path = photoPath?.trim() ?? '';
    final imageUrl = path.startsWith('http')
        ? path
        : path.isEmpty
            ? null
            : '${AppConfig.supabaseUrl}/storage/v1/object/public/'
                'teacher-profile-pictures/$path';
    return CircleAvatar(
      radius: radius,
      backgroundColor: Color(color),
      backgroundImage: imageUrl == null ? null : NetworkImage(imageUrl),
      onBackgroundImageError: imageUrl == null ? null : (_, __) {},
      child: imageUrl != null
          ? null
          : Text(
        initials,
        style: TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w700,
              fontSize: radius * 0.7,
            ),
          ),
    );
  }
}

void showSnack(BuildContext context, String message, {bool error = false}) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(tr(message)),
      backgroundColor: error ? HamnaColors.red : HamnaColors.navyMid,
    ),
  );
}

Future<bool?> showConfirm(BuildContext context, String title, String body) {
  return showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(tr(title)),
      content: Text(tr(body)),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: Text(tr('Cancel')),
        ),
        ElevatedButton(
          onPressed: () => Navigator.pop(ctx, true),
          child: Text(tr('Confirm')),
        ),
      ],
    ),
  );
}

String timeAgo(DateTime t) {
  final diff = DateTime.now().difference(t);
  if (diff.inMinutes < 1) return 'just now';
  if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
  if (diff.inHours < 24) return '${diff.inHours}h ago';
  return '${diff.inDays}d ago';
}

String fmtDate(DateTime t) => '${t.day}/${t.month}/${t.year}';
String fmtTime(DateTime t) {
  final h = t.hour % 12 == 0 ? 12 : t.hour % 12;
  final ap = t.hour >= 12 ? 'PM' : 'AM';
  return '$h:${t.minute.toString().padLeft(2, '0')} $ap';
}

String money(double v) => '\$${v.toStringAsFixed(2)}';

/// Tappable menu row used by Teacher/Student portals.
class MenuTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? subtitle;
  final VoidCallback onTap;
  const MenuTile({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    required this.onTap,
  });
  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: Container(
          padding: const EdgeInsets.all(9),
          decoration: const BoxDecoration(
            color: HamnaColors.greenSoft,
            shape: BoxShape.circle,
          ),
          child: Icon(icon, color: HamnaColors.navyMid, size: 20),
        ),
        title: Text(tr(title), style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: subtitle == null ? null : Text(tr(subtitle!)),
        trailing: const Icon(Icons.chevron_right),
        onTap: onTap,
      ),
    );
  }
}

void pushScreen(BuildContext context, Widget screen) {
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => screen));
}
