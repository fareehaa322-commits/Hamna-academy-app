// JSON serialization for persistent local storage and Supabase sync.
// Passwords are stored only as salted SHA-256 hashes locally; in
// production Supabase Auth owns credentials and no password is stored
// in app tables at all.
import '../models.dart';
import '../teacher_documents.dart';

String _d(DateTime? v) => v?.toIso8601String() ?? '';
DateTime? _p(Object? v) =>
    v is String && v.isNotEmpty ? DateTime.tryParse(v) : null;
List<String> _ls(Object? v) =>
    v is List ? v.map((e) => '$e').toList() : <String>[];
double _db(Object? v) => v is num ? v.toDouble() : 0;
int _i(Object? v) => v is num ? v.toInt() : 0;
bool _b(Object? v) => v == true;
String _s(Object? v) => v is String ? v : '';
String? _sn(Object? v) => v is String && v.isNotEmpty ? v : null;
T _e<T extends Enum>(List<T> values, Object? v, T fallback) =>
    values.where((e) => e.name == v).firstOrNull ?? fallback;

Map<String, Object?> userToJson(AppUser u) => {
  'id': u.id,
  'name': u.name,
  'email': u.email,
  'password': u.password,
  'role': u.role.name,
  'country': u.country,
  'timezone': u.timezone,
  'avatarColor': u.avatarColor,
  'suspended': u.suspended,
  'accountStatus': u.accountStatus,
  'emailVerified': u.emailVerified,
  'mfaEnrolled': u.mfaEnrolled,
  'phoneNumber': u.phoneNumber,
  'gender': u.gender,
  'profilePhoto': u.profilePhoto,
  'preferredLanguage': u.preferredLanguage,
  'backendId': u.backendId,
  'publicId': u.publicId,
  'lastSeenAt': _d(u.lastSeenAt),
  'backendSyncPending': u.backendSyncPending,
  'emailConfirmationPending': u.emailConfirmationPending,
};
AppUser userFromJson(Map<String, dynamic> j) => AppUser(
  id: _s(j['id']),
  name: _s(j['name']),
  email: _s(j['email']),
  password: _s(j['password']),
  role: _e(Role.values, j['role'], Role.student),
  country: _s(j['country']),
  timezone: _s(j['timezone']),
  avatarColor: _i(j['avatarColor']),
  suspended: _b(j['suspended']),
  accountStatus: _s(j['accountStatus']),
  emailVerified: _b(j['emailVerified']),
  mfaEnrolled: _b(j['mfaEnrolled']),
  phoneNumber: _sn(j['phoneNumber']),
  gender: _s(j['gender']),
  profilePhoto: _sn(j['profilePhoto']),
  preferredLanguage: _s(j['preferredLanguage']),
  backendId: _sn(j['backendId']),
  publicId: _sn(j['publicId']),
  lastSeenAt: _p(j['lastSeenAt']),
  backendSyncPending: _b(j['backendSyncPending']),
  emailConfirmationPending: _b(j['emailConfirmationPending']),
);

