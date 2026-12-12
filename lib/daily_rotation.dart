// Deterministic daily rotation of real profile lists.
//
// The same list keeps the same order all day (so the UI does not jump
// around while scrolling), but a different calendar day produces a
// different order, so the profiles shown first are not the same every
// day. No profiles are added, removed or invented — only reordered.

/// Stable FNV-1a hash (Dart's String.hashCode is not guaranteed stable
/// across runs/platforms, so it must not drive a daily order).
int dailyRotationHash(String value) {
  var hash = 0x811c9dc5;
  for (final unit in value.codeUnits) {
    hash ^= unit;
    hash = (hash * 0x01000193) & 0xFFFFFFFF;
  }
  return hash;
}

String dailyRotationDayKey(DateTime date) =>
    '${date.year}-${date.month.toString().padLeft(2, '0')}-'
    '${date.day.toString().padLeft(2, '0')}';

/// [items] reordered for [date] (default: today, local time).
/// [idOf] must return a stable unique id per item. Ties fall back to
/// the id, so the order is fully deterministic.
List<T> dailyRotated<T>(
  List<T> items,
  String Function(T item) idOf, {
  DateTime? date,
}) {
  if (items.length < 2) return List<T>.of(items);
  final day = dailyRotationDayKey(date ?? DateTime.now());
  final keyed =
      [
        for (final item in items)
          (
            item: item,
            id: idOf(item),
            hash: dailyRotationHash('$day|${idOf(item)}'),
          ),
      ]..sort((a, b) {
        final byHash = a.hash.compareTo(b.hash);
        return byHash != 0 ? byHash : a.id.compareTo(b.id);
      });
  return [for (final k in keyed) k.item];
}
