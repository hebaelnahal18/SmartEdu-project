/**
 * Guardian portal response shapes, captured from the live API against the
 * seeded G400 account. Swagger declares all of them as bare `200 OK`.
 *
 * Every per-student endpoint is keyed by `studentId` and 404s for a student
 * not linked to the signed-in guardian, so the id must come from
 * `/children` rather than from a route the user could type.
 */

/** GET /api/GuardianDashboard/children */
export interface GuardianChild {
  studentId: number;
  fullName: string;
  studentNumber: string;
  className: string;
  schoolName: string;
  imageUrl: string;
}

/**
 * GET /api/Students/{id} - the student's own record.
 *
 * The guardian endpoints do not carry a date of birth anywhere: `/children`,
 * `/dashboard/{id}` and `/settings.linkedStudents` all stop at name, number,
 * grade, class, school and risk. `Student` in the spec is the only shape that
 * declares `dateOfBirth`, so the child header reads it from there.
 *
 * Typed off `components.schemas.Student` rather than from a live capture, and
 * every field is optional: this controller is shared with the admin portal and
 * a guardian is not guaranteed to be served the whole record.
 */
export interface StudentRecord {
  id: number;
  fullName?: string | null;
  studentNumber?: string | null;
  gradeLevel?: string | null;
  className?: string | null;
  /** ISO date-time. `.NET` sends `0001-01-01...` when it was never set. */
  dateOfBirth?: string | null;
  createdAt?: string | null;
  guardianId?: number | null;
  riskStatus?: string | null;
  schoolClassId?: number | null;
}

/** Repeated across the per-student endpoints, with small variations. */
export interface GuardianStudentRef {
  studentId: number;
  fullName: string;
  studentNumber: string;
  gradeLevel: string;
  className: string;
  schoolName: string;
  riskStatus: string;
  imageUrl: string;
}

/** GET /api/GuardianDashboard/dashboard/{studentId} */
export interface GuardianDashboard {
  guardian: { guardianId: number; guardianName: string };
  student: GuardianStudentRef;
  filters: { academicYear: string | null; semester: string | null };
  summary: {
    messagesCount: number;
    assignmentsCount: number;
    averageGrade: number;
    averageGradeText: string;
    attendancePercentage: number;
    attendanceText: string;
  };
  latestGrades: GuardianGrade[];
  /** Per-subject progress for the dashboard chart. */
  academicProgress: {
    subjectId: number;
    subjectName: string;
    percentage: number;
    /** "Stable" | "NeedsAttention" - `statusText` is the Arabic label. */
    status: string;
    statusText: string;
  }[];
  upcomingAssignments: {
    assignmentId: number;
    title: string;
    subjectId: number;
    subjectName: string;
    dueDate: string;
    dueDateText: string;
    timeText: string;
  }[];
  finalExamSchedule: GuardianFinalScheduleEntry[];
}

/** GET /api/GuardianDashboard/attendance/{studentId} */
export interface GuardianAttendance {
  student: {
    id: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
    schoolName: string;
  };
  summary: {
    attendanceDays: number;
    smartEduSessions: number;
    onsiteSessions: number;
    absences: number;
  };
  records: {
    attendanceRecordId: number;
    date: string;
    dateText: string;
    time: string;
    subjectName: string;
    teacherName: string;
    /**
     * The session's channel. Documented as "SmartEdu" | "Onsite", but the live
     * API answers in Arabic ("وجاهي"), so neither value can be compared
     * against a bare English literal - see `isOnsiteSession`.
     */
    sessionType: string;
    /**
     * Attendance result. Same story: the live API sends "حاضر" here, not
     * "Present", and `statusText` repeats it rather than translating it. Use
     * `isPresent` rather than an equality check.
     */
    status: string;
    statusText: string;
    notes: string;
  }[];
}

/**
 * One recorded mark, as `/dashboard` and `/grades` both send it.
 *
 * Field names are captured from the live payload: the assessment is `examType`,
 * not `assessmentType`, and the grades matrix keys its columns on it.
 */
export interface GuardianGrade {
  gradeId?: number;
  subjectId: number;
  subjectName: string;
  /** "Activity" | "Monthly" | "Midterm" | "Final" - the untranslated key. */
  examType?: string;
  /** The same thing in Arabic, e.g. "نشاط". */
  examTypeText?: string;
  score: number;
  maxScore: number;
  scoreText?: string;
  percentage?: number;
  gradeLetter?: string;
  examDate?: string;
  examDateText?: string;
}

/**
 * A row of the final-exam timetable (`finalExamSchedule` on the dashboard,
 * `finalSchedule` on `/exams`).
 *
 * Not a `GuardianExam`: the timetable carries no `examId`, no status and no
 * score, only when the paper is sat. Typing it as one is what let the dashboard
 * key a list on `e.examId` - always `undefined`, and a React key warning on
 * every render.
 */