Map<String, Object?> teacherToJson(TeacherProfile t) => {
  'userId': t.userId,
  'headline': t.headline,
  'bio': t.bio,
  'qualifications': t.qualifications,
  'certificates': t.certificates,
  'experienceYears': t.experienceYears,
  'previousExperience': t.previousExperience,
  'courses': t.courses,
  'monthlyFee': t.monthlyFee,
  'timings': t.timings,
  'introVideoUrl': t.introVideoUrl,
  'zoomConnected': t.zoomConnected,
  'zoomAccountEmail': t.zoomAccountEmail,
  'status': t.status.name,
  'isLive': t.isLive,
  'rating': t.rating,
  'reviewsCount': t.reviewsCount,
  'referralCode': t.referralCode,
  'studentsCount': t.studentsCount,
  'faceVerified': t.faceVerified,
  'hasBlueTick': t.hasBlueTick,
  'languages': t.languages,
  'skills': t.skills,
  'profilePhoto': t.profilePhoto,
  'identityDocumentType': t.identityDocumentType,
  'identityFrontPhoto': t.identityFrontPhoto,
  'identityBackPhoto': t.identityBackPhoto,
  'identityBFormPhoto': t.identityBFormPhoto,
  'identityVerificationStatus': t.identityVerificationStatus.name,
  'faceVerificationStatus': t.faceVerificationStatus.name,
  'faceVerificationPhotoPath': t.faceVerificationPhotoPath,
  'documents': t.documents.map((d) => d.toJson()).toList(),
  'dutySlots': t.dutySlots.map((d) => d.toJson()).toList(),
};
TeacherProfile teacherFromJson(Map<String, dynamic> j) => TeacherProfile(
  userId: _s(j['userId']),
  headline: _s(j['headline']),
  bio: _s(j['bio']),
  qualifications: _ls(j['qualifications']),
  certificates: _ls(j['certificates']),
  experienceYears: _i(j['experienceYears']),
  previousExperience: _s(j['previousExperience']),
  courses: _ls(j['courses']),
  monthlyFee: _db(j['monthlyFee']),
  timings: _ls(j['timings']),
  introVideoUrl: _sn(j['introVideoUrl']),
  zoomConnected: _b(j['zoomConnected']),
  zoomAccountEmail: _sn(j['zoomAccountEmail']),
  status: _e(TeacherStatus.values, j['status'], TeacherStatus.pending),
  isLive: _b(j['isLive']),
  rating: _db(j['rating']),
  reviewsCount: _i(j['reviewsCount']),
  referralCode: _s(j['referralCode']),
  studentsCount: _i(j['studentsCount']),
  faceVerified: _b(j['faceVerified']),
  hasBlueTick: _b(j['hasBlueTick']),
  languages: _ls(j['languages']),
  skills: _ls(j['skills']),
  profilePhoto: _sn(j['profilePhoto']),
  identityDocumentType: _sn(j['identityDocumentType']),
  identityFrontPhoto: _sn(j['identityFrontPhoto']),
  identityBackPhoto: _sn(j['identityBackPhoto']),
  identityBFormPhoto: _sn(j['identityBFormPhoto']),
  identityVerificationStatus: _e(
    VerificationStatus.values,
    j['identityVerificationStatus'],
    VerificationStatus.notSubmitted,
  ),
  faceVerificationStatus: _e(
    VerificationStatus.values,
    j['faceVerificationStatus'],
    VerificationStatus.notSubmitted,
  ),
  faceVerificationPhotoPath: _sn(j['faceVerificationPhotoPath']),
  documents: j['documents'] is List
      ? (j['documents'] as List)
            .whereType<Map>()
            .map(
              (d) => TeacherDocumentRecord.fromJson(d.cast<String, dynamic>()),
            )
            .toList()
      : [],
  dutySlots: j['dutySlots'] is List
      ? (j['dutySlots'] as List)
            .whereType<Map>()
            .map((d) => TeacherDutySlot.fromJson(d.cast<String, dynamic>()))
            .where((d) => d.isValid)
            .toList()
      : [],
);

