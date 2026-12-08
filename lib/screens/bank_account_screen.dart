// Teacher bank account details (FINAL spec section 10).
// Bank accounts only. Account number is always shown masked; changing
// details requires re-verification (done from the web portals).
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class BankAccountScreen extends StatefulWidget {
  const BankAccountScreen({super.key});
  @override
  State<BankAccountScreen> createState() => _BankAccountScreenState();
}

class _BankAccountScreenState extends State<BankAccountScreen> {
  final _bank = TextEditingController();
  final _holder = TextEditingController();
  final _number = TextEditingController();
  final _country = TextEditingController();
  final _swift = TextEditingController();
  bool _loaded = false;

  @override
  void dispose() {
    for (final c in [_bank, _holder, _number, _country, _swift]) {
      c.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return const Scaffold(
              body: Center(child: Text('Teacher account required.')));
        }
        final bank = state.bankAccountFor(me.id);
        if (!_loaded && bank != null) {
          _bank.text = bank.bankName;
          _holder.text = bank.accountHolderName;
          _country.text = bank.bankCountry;
          _swift.text = bank.swiftBic;
          _loaded = true;
        }
        return Scaffold(
          appBar: AppBar(title: const Text('Bank Account Details')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (bank != null)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.account_balance,
                          color: HamnaColors.navy),
                      title: Text('${bank.bankName} • ${bank.maskedAccountNumber}',
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text(
                          '${bank.accountHolderName} • ${bank.bankCountry}'
                          '${bank.swiftBic.isEmpty ? '' : ' • SWIFT/BIC ${bank.swiftBic}'}\n'
                          'Verification: ${verificationStatusLabel(bank.verificationStatus)}'),
                      trailing: chip(
                          bank.verificationStatus == VerificationStatus.verified
                              ? 'Verified'
                              : 'Pending'),
                    ),
                  )
                else
                  const Card(
                    child: ListTile(
                      leading: Icon(Icons.account_balance_outlined),
                      title: Text('No bank account added yet'),
                      subtitle:
                          Text('Add your bank account to receive withdrawals.'),
                    ),
                  ),
                const SectionTitle(title: 'Add / change bank account'),
                const Text(
                  'Withdrawals are paid to bank accounts only. Your account '
                  'number is shown masked. Changed details must be verified '
                  'again before withdrawals.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 14),
                TextField(
                    controller: _bank,
                    decoration: const InputDecoration(labelText: 'Bank Name')),
                const SizedBox(height: 12),
                TextField(
                    controller: _holder,
                    decoration:
                        const InputDecoration(labelText: 'Account Holder Name')),
                const SizedBox(height: 12),
                TextField(
                    controller: _number,
                    decoration: const InputDecoration(
                        labelText: 'Account Number / IBAN',
                        helperText:
                            'Enter the full number to save or change it. It is only ever shown masked.')),
                const SizedBox(height: 12),
                TextField(
                    controller: _country,
                    decoration:
                        const InputDecoration(labelText: 'Bank Country')),
                const SizedBox(height: 12),
                TextField(
                    controller: _swift,
                    decoration: const InputDecoration(
                        labelText: 'SWIFT / BIC Code (if applicable)')),
                const SizedBox(height: 18),
                GoldButton(
                  label: bank == null ? 'Add bank account' : 'Change bank account',
                  icon: Icons.save_outlined,
                  onPressed: () {
                    if (_bank.text.trim().isEmpty ||
                        _holder.text.trim().isEmpty ||
                        _number.text.trim().length < 6 ||
                        _country.text.trim().isEmpty) {
                      showSnack(context,
                          'Please fill bank name, holder, account number/IBAN and country.',
                          error: true);
                      return;
                    }
                    final saved = state.saveBankAccount(
                      teacherId: me.id,
                      bankName: _bank.text.trim(),
                      accountHolderName: _holder.text.trim(),
                      accountNumber: _number.text.trim(),
                      bankCountry: _country.text.trim(),
                      swiftBic: _swift.text.trim(),
                    );
                    _number.clear();
                    showSnack(context,
                        'Bank account ${saved.maskedAccountNumber} saved — pending verification.');
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
