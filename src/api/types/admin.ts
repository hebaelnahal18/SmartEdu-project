/**
 * Admin portal response shapes, captured from the live API against the seeded
 * A100 account. Swagger declares all of them as bare `200 OK`.
 *
 * The `*-management` endpoints follow one pattern - a `summary` block, a
 * `filters` block enumerating the values the list actually contains, a
 * `totalResults`, and the rows - so the screens can build their own filter
 * menus without hardcoding options that may not exist.
 */

/* --- Dashboard ----------------------------------------------------------- */

/** GET /api/AdminDashboard/summary */
export interface AdminSummary {
  summary: {
    totalStudents: number;
    totalTeachers: number;
    totalLessons: number;
    totalQuizzes: number;
  };
  recentActivities: {
    id: number;
    action: string;
    description: string;
    message: string;
    type: string;
    createdAt: string;
    createdAtText?: string;
  }[];
  weeklyAttendance: {
    day: string;
    date: string;
    attendancePercentage: number;
  }[];
  studentDistribution: {
    schoolClassId: number;
    className: string;
    studentsCount: number;
    percentage: number;
  }[];
  announcements: AdminAnnouncement[];
  /** `riskText`, not `riskStatusText` - the list endpoints differ from this one. */
  atRiskStudents: {
    studentId: number;
    fullName: string;
    studentNumber: string;
    className: string;
    riskStatus: string;
    riskText: string;
    imageUrl: string;
  }[];
}

/* --- People -------------------------------------------------------------- */

/** One entry of a `filters` block: a machine value plus its Arabic label. */
export interface FilterOption {
  value: string;
  text: string;
}

/** GET /api/Students/admin-management */
export interface AdminStudents {
  summary: {
    totalStudents: number;
    activeStudents: number;
    needsMonitoringStudents: number;
    atRiskStudents: number;
  };
  filters: {
    classes: {
      schoolClassId: number;
      className: string;
      gradeLevel: string;
      section: string;
      academicYear: string;
    }[];
    riskStatuses: FilterOption[];
  };
  totalResults: number;
  students: {
    studentId: number;
    fullName: string;
    studentNumber: string;
    schoolClassId: number;
    gradeLevel: string;
    className: string;
    phoneNumber: string;
    riskStatus: string;
    riskStatusText: string;
    status: string;
    statusText: string;
    lastLoginAt: string;
    lastLoginAtText: string;
    createdAt: string;
    createdAtText: string;
    imageUrl: string;
  }[];
}

/** GET /api/Teachers/admin-management */
export interface AdminTeachers {
  summary: {
    totalTeachers: number;
    activeTeachers: number;
    inactiveTeachers: number;
    onLeaveTeachers: number;
  };
  filters: {
    subjects: { subjectId: number; subjectName: string }[];
    specializations: string[];
    statuses: FilterOption[];
  };
  totalResults: number;
  teachers: {
    teacherId: number;
    fullName: string;
    identifier: string;
    email: string;
    phoneNumber: string;
    specialization: string;
    subjectName: string;
    status: string;
    statusText: string;
    lastLoginAt: string;
    lastLoginAtText: string;
    createdAt: string;
    createdAtText: string;
    imageUrl: string;
  }[];
}

/* --- Content ------------------------------------------------------------- */

/** GET /api/Lessons/admin-management */
export interface AdminLessons {
  summary: {
    totalSubjects: number;
    totalLessons: number;
    totalTeachers: number;
    totalStudents: number;
  };
  filters: {
    subjects: { subjectId: number; subjectName: string }[];
    teachers: { teacherId: number; fullName: string }[];
    classes: { schoolClassId: number; className: string }[];
  };
  totalResults: number;
  lessonCards: {
    subjectId: number;
    subjectName: string;
    teacherName: string;
    studentsCount: number;
    lessonsCount: number;
    imageUrl: string;
    latestLessonDate: string;
    latestLessonDateText: string;
    lessons: {
      lessonId: number;
      title: string;
      lessonNumber: number;
      chapterNumber: number;
      createdAt: string;
      createdAtText: string;
    }[];
  }[];
}

