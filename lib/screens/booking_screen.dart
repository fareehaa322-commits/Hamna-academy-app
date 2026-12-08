// Free-trial booking: course, date (next 7 days) and time slot.
// Creates a TrialBooking via AppState.bookTrial and shows the auto-created
// Zoom link. Duplicate bookings for the same teacher + slot are blocked.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

const _timeSlots = ['4:00 PM', '5:00 PM', '6:00 PM'];

int _slotHour(String slot) {
  // Slots are PM times in the demo.
  return int.parse(slot.split(':').first) + 12;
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
  String _slot = _timeSlots.first;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _course =
        AppState.instance.teacherByUserId(widget.teacherUserId).courses.first;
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
      showSnack(context,
          'Only students can book a free trial (demo). Sign in as a student.',
          error: true);
      return;
    }
    final hour = _slotHour(_slot);
    final dateTime = DateTime(_date.year, _date.month, _date.day, hour, 0);
    if (dateTime.isBefore(DateTime.now())) {
      showSnack(context, 'Please pick a future date and time.', error: true);
      return;
    }
    // No duplicate meetings for the same teacher + slot.
    final duplicate = state.trials.any((t) =>
        t.teacherId == widget.teacherUserId &&
        t.dateTime.isAtSameMomentAs(dateTime) &&
        t.status != BookingStatus.cancelled);
    if (duplicate) {
      showSnack(
          context,
          'That slot is already booked with this teacher. Please pick another time.',
          error: true);
      return;
    }
    setState(() => _busy = true);
    final bookingId = 'tr_${DateTime.now().millisecondsSinceEpoch}';
    state.bookTrial(TrialBooking(
      id: bookingId,
      studentId: me.id,
      teacherId: widget.teacherUserId,
      course: _course,
      dateTime: dateTime,
    ));
    setState(() => _busy = false);
    if (!mounted) return;
    // Read back the auto-created Zoom class session.
    final created = state.classes.where(
        (c) => c.id == 'cls_trial_$bookingId').toList();
    final zoomLink =
        created.isEmpty ? 'Zoom link will be shared soon.' : created.first.zoomLink;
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
            Text('Time: $_slot'),
            const SizedBox(height: 12),
            const Text('Your Zoom link (demo):',
                style: TextStyle(fontWeight: FontWeight.w700)),
            SelectableText(zoomLink,
                style: const TextStyle(color: HamnaColors.navy)),
          ],
        ),
        actions: [
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.pop(context);
            },
            child: const Text('Done'),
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
    return Scaffold(
      appBar: AppBar(title: const Text('Book Free Trial')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              child: ListTile(
                leading: AvatarCircle(
                    name: teacherUser.name, color: teacherUser.avatarColor),
                title: Text(teacherUser.name,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(
                    'Free 30-minute trial class • ${teacher.courses.join(', ')}'),
              ),
            ),
            const SectionTitle(title: 'Course'),
            DropdownButtonFormField<String>(
              initialValue: _course,
              decoration: const InputDecoration(
                  labelText: 'Course / Subject (Quran & other subjects)'),
              // SPEC v2: classes are NOT Quran-only — every course is
              // offered here, with its category (Quran / General) shown.
              items: kAllCourses
                  .map((c) => DropdownMenuItem(
                      value: c,
                      child: Text('$c (${courseCategoryLabel(c)})')))
                  .toList(),
              onChanged: (v) {
                if (v != null) setState(() => _course = v);
              },
            ),
            const SectionTitle(title: 'Date (next 7 days)'),
            OutlinedButton.icon(
              onPressed: _pickDate,
              icon: const Icon(Icons.calendar_today),
              label: Text(fmtDate(_date)),
            ),
            const SectionTitle(title: 'Time slot'),
            Wrap(
              spacing: 8,
              children: _timeSlots.map((s) {
                return ChoiceChip(
                  label: Text(s),
                  selected: _slot == s,
                  onSelected: (_) => setState(() => _slot = s),
                );
              }).toList(),
            ),
            const SizedBox(height: 8),
            const Text(
              'Teacher timings:',
              style: TextStyle(color: HamnaColors.textMuted),
            ),
            ...teacher.timings.map((t) => Text(
                  '• $t',
                  style: const TextStyle(color: HamnaColors.textMuted),
                )),
            const SizedBox(height: 24),
            GoldButton(
              label: _busy ? 'Booking…' : 'Confirm Free Trial',
              icon: Icons.check_circle,
              onPressed: _busy ? null : _book,
            ),
          ],
        ),
      ),
    );
  }
}
