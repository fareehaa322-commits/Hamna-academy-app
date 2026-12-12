// One $5 fee for a complete document round (user 2026-12-12).
// The database is the real enforcement; this only explains and
// collects the fee before the final Submit when a fee is really due.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../localization.dart';
import 'common.dart';

/// True when the final Submit may go ahead (free round, open round,
/// already paid, or fee just paid and server-verified).
Future<bool> ensureDocumentRoundFeePaid(BuildContext context) async {
  final state = AppState.instance;
  final status = await state.documentRoundStatus();
  if (status == null || status['requires_payment'] != true) return true;
  if (!context.mounted) return false;
  final pay = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(tr('Document fee — \$5')),
      content: Text(
        tr(
          'The first 2 complete document submissions are free. '
          'This complete submission needs one \$5 payment for '
          'ALL documents together, not per document.',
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
  final error = await state.payDocumentRoundFee();
  if (error != null) {
    if (context.mounted) showSnack(context, error, error: true);
    return false;
  }
  return true;
}
