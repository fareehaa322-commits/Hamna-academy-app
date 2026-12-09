// Free-trial booking: course, date (next 7 days) and time slot.
// Creates a TrialBooking via AppState.bookTrial and shows the auto-created
// Zoom link. Duplicate bookings for the same teacher + slot are blocked.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'fee_payment_screen.dart';

const _timeSlots = [
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '4:00 PM',
  '5:00 PM',
  '6:00 PM',
];

int _slotHour(String slot) {
  // Trial slots (student local time).
  final h = int.parse(slot.split(':').first);
  if (slot.endsWith('AM')) return h == 12 ? 0 : h;
  return h == 12 ? 12 : h + 12;
}

class BookingScreen extends StatefulWidget {
  final String teacherUserId;
  const BookingScreen({super.key, required this.teacherUserId});

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  late String _course;
  DateTime _date = DateTime.now().add(const Duration(days: 1));
  String _slot = '10:00 AM';
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _course = AppState.instance
        .teacherByUserId(widget.teacherUserId)
        .courses
        .first;
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: now,
      lastDate: now.add(const Duration(days: 7)),
    );
    if (picked != null) setState(() => _date = picked);
  }

  void _book() {
    final state = AppState.instance;
    final me = state.currentUser;
    if (me == null || me.role != Role.student) {
      showSnack(
        context,
        'Only students can book a free trial. Sign in as a student.',
        error: true,
      );
      return;
    }
    final hour = _slotHour(_slot);
    final dateTime = DateTime(_date.year, _date.month, _date.day, hour, 0);
    if (dateTime.isBefore(DateTime.now())) {
      showSnack(context, 'Please pick a future date and time.', error: true);
      return;
    }
    // No duplicate meetings for the same teacher + slot.
    final duplicate = state.trials.any(
      (t) =>
          t.teacherId == widget.teacherUserId &&
          t.dateTime.isAtSameMomentAs(dateTime) &&
          t.status != BookingStatus.cancelled,
    );
    if (duplicate) {
      showSnack(
        context,
        'That slot is already booked with this teacher. Please pick another time.',
        error: true,
      );
      return;
    }
    setState(() => _busy = true);
    final bookingId = 'tr_${DateTime.now().millisecondsSinceEpoch}';
    final code = 'TRIAL-${1000 + state.trials.length + 1}';
    final booked = state.bookTrial(
      TrialBooking(
        id: bookingId,
        studentId: me.id,
        teacherId: widget.teacherUserId,
        course: _course,
        dateTime: dateTime,
        confirmationCode: code,
      ),
    );
    if (!booked) {
      setState(() => _busy = false);
      showSnack(context, 'Only students can book a free trial.', error: true);
      return;
    }
    setState(() => _busy = false);
    if (!mounted) return;
    // Read back the auto-created Zoom class session.
    final created = state.classes
        .where((c) => c.id == 'cls_trial_$bookingId')
        .toList();
    final zoomLink = created.isEmpty
        ? 'Zoom link will be shared soon.'
        : created.first.zoomLink;
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Trial booked!'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Course: $_course'),
            Text('Teacher: ${state.userById(widget.teacherUserId).name}'),
            Text('Date: ${fmtDate(dateTime)}'),
            Text('Time: $_slot (your local time)'),
            const SizedBox(height: 12),
            Text('Status: pending confirmation'),
            Text(
              'Confirmation: $code',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            const Text(
              'Attend the trial inside the app from Live Classes. After the trial, choose a plan and pay the fee.',
            ),
            // ignore: unused_local_variable
            Text(
              'Meeting: $zoomLink',
              style: const TextStyle(
                color: HamnaColors.textMuted,
                fontSize: 12,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.pop(context);
            },
            child: const Text('Done'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              pushScreen(
                context,
                FeePaymentScreen(teacherId: widget.teacherUserId),
              );
            },
            child: const Text('Choose plan & pay fee'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = AppState.instance;
    final teacher = state.teacherByUserId(widget.teacherUserId);
    final teacherUser = state.userById(widget.teacherUserId);
    final me = state.currentUser;
    final myProfile = me != null && me.role == Role.student
        ? state.studentByUserId(me.id)
        : null;
    final days = List.generate(
      7,
      (i) => DateTime.now().add(Duration(days: i + 1)),
    );
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    Widget courseTile(String c) {
      final selected = _course == c;
      return InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => setState(() => _course = c),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          decoration: BoxDecoration(
            color: selected ? HamnaColors.greenSoft : Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: selected ? HamnaColors.navyMid : HamnaColors.cardBorder,
              width: selected ? 1.6 : 1,
            ),
          ),
          child: Row(
            children: [
              Icon(
                selected ? Icons.check_circle : Icons.menu_book_outlined,
                size: 18,
                color: HamnaColors.navyMid,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  c,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Book Free Trial')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: HamnaColors.goldSoft,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: HamnaColors.goldLight),
              ),
              child: const Row(
                children: [
                  Icon(
                    Icons.card_giftcard_outlined,
                    color: HamnaColors.gold,
                    size: 20,
                  ),
                  SizedBox(width: 8),
                  Text(
                    '1 Free Class • No Payment Needed',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Card(
              child: ListTile(
                leading: AvatarCircle(
                  name: teacherUser.name,
                  color: teacherUser.avatarColor,
                  radius: 26,
                ),
                title: Text(
                  teacherUser.name,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: Text(
                  '${teacher.courses.join(' • ')}\n'
                  '${teacherUser.country}  ★ ${teacher.rating.toStringAsFixed(1)} (${teacher.reviewsCount})',
                ),
                isThreeLine: true,
              ),
            ),
            const SectionTitle(title: 'Select Course'),
            // SPEC v2: classes are NOT Quran-only — every course is
            // offered here.
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 2.6,
              children: [for (final c in kAllCourses) courseTile(c)],
            ),
            const SectionTitle(title: 'Select Date'),
            Text(
              'Times are shown in your own country time'
              '${me == null ? '' : ' (${me.timezone})'}. '
              'Your teacher sees the same class converted to their local time.',
              style: const TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 64,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: days.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, i) {
                  final d = days[i];
                  final selected =
                      d.year == _date.year &&
                      d.month == _date.month &&
                      d.day == _date.day;
                  return InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: () => setState(() => _date = d),
                    child: Container(
                      width: 52,
                      decoration: BoxDecoration(
                        color: selected ? HamnaColors.navyMid : Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: HamnaColors.cardBorder),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            dayNames[d.weekday - 1],
                            style: TextStyle(
                              fontSize: 12,
                              color: selected
                                  ? Colors.white70
                                  : HamnaColors.textMuted,
                            ),
                          ),
                          Text(
                            '${d.day}',
                            style: TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                              color: selected
                                  ? Colors.white
                                  : HamnaColors.textDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: _pickDate,
                icon: const Icon(Icons.calendar_today_outlined, size: 18),
                label: Text('Pick another date (${fmtDate(_date)})'),
              ),
            ),
            const SectionTitle(title: 'Available Time'),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _timeSlots.map((slot) {
                return ChoiceChip(
                  label: Text(slot),
                  selected: _slot == slot,
                  onSelected: (_) => setState(() => _slot = slot),
                );
              }).toList(),
            ),
            if (teacher.timings.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(
                'Teacher timings: ${teacher.timings.join(' • ')}',
                style: const TextStyle(color: HamnaColors.textMuted),
              ),
            ],
            const SectionTitle(title: 'Your Details'),
            TextFormField(
              initialValue: me?.name ?? '',
              readOnly: true,
              decoration: const InputDecoration(labelText: 'Student Name'),
            ),
            const SizedBox(height: 12),
            TextFormField(
              initialValue: myProfile == null
                  ? ''
                  : '${myProfile.level} • ${myProfile.course}',
              readOnly: true,
              decoration: const InputDecoration(labelText: 'Age / Level'),
            ),
            const SizedBox(height: 24),
            GoldButton(
              label: _busy ? 'Booking…' : 'Confirm Free Trial Booking',
              icon: Icons.calendar_month_outlined,
              onPressed: _busy ? null : _book,
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}
