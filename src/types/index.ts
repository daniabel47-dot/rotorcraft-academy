// TypeScript Definitions for Rotorcraft Academy (PPL-H)

export type MandatorySubjectCode =
  | 'POF_H'
  | 'ATG_H'
  | 'FPP_H'
  | 'ALW_H'
  | 'MET_H'
  | 'HP_H'
  | 'NAV_H'
  | 'COM_H';

// Supports the 8 mandatory SACAA PPL(H) subjects plus admin-created optional subjects
export type SubjectCode = MandatorySubjectCode | (string & {});

export interface SubTopic {
  id: string;
  name: string;
  description: string;
  questionCount?: number;
}

export interface Subject {
  code: SubjectCode;
  name: string;
  shortName: string;
  iconName: string;
  description: string;
  subTopics: SubTopic[];
  sacaaQuestionCount: number;
  timeLimitMinutes: number;
  /** True for additional non-mandatory knowledge subjects (Practice & RAG Tutor only; excluded from Readiness % and SACAA Sign-Off Sheet) */
  isOptional?: boolean;
  /** True for subjects whose textbook resources are not uploaded yet (displayed as Coming Soon) */
  isComingSoon?: boolean;
  createdAt?: string;
}

export interface KnowledgeSourceEntry {
  id?: string;
  subjectCode: SubjectCode;
  subjectName: string;
  displayName: string;
  fileName: string;
  fileSizeBytes: number;
  documentName?: string | null;
  state?: string;
  indexedAt?: string;
  isOptional?: boolean;
  sourceOrigin?: 'BUNDLED' | 'UPLOADED' | 'GEMINI_LIVE';
}

export interface QuestionOption {
  option_id: 'A' | 'B' | 'C' | 'D';
  text: string;
  is_correct: boolean;
  explanation: string;
}

export type QuestionModeType = 'PRACTICE' | 'MOCK' | 'BOTH';

export interface Question {
  question_id: string;
  subject_code: SubjectCode;
  subject_name: string;
  sub_topic_id: string;
  sub_topic_name: string;
  difficulty_level: 'STANDARD' | 'EXAM_STANDARD' | 'ADVANCED';
  question_type?: QuestionModeType;
  question_text: string;
  options: QuestionOption[];
  syllabus_reference: string;
  source_quote?: string;
  source_page?: number;
  status: 'APPROVED' | 'DRAFT' | 'REVIEW' | 'DEACTIVATED';
  diagram_url?: string;
  is_active?: boolean;
  deactivated_at?: string;
  deactivated_by?: string;
  deactivated_by_id?: string;
  deactivation_reason?: string;
  schoolId?: string;
  schoolName?: string;
  isSchoolInternal?: boolean;
  uploadedBy?: string;
  uploadedAt?: string;
}

export interface UserAnswerRecord {
  question_id: string;
  selected_option_id: string;
  is_correct: boolean;
  time_spent_seconds: number;
  flagged_for_review?: boolean;
}

export interface TestSession {
  session_id: string;
  user_id: string;
  mode: 'PRACTICE' | 'MOCK' | 'WEAK_DRILL';
  subject_code?: SubjectCode;
  started_at: string;
  completed_at?: string;
  time_limit_seconds?: number;
  total_questions: number;
  score_percentage: number;
  passed: boolean;
  answers: UserAnswerRecord[];
  sub_topic_breakdown?: Record<string, { total: number; correct: number }>;
}

export interface SubTopicPerformance {
  sub_topic_id: string;
  sub_topic_name: string;
  subject_code: SubjectCode;
  total_attempted: number;
  correct_count: number;
  percentage: number;
  status: 'WEAK' | 'SATISFACTORY' | 'PROFICIENT'; // <75% is WEAK
}

export interface KnowledgeChunk {
  chunk_id: string;
  source_title: string;
  source_chapter: string;
  subject_code: SubjectCode;
  sub_topic_id?: string;
  keywords: string[];
  content: string;
  citation: string;
}

export interface GroundedSourceCitation {
  index: number;
  title: string;
  excerpt: string;
  pageNumber?: number;
  subjectCode?: SubjectCode | string;
}

export interface GroundingSupportSpan {
  startIndex: number;
  endIndex: number;
  citationIndices: number[];
}

