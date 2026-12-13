// Test-only fixture. The app itself has NO seed/demo data; tests build
// their own records through the real registration/state APIs.
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/models.dart';

AppState buildFixture() {
  final state = AppState.instance;
  state.resetForTest();
  state.settings = AppSettings();
  state.commission = CommissionSettings();

  state.registerTeacher(
    AppUser(
      id: 't1', name: 'Teacher One', email: 'teacher1@test.dev',
      password: 'teacher123', role: Role.teacher, country: 'Pakistan',
      timezone: 'Asia/Karachi', avatarColor: 0xFF0B1F3A,
      accountStatus: 'active',
      emailVerified: true, phoneNumber: '+92 3001234567', gender: 'Male',
    ),
    TeacherProfile(
      userId: 't1', bio: 'Quran teacher', qualifications: ['Hafiz'],
      certificates: [], experienceYears: 8,
      courses: ['Quran with Tajweed', 'Mathematics'], monthlyFee: 40,
      timings: ['Mon-Fri 4-6 PM'], status: TeacherStatus.approved,
      isLive: true,
      rating: 0, reviewsCount: 0, referralCode: 'HAMNA-T1',
      languages: ['English', 'Urdu'], skills: ['Tajweed'],
      identityVerificationStatus: VerificationStatus.verified,
    ),
  );
  state.registerTeacher(
    AppUser(
      id: 't2', name: 'Teacher Two', email: 'teacher2@test.dev',
      password: 'teacher123', role: Role.teacher, country: 'Egypt',
      timezone: 'Africa/Cairo', avatarColor: 0xFF0B1F3A,
      phoneNumber: '+20 1001234567', gender: 'Female',
    ),
    TeacherProfile(
      userId: 't2', bio: 'Arabic teacher', qualifications: [],
      certificates: [], experienceYears: 5, courses: ['Basic Arabic'],
      monthlyFee: 30, timings: ['Sat-Sun 10 AM'],
      status: TeacherStatus.pending, rating: 0, reviewsCount: 0,
      referralCode: 'HAMNA-T2', languages: ['Arabic', 'English'],
    ),
  );
  state.registerStudent(
    AppUser(
      id: 's1', name: 'Student One', email: 'student1@test.dev',
      password: 'student123', role: Role.student, country: 'USA',
      timezone: 'America/New_York', avatarColor: 0xFF0B1F3A,
      emailVerified: true, phoneNumber: '+1 5551234567', gender: 'Male',
    ),
    StudentProfile(
      userId: 's1', age: 10, level: 'Beginner', teacherId: 't1',
      course: 'Quran with Tajweed',
    ),
  );
  state.registerStudent(
    AppUser(
      id: 's2', name: 'Student Two', email: 'student2@test.dev',
      password: 'student123', role: Role.student, country: 'UK',
      timezone: 'Europe/London', avatarColor: 0xFF0B1F3A,
      phoneNumber: '+44 7700123456', gender: 'Female',
    ),
    StudentProfile(
      userId: 's2', age: 12, level: 'Intermediate', course: 'Hifz-ul-Quran',
    ),
  );

  state.classes.add(ClassSession(
    id: 'cls1', teacherId: 't1', studentId: 's1',
    course: 'Quran with Tajweed',
    dateTime: DateTime.now().add(const Duration(hours: 2)),
    timezone: 'Asia/Karachi', zoomLink: zoomJoinLink('123456789'),
    zoomMeetingId: '123456789',
  ));
  state.conversations.add(Conversation(
    id: 'cv1', participantIds: ['t1', 's1'],
    title: 'Teacher One', kind: 'teacher-student',
  ));
  state.saveCard(const SavedCard(
    id: 'card1', ownerUserId: 's1', stripePaymentMethodId: 'pm_test_1',
    brand: 'Visa', last4: '4242', expiryMonth: 8, expiryYear: 2028,
    cardholderName: 'Student One', country: 'US',
  ));
  state.bankAccounts.add(BankAccount(
    id: 'bank1', teacherId: 't1', bankName: 'Test Bank',
    accountHolderName: 'Teacher One', accountNumber: 'PK00TEST12344321',
    bankCountry: 'Pakistan', verificationStatus: VerificationStatus.verified,
  ));
  state.logout();
  state.disablePersistenceForTest();
  return state;
}
