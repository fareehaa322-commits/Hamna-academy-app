// Country-wise bank directory for teacher payout details.
// Selecting a country shows that country's banks and the detail
// fields that country uses (IBAN / IFSC / sort code / routing /
// BSB / transit). "Other bank" always allows free text.
class BankCountry {
  final String name;
  final List<String> banks;

  /// Label for the account number field.
  final String accountLabel;

  /// Label for the branch/routing code field; empty = not used.
  final String codeLabel;
  final bool codeRequired;

  const BankCountry(
    this.name,
    this.banks, {
    required this.accountLabel,
    this.codeLabel = '',
    this.codeRequired = false,
  });
}

const String kOtherBank = 'Other bank (write name)';

const List<BankCountry> kBankCountries = [
  BankCountry('Pakistan', [
    'Meezan Bank',
    'Habib Bank (HBL)',
    'United Bank (UBL)',
    'MCB Bank',
    'Allied Bank',
    'Bank Alfalah',
    'Askari Bank',
    'Faysal Bank',
    'Habib Metropolitan Bank',
    'BankIslami',
    'JS Bank',
    'Soneri Bank',
    'Dubai Islamic Bank Pakistan',
    'Al Baraka Bank Pakistan',
    'Standard Chartered Pakistan',
    'National Bank of Pakistan (NBP)',
    'Bank of Punjab',
    'Bank of Khyber',
    'Sindh Bank',
    'Zarai Taraqiati Bank (ZTBL)',
    kOtherBank,
  ], accountLabel: 'IBAN (PK...) / Account Number'),
  BankCountry('India', [
    'State Bank of India (SBI)',
    'HDFC Bank',
    'ICICI Bank',
    'Axis Bank',
    'Kotak Mahindra Bank',
    'Punjab National Bank',
    'Bank of Baroda',
    'Canara Bank',
    'Union Bank of India',
    'IDBI Bank',
    'Yes Bank',
    'IndusInd Bank',
    'Bank of India',
    'Central Bank of India',
    kOtherBank,
  ],
      accountLabel: 'Account Number',
      codeLabel: 'IFSC Code',
      codeRequired: true),
  BankCountry('United Kingdom', [
    'Barclays',
    'HSBC UK',
    'Lloyds Bank',
    'NatWest',
    'Santander UK',
    'Halifax',
    'Nationwide',
    'Monzo',
    'Starling Bank',
    'TSB',
    'Royal Bank of Scotland',
    'Bank of Scotland',
    kOtherBank,
  ],
      accountLabel: 'Account Number (8 digits)',
      codeLabel: 'Sort Code (00-00-00)',
      codeRequired: true),
  BankCountry('United States', [
    'Chase',
    'Bank of America',
    'Wells Fargo',
    'Citibank',
    'Capital One',
    'U.S. Bank',
    'PNC Bank',
    'Truist',
    'TD Bank',
    'American Express National Bank',
    kOtherBank,
  ],
      accountLabel: 'Account Number',
      codeLabel: 'Routing Number (ABA)',
      codeRequired: true),
  BankCountry('United Arab Emirates', [
    'Emirates NBD',
    'First Abu Dhabi Bank (FAB)',
    'Abu Dhabi Commercial Bank (ADCB)',
    'Mashreq',
    'Dubai Islamic Bank',
    'Emirates Islamic',
    'RAKBANK',
    'Commercial Bank of Dubai',
    'Abu Dhabi Islamic Bank (ADIB)',
    kOtherBank,
  ], accountLabel: 'IBAN (AE...)'),
  BankCountry('Canada', [
    'RBC Royal Bank',
    'TD Canada Trust',
    'Scotiabank',
    'BMO Bank of Montreal',
    'CIBC',
    'National Bank of Canada',
    'Desjardins',
    'Tangerine',
    kOtherBank,
  ],
      accountLabel: 'Account Number',
      codeLabel: 'Transit / Branch Number',
      codeRequired: true),
  BankCountry('Australia', [
    'Commonwealth Bank',
    'Westpac',
    'NAB',
    'ANZ',
    'Bendigo Bank',
    'ING Australia',
    'Macquarie Bank',
    kOtherBank,
  ],
      accountLabel: 'Account Number',
      codeLabel: 'BSB Number',
      codeRequired: true),
  BankCountry('Bangladesh', [
    'BRAC Bank',
    'Dutch-Bangla Bank',
    'Eastern Bank',
    'Islami Bank Bangladesh',
    'Pubali Bank',
    'Sonali Bank',
    kOtherBank,
  ], accountLabel: 'Account Number', codeLabel: 'Routing Number'),
  BankCountry('Saudi Arabia', [
    'Al Rajhi Bank',
    'Saudi National Bank (SNB)',
    'Riyad Bank',
    'Alinma Bank',
    'Bank Albilad',
    kOtherBank,
  ], accountLabel: 'IBAN (SA...)'),
  BankCountry('Qatar', [
    'Qatar National Bank (QNB)',
    'Commercial Bank of Qatar',
    'Doha Bank',
    'Qatar Islamic Bank',
    'Masraf Al Rayan',
    kOtherBank,
  ], accountLabel: 'IBAN (QA...)'),
  BankCountry('Malaysia', [
    'Maybank',
    'CIMB Bank',
    'Public Bank',
    'RHB Bank',
    'Hong Leong Bank',
    kOtherBank,
  ], accountLabel: 'Account Number', codeLabel: 'SWIFT / BIC Code'),
  BankCountry('South Africa', [
    'Standard Bank',
    'FNB',
    'Absa',
    'Nedbank',
    'Capitec',
    kOtherBank,
  ], accountLabel: 'Account Number', codeLabel: 'Branch Code'),
  BankCountry('Nigeria', [
    'Access Bank',
    'GTBank',
    'First Bank of Nigeria',
    'Zenith Bank',
    'UBA',
    kOtherBank,
  ], accountLabel: 'Account Number (NUBAN)'),
  BankCountry('Other country', [kOtherBank],
      accountLabel: 'IBAN / Account Number',
      codeLabel: 'SWIFT / BIC Code'),
];

BankCountry bankCountryByName(String? name) {
  for (final c in kBankCountries) {
    if (c.name == name) return c;
  }
  return kBankCountries.first;
}