export interface TutorChatTurn {
  role: 'user' | 'tutor';
  text: string;
}

export interface AiTutorQueryResponse {
  answer: string;
  citations: string[];
  source_citations?: GroundedSourceCitation[];
  grounding_supports?: GroundingSupportSpan[];
  grounded_chunks: KnowledgeChunk[];
  is_grounded: boolean;
  refusal?: boolean;
  engine?: 'GEMINI_FILE_SEARCH' | 'LOCAL_FALLBACK';
  active_subject_filter?: SubjectCode | 'ALL';
  model?: string;
}

export type UserRole = 'STUDENT' | 'ATO_MANAGER' | 'ADMIN';
export type UserAccessStatus = 'ACTIVE' | 'PAUSED' | 'SUSPENDED' | 'REVOKED';
export type SchoolStatus = 'ACTIVE' | 'PAUSED' | 'SUSPENDED';

export type SchoolPackageTier = 'ATO_COHORT' | 'ATO_PRO' | 'ATO_ENTERPRISE';
export type PackageTier =
  | 'STUDENT_6M'
  | 'STUDENT_12M'
  | SchoolPackageTier
  | 'ADMIN';

export type SupportPriorityTier = 'STANDARD' | 'PRIORITY' | 'DEDICATED';

export interface SchoolBrandingConfig {
  logoDataUrl?: string;
  accentColor?: string; // Hex color e.g. '#0891b2'
  certificateTitle?: string;
  certificateTagline?: string;
  signatoryName?: string;
  signatoryTitle?: string;
  signatoryLicense?: string;
  footerNote?: string;
  updatedAt?: string;
}

export interface AccountSpecialistInfo {
  name: string;
  title: string;
  email: string;
  phone?: string;
  availability?: string;
  notes?: string;
}

