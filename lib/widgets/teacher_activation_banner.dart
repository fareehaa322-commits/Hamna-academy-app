// Global teacher-only activation banner, shown below the app bar on
// every home tab. Students never see it. Documents, profile, support,
// payments, subscriptions, points and Zoom stay available in every
// state; only student requests and teacher-student chat wait for an
// approved, active account.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../localization.dart';
import '../models.dart';
import '../screens/teacher_documents_screen.dart';
import '../teacher_activation.dart';
import '../teacher_documents.dart';
import '../theme.dart';
import 'common.dart';

class TeacherActivationBanner extends StatelessWidget {
  const TeacherActivationBanner({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return const SizedBox.shrink();
        }
        final profile = state.teachers
            .where((t) => t.userId == me.id)
            .firstOrNull;
        final activation = state.teacherActivationStateFor(me.id);
        if (profile == null || activation == null) {
          return const SizedBox.shrink();
        }

        final active = activation == TeacherActivationState.active;
        final summary = state.documentsSummaryFor(me.id);
        final records = state.teacherDocumentsFor(me.id);
        final tick = state.blueTickDisplayFor(me.id);
        final color = switch (activation) {
          TeacherActivationState.active => HamnaColors.green,
          TeacherActivationState.documentsIncomplete ||
          TeacherActivationState.waiting => HamnaColors.amber,
          TeacherActivationState.correctionNeeded ||
          TeacherActivationState.notActive => HamnaColors.red,
        };
        final dark = Theme.of(context).brightness == Brightness.dark;
        final background = dark
            ? color.withValues(alpha: 0.20)
            : switch (activation) {
                TeacherActivationState.active => HamnaColors.greenSoft,
                TeacherActivationState.documentsIncomplete ||
                TeacherActivationState.waiting => HamnaColors.amberSoft,
                TeacherActivationState.correctionNeeded ||
                TeacherActivationState.notActive => HamnaColors.redSoft,
              };
        final stateTitle = switch (activation) {
          TeacherActivationState.active => null,
          TeacherActivationState.documentsIncomplete => kDocumentsIncomplete,
          TeacherActivationState.waiting => kTeacherWaitingTitle,
          TeacherActivationState.correctionNeeded => kCorrectionNeeded,
          TeacherActivationState.notActive => kAccountNotActive,
        };

        return Container(
          key: const Key('teacher-activation-banner'),
          width: double.infinity,
          constraints: const BoxConstraints(maxHeight: 230),
          decoration: BoxDecoration(
            color: background,
            border: Border(
              bottom: BorderSide(color: color.withValues(alpha: 0.35)),
            ),
          ),
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(14, 9, 14, 9),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  active
                      ? Icons.verified_user_outlined
                      : Icons.hourglass_top_outlined,
                  color: color,
                  size: 21,
                ),
                const SizedBox(width: 9),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              tr(
                                active ? kAccountApproved : kAccountNotApproved,
                              ),
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          if (tick == BlueTickDisplay.granted)
                            const BlueTick(size: 19),
                        ],
                      ),
                      if (stateTitle != null)
                        Text(
                          tr(stateTitle),
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      if (active) ...[
                        Text(tr(kTeacherAccountActiveBody)),
                        if (!profile.isLive)
                          Text(tr(kTeacherProfileVisibilityOff)),
                      ] else if (activation ==
                          TeacherActivationState.documentsIncomplete)
                        Text(tr(kDocumentsIncompleteBody))
                      else if (activation == TeacherActivationState.waiting)
                        Text(tr(kTeacherWaitingBody))
                      else if (activation ==
                          TeacherActivationState.correctionNeeded) ...[
                        if (summary.rejected.isEmpty)
                          Text(tr(kCorrectDocumentsAgain))
                        else
                          for (final kind in summary.rejected)
                            Text(
                              '${tr(kind.label)}: '
                              '${(records[kind]?.rejectionReason ?? '').trim().isEmpty ? tr(kCorrectDocumentAgain) : records[kind]!.rejectionReason!.trim()}',
                            ),
                        Text(tr(kRequestsChatAfterApproval)),
                      ] else
                        Text(tr(kTeacherAccountNotActiveBody)),
                      Text(
                        '${tr('Blue Tick status')}: ${tr(tick.label)}',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      if ((tick == BlueTickDisplay.removed ||
                              tick == BlueTickDisplay.notGranted) &&
                          (state.blueTickReason ?? '').isNotEmpty)
                        Text('${tr(kReason)}: ${state.blueTickReason}'),
                      if (!active &&
                          activation != TeacherActivationState.notActive)
                        Align(
                          alignment: AlignmentDirectional.centerStart,
                          child: TextButton.icon(
                            key: const Key('teacher-activation-documents'),
                            style: TextButton.styleFrom(
                              visualDensity: VisualDensity.compact,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 4,
                              ),
                            ),
                            onPressed: () => pushScreen(
                              context,
                              const TeacherDocumentsScreen(),
                            ),
                            icon: const Icon(Icons.folder_open_outlined),
                            label: Text(tr('My Documents')),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
