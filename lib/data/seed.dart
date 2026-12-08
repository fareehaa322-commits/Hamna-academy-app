// HAMNA Academy — demo seed data (realistic sample data, no real people).
import '../models.dart';

class SeedBundle {
  final List<AppUser> users;
  final List<TeacherProfile> teachers;
  final List<StudentProfile> students;
  final List<ClassSession> classes;
  final List<TrialBooking> trials;
  final List<Conversation> conversations;
  final List<ChatMessage> messages;
  final List<AppNotification> notifications;
  final List<PaymentRecord> payments;
  final List<Subscription> subscriptions;
  final List<WithdrawalRequest> withdrawals;
  final List<Complaint> complaints;
  final List<Review> reviews;
  final List<ReportedChat> reportedChats;
  final List<TeacherApplication> teacherApplications;
  final List<TeacherSubscription> teacherSubscriptions;
  final List<SavedCard> savedCards;
  SeedBundle({
    required this.users,
    required this.teachers,
    required this.students,
    required this.classes,
    required this.trials,
    required this.conversations,
    required this.messages,
    required this.notifications,
    required this.payments,
    required this.subscriptions,
    required this.withdrawals,
    required this.complaints,
    required this.reviews,
    required this.reportedChats,
    required this.teacherApplications,
    required this.teacherSubscriptions,
    required this.savedCards,
  });
}