Map<String, Object?> studentToJson(StudentProfile s) => {
  'userId': s.userId,
  'age': s.age,
  'level': s.level,
  'teacherId': s.teacherId,
  'course': s.course,
  'progressPercent': s.progressPercent,
  'source': s.source.name,
  'referredByTeacherId': s.referredByTeacherId,
  'currentSurah': s.currentSurah,
  'lessonsCompleted': s.lessonsCompleted,
  'teacherGenderPreference': s.teacherGenderPreference,
  'teacherSetFee': s.teacherSetFee,
  'assignmentBackendId': s.assignmentBackendId,
  'feeClassesPerWeek': s.feeClassesPerWeek,
  'preferredLanguage': s.preferredLanguage,
  'preferredTiming': s.preferredTiming,
  'monthlyBudget': s.monthlyBudget,
  'profilePhoto': s.profilePhoto,
  'referralCode': s.referralCode,
  'referredByStudentId': s.referredByStudentId,
  'pendingReferralCode': s.pendingReferralCode,
  'wantedCourses': s.wantedCourses,
  'studyCategory': s.studyCategory,
};
StudentProfile studentFromJson(Map<String, dynamic> j) => StudentProfile(
  userId: _s(j['userId']),
  age: _i(j['age']),
  level: _s(j['level']),
  teacherId: _sn(j['teacherId']),
  course: _s(j['course']),
  progressPercent: _db(j['progressPercent']),
  source: _e(StudentSource.values, j['source'], StudentSource.academy),
  referredByTeacherId: _sn(j['referredByTeacherId']),
  currentSurah: _s(j['currentSurah']),
  lessonsCompleted: _i(j['lessonsCompleted']),
  teacherGenderPreference: _s(j['teacherGenderPreference']),
  teacherSetFee: j['teacherSetFee'] is num
      ? (j['teacherSetFee'] as num).toDouble()
      : null,
  assignmentBackendId: _sn(j['assignmentBackendId']),
  feeClassesPerWeek: j['feeClassesPerWeek'] is num
      ? (j['feeClassesPerWeek'] as num).toInt()
      : null,
  preferredLanguage: _s(j['preferredLanguage']),
  preferredTiming: _s(j['preferredTiming']),
  monthlyBudget: _db(j['monthlyBudget']),
  profilePhoto: _sn(j['profilePhoto']),
  referralCode: _s(j['referralCode']),
  referredByStudentId: _sn(j['referredByStudentId']),
  pendingReferralCode: _sn(j['pendingReferralCode']),
  // Legacy snapshots have no list: fall back to the single course.
  wantedCourses: _ls(j['wantedCourses']).isNotEmpty
      ? orderedWantedCourses(_ls(j['wantedCourses']))
      : (_s(j['course']).isEmpty ? [] : [_s(j['course'])]),
  studyCategory: studyCategoryOrNull(j['studyCategory']),
);

Map<String, Object?> classToJson(ClassSession c) => {
  'id': c.id,
  'teacherId': c.teacherId,
  'studentId': c.studentId,
  'course': c.course,
  'dateTime': _d(c.dateTime),
  'timezone': c.timezone,
  'durationMin': c.durationMin,
  'zoomLink': c.zoomLink,
  'zoomMeetingId': c.zoomMeetingId,
  'status': c.status.name,
  'attended': c.attended,
  'notes': c.notes,
  'attendance': c.attendance.name,
  'startedAt': _d(c.startedAt),
  'endedAt': _d(c.endedAt),
  'actualDurationMin': c.actualDurationMin,
  'backendId': c.backendId,
};
ClassSession classFromJson(Map<String, dynamic> j) => ClassSession(
  id: _s(j['id']),
  teacherId: _s(j['teacherId']),
  studentId: _s(j['studentId']),
  course: _s(j['course']),
  dateTime: _p(j['dateTime']) ?? DateTime.now(),
  timezone: _s(j['timezone']),
  durationMin: _i(j['durationMin']),
  zoomLink: _s(j['zoomLink']),
  zoomMeetingId: _s(j['zoomMeetingId']),
  status: _e(ClassStatus.values, j['status'], ClassStatus.scheduled),
  attended: _b(j['attended']),
  notes: _s(j['notes']),
  attendance: _e(
    AttendanceStatus.values,
    j['attendance'],
    AttendanceStatus.pending,
  ),
  startedAt: _p(j['startedAt']),
  endedAt: _p(j['endedAt']),
  actualDurationMin: j['actualDurationMin'] is num
      ? _i(j['actualDurationMin'])
      : null,
  backendId: _sn(j['backendId']),
);

Map<String, Object?> trialToJson(TrialBooking t) => {
  'id': t.id,
  'studentId': t.studentId,
  'teacherId': t.teacherId,
  'course': t.course,
  'dateTime': _d(t.dateTime),
  'status': t.status.name,
  'confirmationCode': t.confirmationCode,
  'backendId': t.backendId,
};
TrialBooking trialFromJson(Map<String, dynamic> j) => TrialBooking(
  id: _s(j['id']),
  studentId: _s(j['studentId']),
  teacherId: _s(j['teacherId']),
  course: _s(j['course']),
  dateTime: _p(j['dateTime']) ?? DateTime.now(),
  status: _e(BookingStatus.values, j['status'], BookingStatus.pending),
  confirmationCode: _s(j['confirmationCode']),
  backendId: _sn(j['backendId']),
);

