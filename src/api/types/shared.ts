/**
 * Shapes shared by more than one portal. Swagger declares these responses as
 * bare `200 OK`, so the fields are captured from the live API.
 */

/** GET /api/Subjects */
export interface Subject {
  id: number;
  name: string;
  code: string;
  description: string;
}

/** GET /api/SchoolClasses */
export interface SchoolClass {
  id: number;
  gradeLevel: string;
  section: string;
  academicYear: string;
}

/* --- Messages ------------------------------------------------------------ */

/** The other participant, as every `/api/Messages` response nests them. */
export interface ChatParty {
  appUserId: number;
  fullName: string;
  email: string;
  /** "Teacher" | "Admin" | "Student" | "Guardian". */
  role: string;
  imageUrl: string;
}

export interface Conversation {
  conversationId: number;
  otherUser: ChatParty;
  lastMessage: string;
  lastMessageAt: string;
  lastMessageAtText: string;
  unreadCount: number;
}

/** GET /api/Messages */
export interface Conversations {
  totalConversations: number;
  conversations: Conversation[];
}

/**
 * Unread state is reported per conversation as `unreadCount`, never on the
 * individual message, so there is no `isRead` here.
 */
export interface ChatMessage {
  messageId: number;
  messageText: string;
  attachmentUrl: string | null;
  createdAt: string;
  createdAtText: string;
  isMine: boolean;
  sender: Pick<ChatParty, "appUserId" | "fullName" | "role">;
}

/** GET /api/Messages/{conversationId} */
export interface ConversationThread {
  conversationId: number;
  otherUser: ChatParty;
  messages: ChatMessage[];
}

/* --- Notifications -------------------------------------------------------- */

/**
 * GET /api/Notifications - the signed-in account's own notifications.
 * Distinct from `/api/AdminNotifications`, which is the admin's send-and-audit
 * view of the same table.
 */
export interface AppNotification {
  id: number;
  studentId: number | null;
  guardianId: number | null;
  teacherId: number | null;
  createdByAdminId: number | null;
  title: string | null;
  message: string | null;
  targetRole: string | null;
  notificationType: string | null;
  senderRole: string | null;
  status: string | null;
  isRead: boolean;
  createdAt: string;
  sentAt: string | null;
}

/* --- Lessons ------------------------------------------------------------- */

export interface LessonFile {
  id: number;
  title: string;
  contentType: string;
  contentUrl: string;
  description: string;
  fileName: string;
  fileExtension: string;
  fileSizeMB: number;
}

/** GET /api/Lessons/{id}/details */
export interface LessonDetails {
  id: number;
  title: string;
  overview: string;
  lessonNumber: number;
  chapterNumber: number;
  durationMinutes: number;
  subjectName: string;
  gradeLevel: string;
  section: string;
  className: string;
  totalStudents: number;
  completedStudents: number;
  inProgressStudents: number;
  notStartedStudents: number;
  completionPercentage: number;
  totalFiles: number;
  totalVideos: number;
  quizId: number | null;
  hasQuiz: boolean;
  videos: LessonFile[];
  files: LessonFile[];
}