SeedBundle buildSeed() {
  final now = DateTime.now();
  DateTime d(int daysAgo, int hour, int min) {
    final base = now.subtract(Duration(days: daysAgo));
    return DateTime(base.year, base.month, base.day, hour, min);
  }

  final users = <AppUser>[
    AppUser(
        id: 'admin1',
        name: 'Hamna Admin',
        email: 'admin@hamnaacademy.com',
        password: 'admin123',
        role: Role.admin,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF0B1F3A,
        emailVerified: true),
    // HR Manager (SPEC v2)
    AppUser(
        id: 'hr1',
        name: 'Ayesha HR',
        email: 'hr@hamnaacademy.com',
        password: 'hr123',
        role: Role.hr,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF004D40,
        emailVerified: true),
    // CEO (SPEC v2)
    AppUser(
        id: 'ceo1',
        name: 'Hamna CEO',
        email: 'ceo@hamnaacademy.com',
        password: 'ceo123',
        role: Role.ceo,
        country: 'USA',
        timezone: 'America/New_York',
        avatarColor: 0xFF4A148C,
        emailVerified: true),
    // Teachers
    AppUser(
        id: 't1',
        name: 'Qari Muhammad Bilal',
        email: 'bilal@hamnaacademy.com',
        password: 'teacher123',
        role: Role.teacher,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF1B5E20,
        phoneNumber: '+92 321 5550101'),
    AppUser(
        id: 't2',
        name: 'Ustadha Fareeha Ashraf',
        email: 'fareeha@hamnaacademy.com',
        password: 'teacher123',
        role: Role.teacher,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF6A1B9A,
        phoneNumber: '+92 333 5550102'),
    AppUser(
        id: 't3',
        name: 'Qari Abdul Rahman',
        email: 'rahman@hamnaacademy.com',
        password: 'teacher123',
        role: Role.teacher,
        country: 'Egypt',
        timezone: 'Africa/Cairo',
        avatarColor: 0xFF0D47A1),
    AppUser(
        id: 't4',
        name: 'Ustadha Amina Khan',
        email: 'amina@hamnaacademy.com',
        password: 'teacher123',
        role: Role.teacher,
        country: 'United Kingdom',
        timezone: 'Europe/London',
        avatarColor: 0xFFB71C1C),
    AppUser(
        id: 't5',
        name: 'Qari Usman Tariq',
        email: 'usman@hamnaacademy.com',
        password: 'teacher123',
        role: Role.teacher,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFFE65100),
    // Parents
    AppUser(
        id: 'p1',
        name: 'Ahmed Raza',
        email: 'ahmed.raza@example.com',
        password: 'parent123',
        role: Role.parent,
        country: 'USA',
        timezone: 'America/New_York',
        avatarColor: 0xFF00695C),
    AppUser(
        id: 'p2',
        name: 'Sana Malik',
        email: 'sana.malik@example.com',
        password: 'parent123',
        role: Role.parent,
        country: 'United Kingdom',
        timezone: 'Europe/London',
        avatarColor: 0xFF4A148C),
    AppUser(
        id: 'p3',
        name: 'Omar Siddiqui',
        email: 'omar.s@example.com',
        password: 'parent123',
        role: Role.parent,
        country: 'Canada',
        timezone: 'America/Toronto',
        avatarColor: 0xFF263238),
    // Students
    AppUser(
        id: 's1',
        name: 'Ayaan Raza',
        email: 'ayaan@example.com',
        password: 'student123',
        role: Role.student,
        country: 'USA',
        timezone: 'America/New_York',
        avatarColor: 0xFF1565C0,
        phoneNumber: '+1 202 555 0101'),
    AppUser(
        id: 's2',
        name: 'Maryam Raza',
        email: 'maryam@example.com',
        password: 'student123',
        role: Role.student,
        country: 'USA',
        timezone: 'America/New_York',
        avatarColor: 0xFFAD1457),
    AppUser(
        id: 's3',
        name: 'Bilal Malik',
        email: 'bilal.m@example.com',
        password: 'student123',
        role: Role.student,
        country: 'United Kingdom',
        timezone: 'Europe/London',
        avatarColor: 0xFF2E7D32),
    AppUser(
        id: 's4',
        name: 'Zainab Malik',
        email: 'zainab@example.com',
        password: 'student123',
        role: Role.student,
        country: 'United Kingdom',
        timezone: 'Europe/London',
        avatarColor: 0xFF6D4C41),
    AppUser(
        id: 's5',
        name: 'Hassan Siddiqui',
        email: 'hassan@example.com',
        password: 'student123',
        role: Role.student,
        country: 'Canada',
        timezone: 'America/Toronto',
        avatarColor: 0xFF00838F),
    AppUser(
        id: 's6',
        name: 'Fatima Noor',
        email: 'fatima@example.com',
        password: 'student123',
        role: Role.student,
        country: 'Australia',
        timezone: 'Australia/Sydney',
        avatarColor: 0xFF5D4037),
    AppUser(
        id: 's7',
        name: 'Yusuf Ahmed',
        email: 'yusuf@example.com',
        password: 'student123',
        role: Role.student,
        country: 'USA',
        timezone: 'America/Chicago',
        avatarColor: 0xFF283593),
    AppUser(
        id: 's8',
        name: 'Aisha Khan',
        email: 'aisha@example.com',
        password: 'student123',
        role: Role.student,
        country: 'United Kingdom',
        timezone: 'Europe/London',
        avatarColor: 0xFF7B1FA2),
    AppUser(
        id: 's9',
        name: 'Ibrahim Ali',
        email: 'ibrahim@example.com',
        password: 'student123',
        role: Role.student,
        country: 'Canada',
        timezone: 'America/Vancouver',
        avatarColor: 0xFF004D40),
    AppUser(
        id: 's10',
        name: 'Noor Fatima',
        email: 'noor@example.com',
        password: 'student123',
        role: Role.student,
        country: 'Australia',
        timezone: 'Australia/Melbourne',
        avatarColor: 0xFFBF360C),
  ];

  final teachers = <TeacherProfile>[
    TeacherProfile(
      userId: 't1',
      bio:
          'Certified Hafiz-e-Quran with 10 years of teaching experience. Specialist in Hifz and Tajweed for children and adults. Patient, structured and friendly.',
      qualifications: ['Hifz-e-Quran — Wifaq-ul-Madaris', 'B.A. Islamic Studies'],
      certificates: ['Hifz Certificate — Wifaq-ul-Madaris', 'Tajweed Ijazah (Sanad)'],
      experienceYears: 10,
      courses: ['Hifz-ul-Quran', 'Quran with Tajweed', 'Quran Reading'],
      monthlyFee: 40,
      timings: ['Mon–Fri 4:00–7:00 PM PKT', 'Sat–Sun 10:00 AM–1:00 PM PKT'],
      introVideoUrl: 'intro_bilal.mp4 (demo)',
      zoomConnected: true,
      zoomAccountEmail: 'bilal@hamnaacademy.com',
      status: TeacherStatus.approved,
      rating: 4.9,
      reviewsCount: 42,
      referralCode: 'HAMNA-BILAL',
      studentsCount: 18,
      faceVerified: true,
    ),
    TeacherProfile(
      userId: 't2',
      bio:
          'Female Quran teacher for kids and sisters. Expert in Noorani Qaida and Tajweed with a gentle, encouraging style. 8 years of online teaching.',
      qualifications: ['M.A. Islamic Studies', 'Tajweed Diploma'],
      certificates: ['Tajweed Certificate — Jamia-tul-Quran', 'Hifz Certificate (Juz Amma–10)'],
      experienceYears: 8,
      courses: ['Noorani Qaida', 'Quran with Tajweed', 'Daily Duas'],
      monthlyFee: 35,
      timings: ['Mon–Sat 3:00–6:00 PM PKT', 'Sun 11:00 AM–2:00 PM PKT'],
      zoomConnected: true,
      zoomAccountEmail: 'fareeha@hamnaacademy.com',
      status: TeacherStatus.approved,
      rating: 4.9,
      reviewsCount: 38,
      referralCode: 'HAMNA-FAREEHA',
      studentsCount: 15,
      faceVerified: true,
    ),
    TeacherProfile(
      userId: 't3',
      bio:
          'Al-Azhar graduate, Ijazah holder in Hafs recitation. Teaches Hifz-ul-Quran and advanced Tajweed to students worldwide.',
      qualifications: ['B.A. Quranic Sciences — Al-Azhar University'],
      certificates: ['Ijazah in Hafs — Al-Azhar', 'Hifz Certificate'],
      experienceYears: 12,
      courses: ['Hifz-ul-Quran', 'Quran Memorization', 'Quran with Tajweed'],
      monthlyFee: 45,
      timings: ['Mon–Fri 6:00–9:00 PM PKT', 'Sat 2:00–5:00 PM PKT'],
      zoomConnected: false,
      status: TeacherStatus.approved,
      rating: 4.8,
      reviewsCount: 27,
      referralCode: 'HAMNA-RAHMAN',
      studentsCount: 12,
    ),
    TeacherProfile(
      userId: 't4',
      bio:
          'UK-based female teacher. Specialises in Quran Reading and Islamic Studies for children, with fun, interactive lessons.',
      qualifications: ['B.A. Education', 'Islamic Studies Diploma'],
      certificates: ['Tajweed Certificate', 'Safeguarding Certificate (UK)'],
      experienceYears: 6,
      courses: ['Quran Reading', 'Islamic Studies', 'Noorani Qaida'],
      monthlyFee: 30,
      timings: ['Mon–Fri 4:00–7:00 PM UK', 'Sat 9:00 AM–12:00 PM UK'],
      zoomConnected: true,
      zoomAccountEmail: 'amina@hamnaacademy.com',
      status: TeacherStatus.approved,
      rating: 4.8,
      reviewsCount: 19,
      referralCode: 'HAMNA-AMINA',
      studentsCount: 9,
    ),
    TeacherProfile(
      userId: 't5',
      bio:
          'New teacher application — Tajweed and Basic Arabic. 4 years of teaching experience at a local madrasa. Awaiting admin approval.',
      qualifications: ['Hifz-e-Quran', 'Arabic Language Course'],
      certificates: ['Hifz Certificate', 'Tajweed Certificate'],
      experienceYears: 4,
      courses: ['Quran with Tajweed', 'Basic Arabic'],
      monthlyFee: 38,
      timings: ['Mon–Sat 5:00–8:00 PM PKT'],
      zoomConnected: false,
      status: TeacherStatus.pending,
      rating: 0,
      reviewsCount: 0,
      referralCode: 'HAMNA-USMAN',
      studentsCount: 0,
    ),
  ];

  final students = <StudentProfile>[
    StudentProfile(userId: 's1', parentId: 'p1', age: 9, level: 'Beginner', teacherId: 't2', course: 'Noorani Qaida', progressPercent: 62, source: StudentSource.academy, currentSurah: 'Al-Fatiha', lessonsCompleted: 24, teacherGenderPreference: 'Female', teacherSetFee: 25),
    StudentProfile(userId: 's2', parentId: 'p1', age: 12, level: 'Intermediate', teacherId: 't1', course: 'Quran with Tajweed', progressPercent: 45, source: StudentSource.academy, currentSurah: 'Al-Baqarah', lessonsCompleted: 31, teacherGenderPreference: 'Male'),
    StudentProfile(userId: 's3', parentId: 'p2', age: 8, level: 'Beginner', teacherId: 't2', course: 'Noorani Qaida', progressPercent: 70, source: StudentSource.teacherReferral, referredByTeacherId: 't2', currentSurah: 'Al-Ikhlas', lessonsCompleted: 19, teacherGenderPreference: 'Female'),
    StudentProfile(userId: 's4', parentId: 'p2', age: 14, level: 'Advanced', teacherId: 't1', course: 'Hifz-ul-Quran', progressPercent: 38, source: StudentSource.academy, currentSurah: 'Al-Mulk', lessonsCompleted: 52, teacherGenderPreference: 'Male', teacherSetFee: 45),
    StudentProfile(userId: 's5', parentId: 'p3', age: 10, level: 'Intermediate', teacherId: 't3', course: 'Hifz-ul-Quran', progressPercent: 55, source: StudentSource.teacherReferral, referredByTeacherId: 't3', currentSurah: 'Ya-Sin', lessonsCompleted: 41),
    StudentProfile(userId: 's6', parentId: null, age: 22, level: 'Intermediate', teacherId: 't4', course: 'Quran Reading', progressPercent: 48, source: StudentSource.academy, currentSurah: 'Al-Kahf', lessonsCompleted: 15, teacherGenderPreference: 'Female'),
    StudentProfile(userId: 's7', parentId: null, age: 16, level: 'Beginner', teacherId: 't4', course: 'Islamic Studies', progressPercent: 30, source: StudentSource.academy, currentSurah: 'Al-Fatiha', lessonsCompleted: 9),
    StudentProfile(userId: 's8', parentId: null, age: 11, level: 'Beginner', teacherId: 't2', course: 'Daily Duas', progressPercent: 80, source: StudentSource.teacherReferral, referredByTeacherId: 't2', currentSurah: 'Al-Fatiha', lessonsCompleted: 12, teacherGenderPreference: 'Female'),
    StudentProfile(userId: 's9', parentId: 'p3', age: 13, level: 'Intermediate', teacherId: 't1', course: 'Quran with Tajweed', progressPercent: 52, source: StudentSource.academy, currentSurah: 'Ar-Rahman', lessonsCompleted: 28, teacherGenderPreference: 'Male'),
    StudentProfile(userId: 's10', parentId: null, age: 19, level: 'Beginner', teacherId: null, course: 'Noorani Qaida', progressPercent: 5, source: StudentSource.academy, currentSurah: 'Al-Fatiha', lessonsCompleted: 1, teacherGenderPreference: 'Female'),
  ];

  // Payments (this month + last month) with commission split.
  double cut(double amount, double pct) => amount * pct / 100;
  PaymentRecord pay(String id, String sid, String tid, double amt,
      StudentSource src, int daysAgo, PaymentStatus st, String course) {
    final academyPct = src == StudentSource.academy ? 20 : 5;
    return PaymentRecord(
      id: id,
      studentId: sid,
      teacherId: tid,
      amount: amt,
      academyCommission: cut(amt, academyPct.toDouble()),
      teacherShare: amt - cut(amt, academyPct.toDouble()),
      date: d(daysAgo, 10, 0),
      status: st,
      method: 'Stripe •••• 4242 (simulated)',
      course: course,
    );
  }

  final payments = <PaymentRecord>[
    pay('pay1', 's1', 't2', 35, StudentSource.academy, 2, PaymentStatus.succeeded, 'Noorani Qaida'),
    pay('pay2', 's2', 't1', 40, StudentSource.academy, 2, PaymentStatus.succeeded, 'Quran with Tajweed'),
    pay('pay3', 's3', 't2', 35, StudentSource.teacherReferral, 3, PaymentStatus.succeeded, 'Noorani Qaida'),
    pay('pay4', 's4', 't1', 40, StudentSource.academy, 5, PaymentStatus.succeeded, 'Hifz-ul-Quran'),
    pay('pay5', 's5', 't3', 45, StudentSource.teacherReferral, 4, PaymentStatus.succeeded, 'Hifz-ul-Quran'),
    pay('pay6', 's6', 't4', 30, StudentSource.academy, 6, PaymentStatus.succeeded, 'Quran Reading'),
    pay('pay7', 's7', 't4', 30, StudentSource.academy, 1, PaymentStatus.failed, 'Islamic Studies'),
    pay('pay8', 's8', 't2', 35, StudentSource.teacherReferral, 8, PaymentStatus.succeeded, 'Daily Duas'),
    pay('pay9', 's9', 't1', 40, StudentSource.academy, 9, PaymentStatus.refunded, 'Quran with Tajweed'),
    pay('pay10', 's1', 't2', 35, StudentSource.academy, 30, PaymentStatus.succeeded, 'Noorani Qaida'),
    pay('pay11', 's2', 't1', 40, StudentSource.academy, 31, PaymentStatus.succeeded, 'Quran with Tajweed'),
    pay('pay12', 's4', 't1', 40, StudentSource.academy, 32, PaymentStatus.succeeded, 'Hifz-ul-Quran'),
  ];

  final subscriptions = <Subscription>[
    Subscription(id: 'sub1', studentId: 's1', teacherId: 't2', course: 'Noorani Qaida', monthlyFee: 35, startDate: d(30, 9, 0), plan: 'Standard'),
    Subscription(id: 'sub2', studentId: 's2', teacherId: 't1', course: 'Quran with Tajweed', monthlyFee: 40, startDate: d(30, 9, 0), plan: 'Standard'),
    Subscription(id: 'sub3', studentId: 's3', teacherId: 't2', course: 'Noorani Qaida', monthlyFee: 35, startDate: d(25, 9, 0), plan: 'Basic'),
    Subscription(id: 'sub4', studentId: 's4', teacherId: 't1', course: 'Hifz-ul-Quran', monthlyFee: 40, startDate: d(30, 9, 0), plan: 'Premium'),
    Subscription(id: 'sub5', studentId: 's5', teacherId: 't3', course: 'Hifz-ul-Quran', monthlyFee: 45, startDate: d(20, 9, 0), plan: 'Premium'),
    Subscription(id: 'sub6', studentId: 's6', teacherId: 't4', course: 'Quran Reading', monthlyFee: 30, startDate: d(15, 9, 0), plan: 'Basic'),
    Subscription(id: 'sub7', studentId: 's7', teacherId: 't4', course: 'Islamic Studies', monthlyFee: 30, startDate: d(10, 9, 0), plan: 'Standard', active: false),
    Subscription(id: 'sub8', studentId: 's8', teacherId: 't2', course: 'Daily Duas', monthlyFee: 35, startDate: d(12, 9, 0), plan: 'Basic'),
    Subscription(id: 'sub9', studentId: 's9', teacherId: 't1', course: 'Quran with Tajweed', monthlyFee: 40, startDate: d(30, 9, 0), plan: 'Standard'),
  ];

  String mid(String seed) => '8${(100000000 + seed.hashCode.abs() % 899999999).toString()}';
  ClassSession cls(String id, String tid, String sid, String course,
      int daysOffset, int hour, int min, ClassStatus st, bool attended) {
    final m = mid(id);
    return ClassSession(
      id: id,
      teacherId: tid,
      studentId: sid,
      course: course,
      dateTime: d(-daysOffset, hour, min),
      timezone: 'Asia/Karachi',
      durationMin: 30,
      zoomLink: 'https://zoom.us/j/$m',
      zoomMeetingId: m,
      status: st,
      attended: attended,
    );
  }

  final classes = <ClassSession>[
    cls('c1', 't2', 's1', 'Noorani Qaida', 0, 16, 0, ClassStatus.scheduled, false),
    cls('c2', 't1', 's2', 'Quran with Tajweed', 0, 17, 0, ClassStatus.scheduled, false),
    cls('c3', 't1', 's4', 'Hifz-ul-Quran', 1, 16, 30, ClassStatus.scheduled, false),
    cls('c4', 't3', 's5', 'Hifz-ul-Quran', 1, 18, 0, ClassStatus.scheduled, false),
    cls('c5', 't2', 's3', 'Noorani Qaida', 2, 16, 0, ClassStatus.scheduled, false),
    cls('c6', 't4', 's6', 'Quran Reading', 2, 15, 0, ClassStatus.scheduled, false),
    cls('c7', 't2', 's1', 'Noorani Qaida', -1, 16, 0, ClassStatus.completed, true),
    cls('c8', 't1', 's2', 'Quran with Tajweed', -1, 17, 0, ClassStatus.completed, true),
    cls('c9', 't1', 's4', 'Hifz-ul-Quran', -2, 16, 30, ClassStatus.completed, true),
    cls('c10', 't3', 's5', 'Hifz-ul-Quran', -2, 18, 0, ClassStatus.completed, false),
    cls('c11', 't4', 's7', 'Islamic Studies', -3, 15, 0, ClassStatus.cancelled, false),
    cls('c12', 't2', 's8', 'Daily Duas', 3, 16, 0, ClassStatus.scheduled, false),
  ];

  // Attendance (hazri) history: c7–c9 happened, c10 did not happen.
  for (final c in classes) {
    if (c.id == 'c7' || c.id == 'c8' || c.id == 'c9') {
      c.attendance = AttendanceStatus.attended;
    }
    if (c.id == 'c10') {
      c.attendance = AttendanceStatus.notHeld;
      c.status = ClassStatus.notHeld;
    }
  }

  final trials = <TrialBooking>[
    TrialBooking(id: 'tr1', studentId: 's10', teacherId: 't1', course: 'Noorani Qaida', dateTime: d(-1, 16, 0), status: BookingStatus.confirmed),
    TrialBooking(id: 'tr2', studentId: 's10', teacherId: 't4', course: 'Quran Reading', dateTime: d(-2, 15, 0), status: BookingStatus.pending),
    TrialBooking(id: 'tr3', studentId: 's7', teacherId: 't3', course: 'Hifz-ul-Quran', dateTime: d(-3, 18, 0), status: BookingStatus.completed),
  ];

  final conversations = <Conversation>[
    Conversation(id: 'cv1', participantIds: ['t2', 's1'], title: 'Ayaan Raza', kind: 'teacher-student'),
    Conversation(id: 'cv2', participantIds: ['t1', 's2'], title: 'Maryam Raza', kind: 'teacher-student'),
    Conversation(id: 'cv3', participantIds: ['p1', 't2'], title: 'Ustadha Fareeha Ashraf', kind: 'parent-teacher'),
    Conversation(id: 'cv4', participantIds: ['p2', 't1'], title: 'Qari Muhammad Bilal', kind: 'parent-teacher'),
    Conversation(id: 'cv5', participantIds: ['s6', 'admin1'], title: 'Admin Support', kind: 'admin-support'),
    Conversation(id: 'cv6', participantIds: ['t1', 's4'], title: 'Zainab Malik', kind: 'teacher-student'),
  ];

  final messages = <ChatMessage>[
    ChatMessage(id: 'm1', conversationId: 'cv1', senderId: 't2', text: 'Assalamu Alaikum Ayaan! Great work on your Qaida lesson today.', time: d(1, 16, 35)),
    ChatMessage(id: 'm2', conversationId: 'cv1', senderId: 's1', text: 'Walaikum Assalam! Thank you teacher, I practised the new letters.', time: d(1, 16, 40)),
    ChatMessage(id: 'm3', conversationId: 'cv1', senderId: 't2', text: 'MashaAllah. Please revise pages 12–14 before tomorrow’s class.', time: d(1, 16, 42)),
    ChatMessage(id: 'm4', conversationId: 'cv2', senderId: 't1', text: 'Maryam, your Tajweed of Surah Al-Baqarah is improving very well.', time: d(0, 10, 5)),
    ChatMessage(id: 'm5', conversationId: 'cv2', senderId: 's2', text: 'JazakAllah teacher! I will practise the makharij daily.', time: d(0, 10, 12)),
    ChatMessage(id: 'm6', conversationId: 'cv3', senderId: 'p1', text: 'Assalamu Alaikum, could we move Ayaan’s class to 5 PM on Fridays?', time: d(0, 9, 20)),
    ChatMessage(id: 'm7', conversationId: 'cv3', senderId: 't2', text: 'Walaikum Assalam, yes that works. I will update the schedule.', time: d(0, 9, 45)),
    ChatMessage(id: 'm8', conversationId: 'cv4', senderId: 'p2', text: 'How is Zainab progressing in her Hifz?', time: d(1, 11, 0)),
    ChatMessage(id: 'm9', conversationId: 'cv4', senderId: 't1', text: 'Alhamdulillah she has memorised 3 more pages this week.', time: d(1, 11, 20)),
    ChatMessage(id: 'm10', conversationId: 'cv5', senderId: 's6', text: 'I need help changing my class time, please.', time: d(0, 8, 15)),
    ChatMessage(id: 'm11', conversationId: 'cv5', senderId: 'admin1', text: 'Of course. Please tell me your preferred days and I will arrange it.', time: d(0, 8, 40)),
    ChatMessage(id: 'm12', conversationId: 'cv6', senderId: 't1', text: 'Zainab, please revise your Sabaq before tomorrow.', time: d(2, 17, 10)),
  ];

  final notifications = <AppNotification>[
    AppNotification(id: 'n1', userId: 't1', title: 'New student assigned', body: 'Maryam Raza has been assigned to you.', time: d(0, 9, 0), icon: 'approval'),
    AppNotification(id: 'n2', userId: 't1', title: 'Payment received', body: 'You earned \$32.00 from Maryam Raza’s subscription.', time: d(2, 10, 0), icon: 'payment'),
    AppNotification(id: 'n3', userId: 's1', title: 'Class reminder', body: 'Your Noorani Qaida class starts today at 4:00 PM.', time: d(0, 12, 0), icon: 'class'),
    AppNotification(id: 'n4', userId: 'admin1', title: 'New teacher application', body: 'Qari Usman Tariq applied as a teacher.', time: d(1, 14, 0), icon: 'approval'),
    AppNotification(id: 'n5', userId: 'admin1', title: 'Trial class booked', body: 'Noor Fatima booked a trial with Qari Muhammad Bilal.', time: d(1, 15, 30), icon: 'class'),
    AppNotification(id: 'n6', userId: 'p1', title: 'Attendance update', body: 'Ayaan Raza attended today’s class.', time: d(1, 16, 35), icon: 'class'),
    AppNotification(id: 'n7', userId: 't2', title: 'New message', body: 'Ahmed Raza sent you a message.', time: d(0, 9, 20), icon: 'chat'),
    AppNotification(id: 'n8', userId: 's7', title: 'Payment failed', body: 'Your subscription payment failed. Please update your card.', time: d(1, 10, 0), icon: 'payment'),
    AppNotification(id: 'n9', userId: 'admin1', title: 'Withdrawal request', body: 'Ustadha Fareeha Ashraf requested a payout of \$120.00.', time: d(0, 11, 0), icon: 'payment'),
    AppNotification(id: 'n10', userId: 't2', title: 'Payout approved', body: 'Your payout of \$120.00 was approved.', time: d(0, 13, 0), icon: 'payment'),
  ];

  final withdrawals = <WithdrawalRequest>[
    WithdrawalRequest(id: 'w1', teacherId: 't2', amount: 120, date: d(0, 11, 0), status: WithdrawalStatus.approved),
    WithdrawalRequest(id: 'w2', teacherId: 't1', amount: 200, date: d(1, 9, 0), status: WithdrawalStatus.pending),
    WithdrawalRequest(id: 'w3', teacherId: 't3', amount: 85, date: d(3, 10, 0), status: WithdrawalStatus.paid),
  ];

  final complaints = <Complaint>[
    Complaint(id: 'cp1', fromUserId: 'p2', about: 'Class timing', text: 'Zainab’s class sometimes starts 5 minutes late.', status: ComplaintStatus.open, date: d(1, 12, 0)),
    Complaint(id: 'cp2', fromUserId: 's7', about: 'Payment issue', text: 'My card was charged twice last month (simulated).', status: ComplaintStatus.inReview, date: d(2, 9, 0)),
    Complaint(id: 'cp3', fromUserId: 'p1', about: 'Qari Muhammad Bilal', text: 'Request: please share the monthly progress report.', status: ComplaintStatus.resolved, date: d(5, 10, 0)),
  ];

  final reviews = <Review>[
    Review(id: 'r1', teacherId: 't1', studentId: 's2', stars: 5, text: 'Excellent teacher, my daughter improved so much in Tajweed.', date: d(4, 10, 0)),
    Review(id: 'r2', teacherId: 't2', studentId: 's1', stars: 5, text: 'Very patient with kids. Highly recommended.', date: d(3, 10, 0)),
    Review(id: 'r3', teacherId: 't1', studentId: 's4', stars: 4.5, text: 'Great Hifz programme, well structured.', date: d(6, 10, 0)),
    Review(id: 'r4', teacherId: 't3', studentId: 's5', stars: 5, text: 'Al-Azhar teacher, beautiful recitation and clear teaching.', date: d(2, 10, 0)),
  ];

  // Email verification: every demo account is verified except Noor Fatima
  // (s10), who can demo the email-OTP flow.
  for (final u in users) {
    if (u.id != 's10') u.emailVerified = true;
  }

  // Teacher onboarding applications (SPEC v2).
  // t5 (Usman) is pending — submitted 6 hours ago, decision due within 1 day.
  // t1/t2 were approved earlier; their applications are kept for the record.
  final teacherApplications = <TeacherApplication>[
    TeacherApplication(
      userId: 't5',
      idDocumentType: 'id_card',
      idFrontPhoto: 'id_usman_front.jpg',
      idBackPhoto: 'id_usman_back.jpg',
      profilePhoto: 'usman_photo.jpg',
      cvFile: 'usman_cv.pdf',
      introVideoFile: 'usman_intro.mp4',
      mobileNumber: '+92 300 1112233',
      previousProof: ['madrasa_reference_letter.pdf'],
      faceVerified: true,
      submittedAt: now.subtract(const Duration(hours: 6)),
    ),
    TeacherApplication(
      userId: 't1',
      idDocumentType: 'id_card',
      idFrontPhoto: 'id_bilal_front.jpg',
      idBackPhoto: 'id_bilal_back.jpg',
      profilePhoto: 'bilal_photo.jpg',
      cvFile: 'bilal_cv.pdf',
      introVideoFile: 'intro_bilal.mp4',
      mobileNumber: '+92 321 5550101',
      previousProof: ['hifz_certificate.pdf', 'teaching_demo_recording.mp4'],
      faceVerified: true,
      submittedAt: d(40, 9, 0),
      decidedAt: d(39, 14, 0),
      decision: TeacherStatus.approved,
    ),
    TeacherApplication(
      userId: 't2',
      idDocumentType: 'b_form',
      bFormPhoto: 'bform_fareeha.jpg',
      profilePhoto: 'fareeha_photo.jpg',
      cvFile: 'fareeha_cv.pdf',
      introVideoFile: 'intro_fareeha.mp4',
      mobileNumber: '+92 333 5550102',
      previousProof: ['online_teaching_recording.mp4'],
      faceVerified: true,
      submittedAt: d(38, 10, 0),
      decidedAt: d(37, 11, 0),
      decision: TeacherStatus.approved,
    ),
  ];

  // App subscriptions (SPEC v2 plans: Basic $10 / Standard $20 / Unlimited
  // $30). Active subscription = assignment priority (more students).
  final teacherSubscriptions = <TeacherSubscription>[
    TeacherSubscription(
        teacherId: 't1',
        planName: 'Standard',
        monthlyFee: 20,
        startDate: d(30, 9, 0),
        nextBillingDate: DateTime(now.year, now.month + 1, 1)),
    TeacherSubscription(
        teacherId: 't2',
        planName: 'Unlimited',
        monthlyFee: 30,
        startDate: d(30, 9, 0),
        nextBillingDate: DateTime(now.year, now.month + 1, 1)),
    TeacherSubscription(
        teacherId: 't3',
        planName: 'Basic',
        monthlyFee: 10,
        startDate: d(25, 9, 0),
        nextBillingDate: DateTime(now.year, now.month + 1, 1)),
    TeacherSubscription(
        teacherId: 't4',
        planName: 'Basic',
        monthlyFee: 10,
        startDate: d(60, 9, 0),
        nextBillingDate: d(30, 9, 0),
        active: false),
  ];

  // Saved cards — dual-save records (Stripe vault + our database).
  // Full card numbers are never stored. Visible to Super Admin and CEO only.
  final savedCards = <SavedCard>[
    const SavedCard(
        id: 'card1',
        ownerUserId: 's1',
        stripePaymentMethodId: 'pm_1AbC2dEfGhIjKlMn',
        brand: 'Visa',
        last4: '4242',
        expiryMonth: 8,
        expiryYear: 2028,
        cardholderName: 'Ahmed Raza',
        country: 'US',
        funding: 'credit',
        fingerprint: 'fpr_9x8w7v6u5t4s',
        billingName: 'Ahmed Raza',
        billingEmail: 'ahmed.raza@example.com',
        billingAddress: '12 Main St, New York, NY 10001, US',
        wallet: 'apple_pay',
        cvcCheck: 'pass',
        addressCheck: 'pass',
        radarRisk: 'normal'),
    const SavedCard(
        id: 'card2',
        ownerUserId: 's2',
        stripePaymentMethodId: 'pm_2XyZ3wVuTsRqPoNm',
        brand: 'Mastercard',
        last4: '5555',
        expiryMonth: 3,
        expiryYear: 2027,
        cardholderName: 'Ahmed Raza',
        country: 'US',
        funding: 'debit',
        fingerprint: 'fpr_1a2b3c4d5e6f',
        billingName: 'Ahmed Raza',
        billingEmail: 'ahmed.raza@example.com',
        billingAddress: '12 Main St, New York, NY 10001, US',
        wallet: '',
        cvcCheck: 'pass',
        addressCheck: 'pass',
        radarRisk: 'normal'),
    const SavedCard(
        id: 'card3',
        ownerUserId: 's6',
        stripePaymentMethodId: 'pm_3QwErTyUiOpAsDfG',
        brand: 'Visa',
        last4: '9010',
        expiryMonth: 11,
        expiryYear: 2029,
        cardholderName: 'Fatima Noor',
        country: 'AU',
        funding: 'credit',
        fingerprint: 'fpr_7g8h9j0k1l2m',
        billingName: 'Fatima Noor',
        billingEmail: 'fatima@example.com',
        billingAddress: '44 Collins St, Melbourne, VIC 3000, AU',
        wallet: 'google_pay',
        cvcCheck: 'pass',
        addressCheck: 'pass',
        radarRisk: 'elevated'),
  ];

  return SeedBundle(
    users: users,
    teachers: teachers,
    students: students,
    classes: classes,
    trials: trials,
    conversations: conversations,
    messages: messages,
    notifications: notifications,
    payments: payments,
    subscriptions: subscriptions,
    withdrawals: withdrawals,
    complaints: complaints,
    reviews: reviews,
    reportedChats: [],
    teacherApplications: teacherApplications,
    teacherSubscriptions: teacherSubscriptions,
    savedCards: savedCards,
  );
}