Map<String, Object?> messageToJson(ChatMessage m) => {
  'id': m.id,
  'conversationId': m.conversationId,
  'senderId': m.senderId,
  'text': m.text,
  'time': _d(m.time),
  'reported': m.reported,
  'flagged': m.flagged,
  'kind': m.kind.name,
  'attachmentName': m.attachmentName,
  'attachmentPath': m.attachmentPath,
  'durationSeconds': m.durationSeconds,
  'latitude': m.latitude,
  'longitude': m.longitude,
  'liveUntil': _d(m.liveUntil),
  'backendId': m.backendId,
  'deliveredAt': _d(m.deliveredAt),
  'readAt': _d(m.readAt),
};
ChatMessage messageFromJson(Map<String, dynamic> j) => ChatMessage(
  id: _s(j['id']),
  conversationId: _s(j['conversationId']),
  senderId: _s(j['senderId']),
  text: _s(j['text']),
  time: _p(j['time']) ?? DateTime.now(),
  reported: _b(j['reported']),
  flagged: _b(j['flagged']),
  kind: _e(ChatMessageKind.values, j['kind'], ChatMessageKind.text),
  attachmentName: _sn(j['attachmentName']),
  attachmentPath: _sn(j['attachmentPath']),
  durationSeconds: j['durationSeconds'] is num
      ? _i(j['durationSeconds'])
      : null,
  latitude: j['latitude'] is num ? _db(j['latitude']) : null,
  longitude: j['longitude'] is num ? _db(j['longitude']) : null,
  liveUntil: _p(j['liveUntil']),
  backendId: _sn(j['backendId']),
  deliveredAt: _p(j['deliveredAt']),
  readAt: _p(j['readAt']),
);

Map<String, Object?> conversationToJson(Conversation c) => {
  'id': c.id,
  'participantIds': c.participantIds,
  'title': c.title,
  'kind': c.kind,
  'backendId': c.backendId,
  'status': c.status,
  'messageLimit': c.messageLimit,
  'pointsCharged': c.pointsCharged,
  'lastStudentReplyAt': _d(c.lastStudentReplyAt),
  'closedAt': _d(c.closedAt),
};
Conversation conversationFromJson(Map<String, dynamic> j) => Conversation(
  id: _s(j['id']),
  participantIds: _ls(j['participantIds']),
  title: _s(j['title']),
  kind: _s(j['kind']),
  backendId: _sn(j['backendId']),
  status: _s(j['status']).isEmpty ? 'open' : _s(j['status']),
  messageLimit: j['messageLimit'] is num ? _i(j['messageLimit']) : 6,
  pointsCharged: j['pointsCharged'] is num ? _i(j['pointsCharged']) : 0,
  lastStudentReplyAt: _p(j['lastStudentReplyAt']),
  closedAt: _p(j['closedAt']),
);

Map<String, Object?> notificationToJson(AppNotification n) => {
  'id': n.id,
  'userId': n.userId,
  'title': n.title,
  'body': n.body,
  'time': _d(n.time),
  'read': n.read,
  'icon': n.icon,
  'backendId': n.backendId,
};
AppNotification notificationFromJson(Map<String, dynamic> j) => AppNotification(
  id: _s(j['id']),
  userId: _s(j['userId']),
  title: _s(j['title']),
  body: _s(j['body']),
  time: _p(j['time']) ?? DateTime.now(),
  read: _b(j['read']),
  icon: _s(j['icon']),
  backendId: _sn(j['backendId']),
);