/** GET /api/Quizzes/admin-management */
export interface AdminQuizzes {
  summary: {
    totalQuizzes: number;
    publishedQuizzes: number;
    closedQuizzes: number;
  };
  totalResults: number;
  quizzes: {
    quizId: number;
    quizTitle: string;
    lessonId: number;
    lessonTitle: string;
    subjectId: number;
    subjectName: string;
    questionsCount: number;
    timeLimitMinutes: number;
    timeText: string;
    isPublished: boolean;
    status: string;
    statusText: string;
  }[];
}

/** GET /api/Assignments/admin-management */
export interface AdminAssignments {
  summary: {
    totalAssignments: number;
    openAssignments: number;
    closedAssignments: number;
  };
  totalResults: number;
  assignments: {
    assignmentId: number;
    assignmentGroupId: string;
    title: string;
    description: string;
    subjectId: number;
    subjectName: string;
    lessonId: number;
    lessonTitle: string;
    dueDate: string;
    dueDateText: string;
    submissionsCount: number;
    assignedStudentsCount: number;
    progressText: string;
    status: string;
    statusText: string;
    createdAt: string;
    createdAtText: string;
  }[];
}

/* --- Reports ------------------------------------------------------------- */

/** A metric with its own period-over-period comparison. */
export interface TrendMetric {
  value: number;
  text?: string;
  previousValue: number;
  changePercentage: number;
  changeText: string;
  /** "Up" | "Down" | "Flat". */
  trend: string;
}

/** GET /api/AdminReports/summary */
export interface AdminReports {
  successRate: TrendMetric;
  activeStudents: TrendMetric;
  completedQuizzes: TrendMetric;
  period: {
    currentMonthStart: string;
    currentMonthEnd: string;
    previousMonthStart: string;
    previousMonthEnd: string;
  };
}

/** GET /api/AdminReports/subject-success-rates */
export type SubjectSuccessRates = {
  subjectId: number;
  subjectName: string;
  successRate: number;
}[];

/** GET /api/AdminReports/student-level-distribution */
export interface LevelDistribution {
  beginner: number;
  intermediate: number;
  advanced: number;
}

/* --- Announcements, notifications, settings ------------------------------ */

export interface AdminAnnouncement {
  announcementId: number;
  title: string;
  content: string;
  category: string;
  categoryText: string;
  targetAudience?: string;
  createdAt: string;
  createdAtText: string;
  isImportant: boolean;
}

/** GET /api/AdminAnnouncements */
export interface AdminAnnouncements {
  totalResults: number;
  announcements: AdminAnnouncement[];
}

/** GET /api/AdminNotifications */
export interface AdminNotifications {
  totalResults: number;
  notifications: {
    notificationId: number;
    appUserId: number;
    fullName: string;
    role: string;
    roleText: string;
    message: string;
    type: string;
    typeText: string;
    isRead: boolean;
    createdAt: string;
    createdAtText: string;
    displayDurationMinutes: number;
  }[];
}

/** GET /api/AdminSettings/profile */
export interface AdminProfile {
  id: number;
  fullName: string;
  email: string;
  identifier: string;
  role: string;
  lastLoginAt: string;
}

/** GET /api/AdminSettings/site */
export interface SiteSettings {
  id: number;
  siteName: string;
  email: string;
  phoneNumber: string;
  siteDescription: string;
  logoUrl: string;
  updatedAt: string;
}

/** GET /api/ActivityLogs/recent */
export type ActivityLogs = {
  id: number;
  action: string;
  description: string;
  message: string;
  type: string;
  createdAt: string;
}[];

/**
 * GET /api/Guardians - one guardian in the bare collection.
 *
 * Swagger declares this response as a bare `200 OK` with no schema, unlike the
 * `Teachers` and `Students` collections beside it which publish an array shape.
 * So this is not a captured payload: it is `GuardianCreateDto`'s own fields
 * plus the identity pair every entity in this API carries, and **every field is
 * optional** because none of them is documented. The screen reads it
 * defensively and shows a dash where a field is absent rather than assuming a
 * body it has never been shown.
 */
export interface GuardianRow {
  id?: number;
  fullName?: string | null;
  identifier?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  relationshipToStudent?: string | null;
  address?: string | null;
  status?: string | null;
  createdAt?: string | null;
  appUserId?: number | null;
}