export interface GuardianFinalScheduleEntry {
  subjectId: number;
  subjectName: string;
  /** English day name, e.g. "Saturday". */
  dayName: string;
  date: string;
  dateText: string;
  timeText: string;
  durationMinutes: number;
}

/** GET /api/GuardianDashboard/grades/{studentId} */
export interface GuardianGrades {
  student: GuardianStudentRef;
  summary: {
    overallAverage: number;
    overallAverageText: string;
    gradeLetter: string;
    evaluationText: string;
    rank: number | null;
    totalStudentsInClass: number;
  };
  latestGrades: GuardianGrade[];
}

/** GET /api/GuardianDashboard/assignments/{studentId} */
export interface GuardianAssignments {
  student: GuardianStudentRef;
  filters: {
    academicYear: string | null;
    semester: string | null;
    subjectId: number | null;
    status: string | null;
  };
  summary: {
    totalAssignments: number;
    completed: number;
    inProgress: number;
    late: number;
  };
  assignments: {
    assignmentId: number;
    title: string;
    description: string;
    subjectId: number;
    subjectName: string;
    dueDate: string;
    dueDateText: string;
    timeText: string;
    status: string;
    statusText: string;
    isSubmitted: boolean;
    submittedAt: string | null;
    submittedAtText: string;
    notes: string;
  }[];
}

export interface GuardianExam {
  examId: number;
  /** Which table the row came from, e.g. "Quiz". */
  source: string;
  subjectId: number;
  subjectName: string;
  examType: string;
  examTypeText: string;
  examDate: string;
  dateText: string;
  timeText: string;
  durationMinutes: number;
  status: string;
  statusText: string;
  score: number;
  maxScore: number;
  scoreText: string;
}

/** GET /api/GuardianDashboard/exams/{studentId} */
export interface GuardianExams {
  student: Omit<GuardianStudentRef, "riskStatus">;
  summary: {
    totalExams: number;
    finalExams: number;
    midtermExams: number;
    monthlyExams: number;
    quizzes: number;
  };
  finalSchedule: GuardianFinalScheduleEntry[];
  /**
   * `examId` is unique only *within* a `source`: the seeded account returns
   * `examId: 2` twice, once from `Grade` and once from `Quiz`. Anything keying
   * or de-duplicating these rows has to use the pair, never the id alone.
   */
  exams: GuardianExam[];
}

/**
 * GET /api/GuardianDashboard/announcements
 *
 * `announcements` is empty in the seed data; item fields follow
 * `CreateAdminAnnouncementDto` and the teacher feed's own shape.
 */
export interface GuardianAnnouncements {
  totalAnnouncements: number;
  announcements: {
    announcementId: number;
    title: string;
    content: string;
    category: string;
    categoryText: string;
    createdAt: string;
    createdAtText: string;
    isImportant: boolean;
  }[];
}

/** GET /api/GuardianDashboard/settings */
export interface GuardianSettings {
  profile: {
    id: number;
    fullName: string;
    email: string;
    identifier: string;
    phoneNumber: string;
    relationshipToStudent: string;
    address: string;
    role: string;
    /**
     * The settings frame shows a join date. Nothing in the spec declares one -
     * `GuardianCreateDto` / `GuardianUpdateDto` have no such field and
     * `/api/Guardians/{id}` is undocumented and on the admin controller - so
     * these are declared optional and read defensively. The row is omitted
     * unless the live payload really carries a value.
     */
    createdAt?: string | null;
    joinedAt?: string | null;
  };
  linkedStudents: {
    id: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
    schoolName: string;
    riskStatus: string;
    statusText: string;
  }[];
  preferences: {
    language: string;
    languageText: string;
    theme: string;
    themeText: string;
  };
  security: {
    canChangePassword: boolean;
    activeSessionsAvailable: boolean;
    devicesTrackingAvailable: boolean;
  };
}

/** GET /api/GuardianDashboard/assignments/details/{assignmentId} */
export interface GuardianAssignmentDetail {
  assignment: {
    assignmentId: number;
    title: string;
    description: string;
    notes: string;
    subjectId: number;
    subjectName: string;
    dueDate: string;
    dueDateText: string;
    timeText: string;
    status: string;
    statusText: string;
    createdAt: string;
    createdAtText: string;
  };
  student: {
    studentId: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
    schoolName: string;
    riskStatus: string;
  };
  /** Four stages, each with its own Arabic label. */
  progress: {
    assigned: boolean;
    assignedText: string;
    inProgress: boolean;
    inProgressText: string;
    submitted: boolean;
    submittedText: string;
    completed: boolean;
    completedText: string;
  };
  submission: {
    submissionId: number;
    submittedAtText: string;
    grade: number | null;
    feedback: string;
  } | null;
  teacherNotes: string;
  attachments: { fileName: string; fileUrl: string }[];
}