Map<String, Object?> paymentToJson(PaymentRecord p) => {
  'id': p.id,
  'studentId': p.studentId,
  'teacherId': p.teacherId,
  'amount': p.amount,
  'academyCommission': p.academyCommission,
  'teacherShare': p.teacherShare,
  'date': _d(p.date),
  'status': p.status.name,
  'method': p.method,
  'course': p.course,
  'paymentMethodId': p.paymentMethodId,
  'receiptNumber': p.receiptNumber,
  'dueDate': _d(p.dueDate),
  'backendId': p.backendId,
};
PaymentRecord paymentFromJson(Map<String, dynamic> j) => PaymentRecord(
  id: _s(j['id']),
  studentId: _s(j['studentId']),
  teacherId: _s(j['teacherId']),
  amount: _db(j['amount']),
  academyCommission: _db(j['academyCommission']),
  teacherShare: _db(j['teacherShare']),
  date: _p(j['date']) ?? DateTime.now(),
  status: _e(PaymentStatus.values, j['status'], PaymentStatus.pending),
  method: _s(j['method']),
  course: _s(j['course']),
  paymentMethodId: _s(j['paymentMethodId']),
  receiptNumber: _s(j['receiptNumber']),
  dueDate: _p(j['dueDate']),
  backendId: _sn(j['backendId']),
);

Map<String, Object?> enrollmentToJson(StudentEnrollment e) => {
  'id': e.id,
  'studentId': e.studentId,
  'teacherId': e.teacherId,
  'course': e.course,
  'feeAmount': e.feeAmount,
  'startDate': _d(e.startDate),
  'active': e.active,
  'planName': e.planName,
};
StudentEnrollment enrollmentFromJson(Map<String, dynamic> j) =>
    StudentEnrollment(
      id: _s(j['id']),
      studentId: _s(j['studentId']),
      teacherId: _s(j['teacherId']),
      course: _s(j['course']),
      feeAmount: _db(j['feeAmount']),
      startDate: _p(j['startDate']) ?? DateTime.now(),
      active: _b(j['active']),
      planName: _s(j['planName']),
    );

Map<String, Object?> withdrawalToJson(WithdrawalRequest w) => {
  'id': w.id,
  'teacherId': w.teacherId,
  'amount': w.amount,
  'date': _d(w.date),
  'status': w.status.name,
  'bankAccountId': w.bankAccountId,
  'destinationMasked': w.destinationMasked,
  'transactionReference': w.transactionReference,
  'backendId': w.backendId,
};
WithdrawalRequest withdrawalFromJson(Map<String, dynamic> j) =>
    WithdrawalRequest(
      id: _s(j['id']),
      teacherId: _s(j['teacherId']),
      amount: _db(j['amount']),
      date: _p(j['date']) ?? DateTime.now(),
      status: _e(
        WithdrawalStatus.values,
        j['status'],
        WithdrawalStatus.processing,
      ),
      bankAccountId: _s(j['bankAccountId']),
      destinationMasked: _s(j['destinationMasked']),
      transactionReference: _s(j['transactionReference']),
      backendId: _sn(j['backendId']),
    );

Map<String, Object?> bankToJson(BankAccount b) => {
  'id': b.id,
  'teacherId': b.teacherId,
  'bankName': b.bankName,
  'accountHolderName': b.accountHolderName,
  'accountNumber': b.accountNumber,
  'bankCountry': b.bankCountry,
  'swiftBic': b.swiftBic,
  'verificationStatus': b.verificationStatus.name,
  'backendId': b.backendId,
};
BankAccount bankFromJson(Map<String, dynamic> j) => BankAccount(
  id: _s(j['id']),
  teacherId: _s(j['teacherId']),
  bankName: _s(j['bankName']),
  accountHolderName: _s(j['accountHolderName']),
  accountNumber: _s(j['accountNumber']),
  bankCountry: _s(j['bankCountry']),
  swiftBic: _s(j['swiftBic']),
  verificationStatus: _e(
    VerificationStatus.values,
    j['verificationStatus'],
    VerificationStatus.pending,
  ),
  backendId: _sn(j['backendId']),
);

