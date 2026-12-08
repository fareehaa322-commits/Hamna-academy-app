# HAMNA Academy — Screen Build Contract

Project: `~/workspace/hamna-academy/app` (Flutter 3.35.7, Dart 3.9.2).
Read these files FIRST (they already exist and define everything you may use):
- `lib/models.dart` — all data classes + enums + `kCourses`
- `lib/app_state.dart` — `AppState.instance` singleton (ChangeNotifier), all methods
- `lib/theme.dart` — `HamnaColors`, `hamnaTheme()`
- `lib/widgets/common.dart` — `GoldButton`, `StatCard`, `SectionTitle`, `chip()`, `AvatarCircle`, `showSnack()`, `showConfirm()`, `timeAgo()`, `fmtDate()`, `fmtTime()`
- `lib/data/seed.dart` — demo data (do not edit)

## Rules
- Use ONLY the APIs above. Do NOT add pub dependencies (no network, no extra packages).
- Use `AppState.instance` for all data. Wrap screens that show live data in `AnimatedBuilder(animation: AppState.instance, builder: ...)`.
- Import paths: screens live in `lib/screens/`, import models as `../models.dart`, state as `../app_state.dart`, theme as `../theme.dart`, widgets as `../widgets/common.dart`.
- Every screen: `AppBar` (navy, via theme) + `SingleChildScrollView` or `ListView`, navy/gold styling, English UI.
- No real payments, no real Zoom, no real network calls. Everything simulated via `AppState` methods.
- NEVER display phone numbers, emails, or addresses in chat screens or notifications. Display names only.
- Keep code clean, null-safe, no unused imports. Run `~/flutter/bin/flutter analyze` on the files you wrote is NOT required (coordinator will do it) — but keep code simple and correct.
- Do NOT edit `lib/main.dart` (coordinator owns it). Do NOT edit models/state/seed/theme/common.

## Helpers available on AppState (see app_state.dart for exact signatures)
- `currentUser`, `users`, `teachers`, `students`, `classes`, `trials`, `conversations`, `messages`, `notifications`, `payments`, `subscriptions`, `withdrawals`, `complaints`, `reviews`, `reportedChats`, `commission`
- `userById(id)`, `teacherByUserId(uid)`, `studentByUserId(uid)`, `childrenOf(parentId)`
- `classesForTeacher(tid)`, `classesForStudent(sid)`, `conversationsFor(uid)`, `messagesFor(convId)`, `notificationsFor(uid)`, `unreadNotifications(uid)`, `unreadCount(convId, uid)`
- `login(email, password) -> bool`, `logout()`
- `academyCut(amount, source)`, `teacherCut(amount, source)`, `teacherEarnings(tid)`, `teacherPendingPayout(tid)`, `monthlyRevenue()`, `monthlyAcademyCommission()`
- `approveTeacher(uid, bool)`, `setTeacherStatus(uid, TeacherStatus)`, `registerTeacher(user, profile)`, `connectZoom(tid, email)`, `disconnectZoom(tid)`, `demoZoomLink(id)` (top-level function)
- `bookTrial(TrialBooking)`, `confirmTrial(id)`, `subscribe(studentId, teacherId, course, fee, plan)`, `markAttendance(classId, attended, notes)`, `rescheduleClass(classId, DateTime)`, `cancelClass(classId)`
- `sendMessage(convId, senderId, text) -> PrivacyCheck` (blocked=true means do NOT send; show reason), `reportMessage(messageId, convId, by, reason)`
- `requestWithdrawal(teacherId, amount)`, `decideWithdrawal(id, bool)`, `refundPayment(paymentId)`
- `addComplaint(Complaint)`, `resolveComplaint(id)`, `assignTeacher(studentId, teacherId)`, `suspendUser(userId, bool)`, `markNotificationsRead(uid)`
- `checkPrivacy(text)` top-level function, `PrivacyCheck(blocked, reason)`
- `zoomTokens` map (teacherId -> fake token)

## Demo credentials (for login screen tap-to-fill; also show on login screen)
- Super Admin: admin@hamnaacademy.com / admin123
- Teacher: bilal@hamnaacademy.com / teacher123 (also fareeha@, rahman@, amina@, usman@ / teacher123)
- Student: ayaan@example.com / student123 (also maryam@, bilal.m@, zainab@, hassan@, fatima@, yusuf@, aisha@, ibrahim@, noor@example.com / student123)
- Parent: ahmed.raza@example.com / parent123 (also sana.malik@, omar.s@example.com / parent123)
