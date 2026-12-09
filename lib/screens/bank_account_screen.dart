// Teacher bank account details (FINAL spec section 10).
// Bank accounts only. Account number is always shown masked; changing
// details requires re-verification (done from the web portals).
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../bank_directory.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

/// True when the bank account title plausibly matches the teacher /
/// ID-card name (case/punctuation-insensitive; extra middle names or
/// initials tolerated). A false result only warns — final matching
/// is checked during verification, minor spelling differences are
/// not hard-blocked in the app.
bool bankTitleMatchesName(String accountTitle, String teacherName) {
  Set<String> tokens(String v) => v
      .toLowerCase()
      .replaceAll(RegExp(r'[^a-z ]'), ' ')
      .split(' ')
      .where((t) => t.length > 1)
      .toSet();
  final a = tokens(accountTitle);
  final b = tokens(teacherName);
  if (a.isEmpty || b.isEmpty) return true;
  final shared = a.intersection(b).length;
  // Match when most name parts are shared (allows an extra middle
  // name or a missing one).
  return shared >= 1 && shared * 2 >= b.length;
}

class BankAccountScreen extends StatefulWidget {
  const BankAccountScreen({super.key});
  @override
  State<BankAccountScreen> createState() => _BankAccountScreenState();
}

class _BankAccountScreenState extends State<BankAccountScreen> {
  final _bankOther = TextEditingController();
  final _holder = TextEditingController();
  final _number = TextEditingController();
  final _code = TextEditingController();
  String _countryName = 'Pakistan';
  String _bankName = kBankCountries.first.banks.first;
  bool _loaded = false;

  BankCountry get _country => bankCountryByName(_countryName);
  String get _effectiveBank =>
      _bankName == kOtherBank ? _bankOther.text.trim() : _bankName;

  @override
  void dispose() {
    for (final c in [_bankOther, _holder, _number, _code]) {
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
          _countryName = bankCountryByName(bank.bankCountry).name;
          if (_country.banks.contains(bank.bankName)) {
            _bankName = bank.bankName;
          } else {
            _bankName = kOtherBank;
            _bankOther.text = bank.bankName;
          }
          _holder.text = bank.accountHolderName;
          _code.text = bank.swiftBic;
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
                          '${bank.swiftBic.isEmpty ? '' : ' • ${bank.swiftBic}'}\n'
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
                const SizedBox(height: 12),
                const Card(
                  color: HamnaColors.amberSoft,
                  child: ListTile(
                    leading: Icon(Icons.badge_outlined,
                        color: HamnaColors.amber),
                    title: Text(
                        'Bank account title must match your ID card name',
                        style: TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: Text(
                        'The account must be in your own name — the same '
                        'name as on your ID card. If the account title '
                        'does not match, approval and payout will not '
                        'be done.'),
                  ),
                ),
                const SizedBox(height: 14),
                DropdownButtonFormField<String>(
                  key: const ValueKey('bank-country'),
                  initialValue: _countryName,
                  decoration:
                      const InputDecoration(labelText: 'Bank Country'),
                  items: [
                    for (final c in kBankCountries)
                      DropdownMenuItem(value: c.name, child: Text(c.name)),
                  ],
                  onChanged: (v) {
                    if (v == null) return;
                    setState(() {
                      _countryName = v;
                      _bankName = _country.banks.first;
                      _code.clear();
                    });
                  },
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  key: ValueKey('bank-name-$_countryName'),
                  initialValue: _bankName,
                  decoration: InputDecoration(
                      labelText: 'Bank Name ($_countryName)'),
                  items: [
                    for (final b in _country.banks)
                      DropdownMenuItem(value: b, child: Text(b)),
                  ],
                  onChanged: (v) {
                    if (v != null) setState(() => _bankName = v);
                  },
                ),
                if (_bankName == kOtherBank) ...[
                  const SizedBox(height: 12),
                  TextField(
                      controller: _bankOther,
                      decoration: const InputDecoration(
                          labelText: 'Write your bank name')),
                ],
                const SizedBox(height: 12),
                TextField(
                    controller: _holder,
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(
                        labelText: 'Account Holder Name (as on ID card)')),
                if (_holder.text.trim().isNotEmpty &&
                    !bankTitleMatchesName(_holder.text, me.name))
                  const Padding(
                    padding: EdgeInsets.only(top: 8),
                    child: Text(
                      'Warning: this account title does not look like '
                      'your ID card name. Payout/approval will not be '
                      'done if the names do not match.',
                      style: TextStyle(
                          color: HamnaColors.amber,
                          fontWeight: FontWeight.w700),
                    ),
                  ),
                const SizedBox(height: 12),
                TextField(
                    controller: _number,
                    decoration: InputDecoration(
                        labelText: _country.accountLabel,
                        helperText:
                            'Enter the full number to save or change it. It is only ever shown masked.')),
                if (_country.codeLabel.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  TextField(
                      controller: _code,
                      decoration:
                          InputDecoration(labelText: _country.codeLabel)),
                ],
                const SizedBox(height: 18),
                GoldButton(
                  label: bank == null ? 'Add bank account' : 'Change bank account',
                  icon: Icons.save_outlined,
                  onPressed: () async {
                    if (_effectiveBank.isEmpty ||
                        _holder.text.trim().isEmpty ||
                        _number.text.trim().length < 6 ||
                        (_country.codeRequired &&
                            _code.text.trim().isEmpty)) {
                      showSnack(context,
                          'Please fill country, bank, holder, ${_country.accountLabel}'
                          '${_country.codeRequired ? ' and ${_country.codeLabel}' : ''}.',
                          error: true);
                      return;
                    }
                    if (!bankTitleMatchesName(_holder.text, me.name)) {
                      final ok = await showConfirm(
                          context,
                          'Name does not match',
                          'The bank account title must match your ID card '
                              'name, otherwise approval and payout will '
                              'not be done. Save anyway?');
                      if (ok != true || !context.mounted) return;
                    }
                    final saved = state.saveBankAccount(
                      teacherId: me.id,
                      bankName: _effectiveBank,
                      accountHolderName: _holder.text.trim(),
                      accountNumber: _number.text.trim(),
                      bankCountry: _countryName,
                      // Branch/routing code (IFSC, sort code, ABA, BSB…)
                      // is stored in the existing swift_bic column with
                      // its label, so it reaches the backend unchanged.
                      swiftBic: _code.text.trim().isEmpty
                          ? ''
                          : '${_country.codeLabel}: ${_code.text.trim()}',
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