Map<String, Object?> complaintToJson(Complaint c) => {
  'id': c.id,
  'ticketNumber': c.ticketNumber,
  'fromUserId': c.fromUserId,
  'category': c.category,
  'subject': c.subject,
  'description': c.description,
  'attachmentName': c.attachmentName,
  'relatedUserId': c.relatedUserId,
  'priority': c.priority.name,
  'status': c.status.name,
  'date': _d(c.date),
  'history': c.history,
  'backendId': c.backendId,
};
Complaint complaintFromJson(Map<String, dynamic> j) => Complaint(
  id: _s(j['id']),
  ticketNumber: _s(j['ticketNumber']),
  fromUserId: _s(j['fromUserId']),
  category: _s(j['category']),
  subject: _s(j['subject']),
  description: _s(j['description']),
  attachmentName: _sn(j['attachmentName']),
  relatedUserId: _sn(j['relatedUserId']),
  priority: _e(
    ComplaintPriority.values,
    j['priority'],
    ComplaintPriority.medium,
  ),
  status: _e(ComplaintStatus.values, j['status'], ComplaintStatus.newTicket),
  date: _p(j['date']) ?? DateTime.now(),
  history: _ls(j['history']),
  backendId: _sn(j['backendId']),
);

Map<String, Object?> supportToJson(SupportSession s) => {
  'id': s.id,
  'userId': s.userId,
  'status': s.status.name,
  'startedAt': _d(s.startedAt),
  'endedAt': _d(s.endedAt),
  'rating': s.rating,
  'backendId': s.backendId,
  'messages': s.messages
      .map(
        (m) => {
          'id': m.id,
          'sender': m.sender,
          'text': m.text,
          'time': _d(m.time),
          'attachmentName': m.attachmentName,
          'backendId': m.backendId,
        },
      )
      .toList(),
};
SupportSession supportFromJson(Map<String, dynamic> j) => SupportSession(
  id: _s(j['id']),
  userId: _s(j['userId']),
  status: _e(
    SupportSessionStatus.values,
    j['status'],
    SupportSessionStatus.waiting,
  ),
  startedAt: _p(j['startedAt']) ?? DateTime.now(),
  endedAt: _p(j['endedAt']),
  rating: j['rating'] is num ? _i(j['rating']) : null,
  backendId: _sn(j['backendId']),
  messages: (j['messages'] is List ? j['messages'] as List : [])
      .whereType<Map<String, dynamic>>()
      .map(
        (m) => SupportMessage(
          id: _s(m['id']),
          sender: _s(m['sender']),
          text: _s(m['text']),
          time: _p(m['time']) ?? DateTime.now(),
          attachmentName: _sn(m['attachmentName']),
          backendId: _sn(m['backendId']),
        ),
      )
      .toList(),
);

Map<String, Object?> invitationToJson(ClassInvitation i) => {
  'id': i.id,
  'classId': i.classId,
  'teacherId': i.teacherId,
  'studentId': i.studentId,
  'sentAt': _d(i.sentAt),
  'meetingId': i.meetingId,
  'outcome': i.outcome,
};
ClassInvitation invitationFromJson(Map<String, dynamic> j) => ClassInvitation(
  id: _s(j['id']),
  classId: _s(j['classId']),
  teacherId: _s(j['teacherId']),
  studentId: _s(j['studentId']),
  sentAt: _p(j['sentAt']) ?? DateTime.now(),
  meetingId: _s(j['meetingId']),
  outcome: _s(j['outcome']),
);

Map<String, Object?> reviewToJson(Review r) => {
  'id': r.id,
  'teacherId': r.teacherId,
  'studentId': r.studentId,
  'stars': r.stars,
  'text': r.text,
  'date': _d(r.date),
  'backendId': r.backendId,
};
Review reviewFromJson(Map<String, dynamic> j) => Review(
  id: _s(j['id']),
  teacherId: _s(j['teacherId']),
  studentId: _s(j['studentId']),
  stars: _db(j['stars']),
  text: _s(j['text']),
  date: _p(j['date']) ?? DateTime.now(),
  backendId: _sn(j['backendId']),
);

Map<String, Object?> feedbackToJson(StudentFeedback f) => {
  'id': f.id,
  'teacherId': f.teacherId,
  'studentId': f.studentId,
  'stars': f.stars,
  'text': f.text,
  'date': _d(f.date),
};
StudentFeedback feedbackFromJson(Map<String, dynamic> j) => StudentFeedback(
  id: _s(j['id']),
  teacherId: _s(j['teacherId']),
  studentId: _s(j['studentId']),
  stars: _db(j['stars']),
  text: _s(j['text']),
  date: _p(j['date']) ?? DateTime.now(),
);

