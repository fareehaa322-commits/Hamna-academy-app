// Teacher duty hours: set availability per weekday. Saved to
// teacher_availability and shown on the teacher profile.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class TeacherDutyScreen extends StatefulWidget {
  const TeacherDutyScreen({super.key});

  @override
  State<TeacherDutyScreen> createState() => _TeacherDutyScreenState();
}

class _DayDuty {
  bool enabled;
  TimeOfDay start;
  TimeOfDay end;
  _DayDuty(this.enabled, this.start, this.end);
}

class _TeacherDutyScreenState extends State<TeacherDutyScreen> {
  // Index 0=Sunday … 6=Saturday (backend convention).
  late final List<_DayDuty> _days;

  @override
  void initState() {
    super.initState();
    final me = AppState.instance.currentUser;
    final slots = me == null
        ? const <TeacherDutySlot>[]
        : AppState.instance.teacherByUserId(me.id).dutySlots;
    _days = List.generate(7, (weekday) {
      final slot = slots.where((s) => s.weekday == weekday).firstOrNull;
      if (slot == null) {
        return _DayDuty(
          false,
          const TimeOfDay(hour: 16, minute: 0),
          const TimeOfDay(hour: 18, minute: 0),
        );
      }
      return _DayDuty(
        true,
        TimeOfDay(hour: slot.startMinutes ~/ 60, minute: slot.startMinutes % 60),
        TimeOfDay(hour: slot.endMinutes ~/ 60, minute: slot.endMinutes % 60),
      );
    });
  }

  Future<void> _pickTime(int weekday, bool isStart) async {
    final day = _days[weekday];
    final picked = await showTimePicker(
      context: context,
      initialTime: isStart ? day.start : day.end,
    );
    if (picked == null) return;
    setState(() {
      if (isStart) {
        day.start = picked;
      } else {
        day.end = picked;
      }
    });
  }

  void _save() {
    final me = AppState.instance.currentUser;
    if (me == null) return;
    final slots = <TeacherDutySlot>[];
    for (var weekday = 0; weekday < 7; weekday++) {
      final day = _days[weekday];
      if (!day.enabled) continue;
      final start = day.start.hour * 60 + day.start.minute;
      final end = day.end.hour * 60 + day.end.minute;
      if (end <= start) {
        showSnack(
          context,
          '${kWeekdayLabels[weekday]}: end time must be after start time.',
          error: true,
        );
        return;
      }
      slots.add(
        TeacherDutySlot(
          weekday: weekday,
          startMinutes: start,
          endMinutes: end,
          timezone: me.timezone,
        ),
      );
    }
    AppState.instance.setTeacherDuty(me.id, slots);
    showSnack(
      context,
      slots.isEmpty
          ? 'Duty hours cleared.'
          : 'Duty hours saved. They now show on your profile.',
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final me = AppState.instance.currentUser;
    return Scaffold(
      appBar: AppBar(title: Text(tr('My Duty Hours'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Set the hours you are on duty each day'
              '${me == null ? '' : ' (${me.timezone})'}. '
              'Students see these hours on your profile.',
              style: const TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 12),
            for (var weekday = 0; weekday < 7; weekday++)
              Card(
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          kWeekdayLabels[weekday],
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                      if (_days[weekday].enabled) ...[
                        TextButton(
                          onPressed: () => _pickTime(weekday, true),
                          child: Text(_days[weekday].start.format(context)),
                        ),
                        Text(tr('–')),
                        TextButton(
                          onPressed: () => _pickTime(weekday, false),
                          child: Text(_days[weekday].end.format(context)),
                        ),
                      ],
                      Switch(
                        value: _days[weekday].enabled,
                        onChanged: (v) =>
                            setState(() => _days[weekday].enabled = v),
                      ),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 16),
            GoldButton(
              label: tr('Save duty hours'),
              icon: Icons.schedule,
              onPressed: _save,
            ),
          ],
        ),
      ),
    );
  }
}
