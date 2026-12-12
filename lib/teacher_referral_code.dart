// Name-based teacher referral codes (user rule 2026-12-12): the code a
// teacher shares should look like their name, not a big/long random
// code. New codes only — a code already assigned (the earlier
// 2-letters + 4-digits app code, or anything else the backend holds)
// is never regenerated here, so students who already have it and the
// attributions recorded against it keep working.
//
// Format: 4–6 characters, uppercase A–Z plus a small number only when
// the name itself is already taken (BILAL, then BILAL2, BILAL3 …).
// Built from the NAME alone: no phone, no email, no account id ever
// goes into a code. Titles and the very common Muhammad/Mohammad are
// skipped when another name follows, so "Hafiz Muhammad Bilal" gets
// BILAL, not HAFIZ. The backend function of the same rule
// (supabase 20261212006500_teacher_referral_codes.sql) is authoritative
// for uniqueness across teachers AND students; this local version only
// avoids codes already known on this phone.

const _titles = {
  'HAFIZ',
  'HAFIZA',
  'QARI',
  'QARIA',
  'MAULANA',
  'MOLANA',
  'MUFTI',
  'SHEIKH',
  'SHAIKH',
  'SHAYKH',
  'USTADH',
  'USTADHA',
  'USTAZ',
  'USTAZA',
  'MR',
  'MRS',
  'MISS',
  'MS',
  'DR',
  'PROF',
};

const _commonFirst = {
  'MUHAMMAD',
  'MOHAMMAD',
  'MOHAMMED',
  'MUHAMMED',
  'MOHAMED',
  'MD',
  'M',
};

/// The name part of a new teacher code: 4–6 uppercase letters.
/// A name with no Latin letters at all (e.g. written only in Arabic
/// script) falls back to HAMNA, numbered on collision like any other.
String teacherReferralNameBase(String name) {
  final tokens = RegExp(
    r'[A-Z]+',
  ).allMatches(name.toUpperCase()).map((m) => m.group(0)!).toList();
  if (tokens.isEmpty) return 'HAMNA';
  var index = tokens.indexWhere(
    (t) => !_titles.contains(t) && !_commonFirst.contains(t),
  );
  if (index < 0) index = tokens.indexWhere((t) => !_titles.contains(t));
  if (index < 0) index = 0;
  var base = tokens[index];
  // Very short name (Ali, Ana): borrow just enough of the following
  // name to reach the 4-character minimum the backend accepts
  // (Ali Khan -> ALIK), never the whole second name.
  for (var i = index + 1; base.length < 4 && i < tokens.length; i++) {
    base += tokens[i];
  }
  if (base.length < 4) base = '${base}HAMNA';
  // A short name padded from what follows stops at 4; a name that was
  // already long enough keeps its own length, capped at 6.
  if (tokens[index].length < 4) return base.substring(0, 4);
  return base.length > 6 ? base.substring(0, 6) : base;
}

/// A new name-based teacher code that [isTaken] says is free: the name
/// itself first, then the name + 2, 3, 4 … (the name part is trimmed
/// only as far as needed to keep the whole code within 6 characters).
String nameBasedTeacherReferralCode(
  String name, {
  required bool Function(String code) isTaken,
}) {
  final base = teacherReferralNameBase(name);
  if (!isTaken(base)) return base;
  for (var n = 2; ; n++) {
    final suffix = '$n';
    final keep = 6 - suffix.length;
    final candidate =
        '${base.length > keep ? base.substring(0, keep) : base}$suffix';
    if (!isTaken(candidate)) return candidate;
  }
}