Map<String, Object?> applicationToJson(TeacherApplication a) => {
  'userId': a.userId,
  'idDocumentType': a.idDocumentType,
  'idFrontPhoto': a.idFrontPhoto,
  'idBackPhoto': a.idBackPhoto,
  'bFormPhoto': a.bFormPhoto,
  'profilePhoto': a.profilePhoto,
  'cvFile': a.cvFile,
  'introVideoFile': a.introVideoFile,
  'mobileNumber': a.mobileNumber,
  'previousProof': a.previousProof,
  'faceVerified': a.faceVerified,
  'submittedAt': _d(a.submittedAt),
  'decidedAt': _d(a.decidedAt),
  'decision': a.decision.name,
};
TeacherApplication applicationFromJson(Map<String, dynamic> j) =>
    TeacherApplication(
      userId: _s(j['userId']),
      idDocumentType: _s(j['idDocumentType']),
      idFrontPhoto: _sn(j['idFrontPhoto']),
      idBackPhoto: _sn(j['idBackPhoto']),
      bFormPhoto: _sn(j['bFormPhoto']),
      profilePhoto: _sn(j['profilePhoto']),
      cvFile: _sn(j['cvFile']),
      introVideoFile: _sn(j['introVideoFile']),
      mobileNumber: _s(j['mobileNumber']),
      previousProof: _ls(j['previousProof']),
      faceVerified: _b(j['faceVerified']),
      submittedAt: _p(j['submittedAt']) ?? DateTime.now(),
      decidedAt: _p(j['decidedAt']),
      decision: _e(TeacherStatus.values, j['decision'], TeacherStatus.pending),
    );

Map<String, Object?> teacherSubToJson(TeacherSubscription t) => {
  'teacherId': t.teacherId,
  'planName': t.planName,
  'monthlyFee': t.monthlyFee,
  'startDate': _d(t.startDate),
  'nextBillingDate': _d(t.nextBillingDate),
  'active': t.active,
  'backendId': t.backendId,
};
TeacherSubscription teacherSubFromJson(Map<String, dynamic> j) =>
    TeacherSubscription(
      teacherId: _s(j['teacherId']),
      planName: _s(j['planName']),
      monthlyFee: _db(j['monthlyFee']),
      startDate: _p(j['startDate']) ?? DateTime.now(),
      nextBillingDate: _p(j['nextBillingDate']) ?? DateTime.now(),
      active: _b(j['active']),
      backendId: _sn(j['backendId']),
    );

Map<String, Object?> cardToJson(SavedCard c) => {
  'id': c.id,
  'ownerUserId': c.ownerUserId,
  'stripePaymentMethodId': c.stripePaymentMethodId,
  'brand': c.brand,
  'last4': c.last4,
  'expiryMonth': c.expiryMonth,
  'expiryYear': c.expiryYear,
  'cardholderName': c.cardholderName,
  'country': c.country,
  'funding': c.funding,
  'fingerprint': c.fingerprint,
  'billingName': c.billingName,
  'billingEmail': c.billingEmail,
  'billingAddress': c.billingAddress,
  'wallet': c.wallet,
  'cvcCheck': c.cvcCheck,
  'addressCheck': c.addressCheck,
  'radarRisk': c.radarRisk,
};
SavedCard cardFromJson(Map<String, dynamic> j) => SavedCard(
  id: _s(j['id']),
  ownerUserId: _s(j['ownerUserId']),
  stripePaymentMethodId: _s(j['stripePaymentMethodId']),
  brand: _s(j['brand']),
  last4: _s(j['last4']),
  expiryMonth: _i(j['expiryMonth']),
  expiryYear: _i(j['expiryYear']),
  cardholderName: _s(j['cardholderName']),
  country: _s(j['country']),
  funding: _s(j['funding']),
  fingerprint: _s(j['fingerprint']),
  billingName: _s(j['billingName']),
  billingEmail: _s(j['billingEmail']),
  billingAddress: _s(j['billingAddress']),
  wallet: _s(j['wallet']),
  cvcCheck: _s(j['cvcCheck']),
  addressCheck: _s(j['addressCheck']),
  radarRisk: _s(j['radarRisk']),
);
