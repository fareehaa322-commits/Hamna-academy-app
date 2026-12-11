// $5 document resubmission gate in the UI. The database trigger is
// the real enforcement; this only explains and collects the fee
// before an upload that the backend would otherwise reject.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../localization.dart';
import '../teacher_documents.dart';
import 'common.dart';

/// True when the submission may go ahead (free, already paid, or the
/// fee was just paid and server-verified). False = stop, nothing
/// uploaded.
Future<bool> ensureDocumentFeePaid(
  BuildContext context,
  TeacherDocumentKind kind,
) async {
  final state = AppState.instance;
  final status = await state.documentSubmissionStatus(kind);
  // No backend session: the queued path uploads later and the
  // database gate applies then. Status unknown must not invent a fee.
  if (status?['locked'] == true || status?['approved'] == true) {
    if (context.mounted) {
      showSnack(context, approvedDocumentLockedMessage, error: true);
    }
    return false;
  }
  if (status == null || status['requires_payment'] != true) return true;
  if (!context.mounted) return false;
  final pay = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(tr('Document fee — \$5')),
      content: Text(
        tr(
          'The first 2 submissions of each document are free. You have '
          'already submitted ${kind.label} ${status['submissions']} '
          'times, so this submission needs a \$5 payment.',
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: Text(tr('Cancel')),
        ),
        ElevatedButton(
          onPressed: () => Navigator.pop(ctx, true),
          child: Text(tr('Pay \$5')),
        ),
      ],
    ),
  );
  if (pay != true) return false;
  final error = await state.payDocumentResubmissionFee(kind);
  if (error != null) {
    if (context.mounted) showSnack(context, error, error: true);
    return false;
  }
  return true;
}