export interface FmsApiKeyRecord {
  id: string;
  label: string;
  keyPrefix: string; // e.g. "rca_live_xxxx"
  keyHash: string;
  createdAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

export interface FmsIntegrationConfig {
  enabled: boolean;
  webhookUrl?: string;
  webhookEvents?: Array<'student.enrolled' | 'student.cleared' | 'student.graduated' | 'mock.completed'>;
  apiKeys?: FmsApiKeyRecord[];
  lastSyncedAt?: string;
  lastWebhookTestAt?: string;
  lastWebhookStatus?: string;
}

export interface SyllabusBriefing {
  id: string;
  quarter: string; // e.g. "Q4 2026"
  title: string;
  publishedAt: string;
  sacaaReference: string;
  affectedSubjects: SubjectCode[];
  summary: string;
  keyChanges: string[];
  actionItems: string[];
  presenterName?: string;
  scheduledDate?: string;
  schoolRequests?: Array<{
    schoolId: string;
    schoolName: string;
    requestedBy: string;
    requestedEmail: string;
    preferredDate: string;
    notes?: string;
    requestedAt: string;
    status: 'REQUESTED' | 'CONFIRMED' | 'COMPLETED';
  }>;
}

export interface RegisteredSchool {
  id: string;
  name: string;
  atoNumber?: string;
  displayName: string;
  operatingAirfield?: string;
  location?: string;
  contactEmail?: string;
  contactPhone?: string;
  status: SchoolStatus;
  packageTier?: SchoolPackageTier;
  poolValidUntil?: string;
  studentSeatLimit: number;
  atoSeatLimit: number;
  branding?: SchoolBrandingConfig;
  accountSpecialist?: AccountSpecialistInfo;
  fmsIntegration?: FmsIntegrationConfig;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  createdByName?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  initialPassword?: string;
  role: UserRole;
  status?: UserAccessStatus;
  statusReason?: string;
  statusUpdatedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
  phone?: string;
  splNumber?: string;
  ato_id?: string;
  ato_name?: string;
  flightSchool?: string;
  primaryHelicopter?: string;
  targetExamDate?: string;
  subjectExamDates?: Partial<Record<SubjectCode, string>>;
  themePreference?: 'light' | 'dark' | 'system';
  targetPassMark?: number;
  avatar_url?: string;
  avatarInitials?: string;
  bio?: string;
  access_expires_at: string;
  access_until_revoked?: boolean;
  active_pass_type:
    | '6_MONTH'
    | '12_MONTH'
    | 'ATO_COHORT'
    | 'ATO_PRO'
    | 'ATO_ENTERPRISE'
    | 'ATO_BUNDLE'
    | 'ADMIN'
    | 'FULL_ACCESS'
    | 'PERPETUAL'
    | string;
  packageTier?: PackageTier;
  canAddUsers?: boolean; // Controls whether ATO or Admin can add/provision users
  canAccessLiveChat?: boolean; // Controls whether a Super Admin is part of the Customer Support Team (can chat with users regarding issues and create issue tickets for Dani)
  canUseLiveSupportChat?: boolean; // Always true for Students & ATOs so the Customer Support Chat button never disappears
  isSuperAto?: boolean; // Super ATO Privilege - Can only be granted / turned on by Super Admin
  operatingAirfield?: string;
  location?: string;
  companyTitle?: string;
  cfiLicenseNumber?: string;
  assignedSubjects?: SubjectCode[]; // PPL(H) subjects assigned to this cadet (defaults to all 8 if undefined)
  assignedInstructorId?: string; // Supervising CFI / instructor within the school (for Pro Instructor Analytics)
  assignedInstructorName?: string;
  isGraduated?: boolean; // True when graduated via Pro+ Instant Seat Reallocation (frees active student seat)
  graduatedAt?: string;
  graduatedBy?: string;
  graduationNote?: string;
  student_flight_hours?: number;
  readiness_status?: 'NOT_STARTED' | 'NOT_READY' | 'APPROACHING' | 'EXAM_READY';
  isIndependentStudent?: boolean; // Paid for own license independently
  ato_access_status?: 'NONE' | 'REQUESTED' | 'APPROVED' | 'DENIED'; // Flight school supervision request status
  ato_access_requested_at?: string;
  ato_access_requested_by?: string;
  ato_access_requested_by_id?: string;
  ato_access_requested_school?: string;
  seat_request_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED'; // Cadet request to join school seat pool
  seat_requested_at?: string;
  seat_requested_school?: string;
  seat_rejected_reason?: string;
  seat_approved_at?: string;
  seat_approved_by?: string;
  extension_request_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED'; // Extension / reinstatement request to admin
  extension_requested_at?: string;
  extension_requested_days?: number;
  extension_requested_reason?: string;
  extension_approved_at?: string;
  extension_approved_by?: string;
  extension_rejected_reason?: string;
  student_seat_limit?: number; // Dedicated student seats allocated to this ATO (default 10)
  ato_seat_limit?: number; // Other ATO / Instructor seats allocated to this ATO (default 5/15/unlimited by package)
  seat_increase_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED'; // Seat increase request from ATO to Rotorcraft Superadmin
  seat_increase_requested_at?: string;
  seat_increase_student_seats?: number;
  seat_increase_ato_seats?: number;
  seat_increase_reason?: string;
  seat_increase_approved_at?: string;
  seat_increase_approved_by?: string;
  seat_increase_rejected_reason?: string;
  add_users_request_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'DENIED'; // Request from restricted ATO/staff to Super ATO for "Can add users" access
  add_users_requested_at?: string;
  add_users_approved_at?: string;
  add_users_approved_by?: string;
  add_users_denied_at?: string;
  add_users_denied_by?: string;
  add_users_denied_reason?: string;
  isDemo?: boolean;
  createdBy?: string;
  createdByName?: string;
  createdByRole?: UserRole;
  hasCompletedTour?: boolean;
  tourCompletedAt?: string;
}

export interface AtoStudentSummary {
  id: string;
  name: string;
  email: string;
  password?: string;
  enrolledDate: string;
  daysRemaining?: number;
  overallScore: number;
  completedMocks: number;
  totalStudyHours: number;
  readiness_status: 'NOT_STARTED' | 'NOT_READY' | 'APPROACHING' | 'EXAM_READY';
  subject_scores: Record<string, number>;
  assignedSubjects?: SubjectCode[];
  assignedInstructorId?: string;
  assignedInstructorName?: string;
  isGraduated?: boolean;
  graduatedAt?: string;
  graduatedBy?: string;
  subjectExamDates?: Partial<Record<SubjectCode, string>>;
  status?: UserAccessStatus;
  statusReason?: string;
  isDemo?: boolean;
  flightSchool?: string;
  ato_id?: string;
  isIndependentStudent?: boolean;
  ato_access_status?: 'NONE' | 'REQUESTED' | 'APPROVED' | 'DENIED';
  seat_request_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  extension_request_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  student_seat_limit?: number;
  ato_seat_limit?: number;
  seat_increase_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface FlaggedQuestionRecord {
  id: string;
  question_id: string;
  question_text: string;
  subject_code: SubjectCode;
  sub_topic_name?: string;
  syllabus_reference?: string;
  flagged_at: string;
  flagged_by_name: string;
  flagged_by_id: string;
  flagged_by_email?: string;
  reason: string;
  flag_reason?: string;
  exam_mode: "PRACTICE" | "MOCK" | "WEAK_AREA_DRILL";
  status: "PENDING" | "RESOLVED" | "DEACTIVATED";
  resolved_at?: string;
  resolved_by?: string;
  resolution_note?: string;
  is_read_by_admin?: boolean;
  isDemo?: boolean;
}

export type SupportMessageSenderRole = 'USER' | 'ADMIN' | 'INTERNAL_PING';

export interface SupportMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: SupportMessageSenderRole;
  body: string;
  createdAt: string;
  internalOnly?: boolean;
  pingTargetAdminId?: string;
  pingTargetAdminName?: string;
  pingTargetAdminEmail?: string;
  linkedIssueId?: string;
}

export interface SupportChatThread {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  flightSchool?: string;
  supportPriority?: SupportPriorityTier;
  packageLabel?: string;
  supportTopic?: 'GENERAL' | 'SYLLABUS' | 'ACCOUNT_SPECIALIST';
  status: 'OPEN' | 'RESOLVED';
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  lastMessagePreview: string;
  lastMessageBy: 'USER' | 'ADMIN';
  lastOpenedByUserAt?: string;
  lastOpenedByAdminAt?: string;
  unreadForAdmin: boolean;
  unreadForUser: boolean;
  unreadAdminCount: number;
  unreadUserCount: number;
  lastAdminReminder24hAt?: string;
  lastUserReminder24hAt?: string;
  assignedAdminId?: string;
  assignedAdminName?: string;
  assignedAdminEmail?: string;
  messages: SupportMessage[];
}

export type SystemIssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type SystemIssueStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'BLOCKED'
  | 'WAITING_ON_USER'
  | 'RESOLVED';

export interface SystemIssueCard {
  id: string;
  title: string;
  description: string;
  priority: SystemIssuePriority;
  status: SystemIssueStatus;
  statusNote?: string;
  statusUpdatedAt?: string;
  statusUpdatedByName?: string;
  statusUpdatedByEmail?: string;
  submittedByUserId?: string;
  submittedByUserName: string;
  submittedByUserEmail: string;
  createdByAdminId: string;
  createdByAdminName: string;
  createdByAdminEmail: string;
  assignedToUserId: string;
  assignedToUserName: string;
  assignedToUserEmail: string;
  chatId?: string;
  createdAt: string;
  lastRemindedAt?: string;
  reminderCount: number;
  resolvedAt?: string;
  resolvedByName?: string;
  resolvedByEmail?: string;
  resolutionNote?: string;
}

export type SupportNotificationType =
  | 'NEW_USER_MESSAGE'
  | 'ADMIN_REPLY'
  | 'ADMIN_PING'
  | 'UNOPENED_24H_REMINDER'
  | 'SYSTEM_ISSUE_CREATED'
  | 'SYSTEM_ISSUE_DAILY_REMINDER'
  | 'USER_TICKET_CREATED'
  | 'USER_TICKET_RESOLVED';

export interface SupportNotificationItem {
  id: string;
  type: SupportNotificationType;
  title: string;
  message: string;
  createdAt: string;
  targetRole: 'CHAT_ADMINS' | 'SPECIFIC_ADMIN' | 'DANI_ONLY' | 'SPECIFIC_USER';
  targetUserId?: string;
  targetEmail?: string;
  chatId?: string;
  issueId?: string;
  readByIds: string[];
}

export interface SupportChatState {
  threads: SupportChatThread[];
  issues: SystemIssueCard[];
  notifications: SupportNotificationItem[];
  serverTime?: string;
}


