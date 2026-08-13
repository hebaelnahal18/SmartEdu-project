/**
 * Teacher portal response shapes, captured from the live API against the
 * seeded T300 account. Swagger declares all of them as bare `200 OK`.
 *
 * Every `/api/TeacherDashboard/*` response repeats the same `teacher` block,
 * which is why it is a named type rather than inlined five times.
 */

export interface TeacherIdentity {
  teacherId: number;
  fullName: string;
  specialization: string;
}

export interface TeacherClassRef {
  schoolClassId: number;
  className: string;
  gradeLevel: string;
  section: string;
  academicYear: string;
}

/** GET /api/TeacherDashboard/home */
export interface TeacherHome {
  teacher: TeacherIdentity;
  summary: {
    newMessages: number;
    studentsCount: number;
    assignmentsCount: number;
    attendancePercentage: number;
  };
  myClasses: {
    schoolClassId: number;
    className: string;
    subjectId: number;
    subjectName: string;
    studentsCount: number;
  }[];
  latestSubmissions: TeacherSubmission[];
  quickActions: { title: string; description: string; action: string }[];
  upcomingSchedule: {
    scheduleId: number;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    room: string;
    subjectName: string;
    className: string;
  }[];
}

/** GET /api/TeacherDashboard/latest-submissions */
export interface TeacherSubmission {
  id: number;
  studentName: string;
  submissionType: string;
  title: string;
  status: string;
  score: number;
  totalMarks: number;
  submittedAt: string;
}

/** GET /api/TeacherDashboard/classes */
export interface TeacherClasses {
  teacher: TeacherIdentity;
  totalSubjects: number;
  totalClasses: number;
  subjects: {
    subjectId: number;
    subjectName: string;
    classes: TeacherClassRef[];
  }[];
  classes: (TeacherClassRef & {
    subjectId: number;
    subjectName: string;
    studentsCount: number;
  })[];
}

/** GET /api/TeacherDashboard/students */
export interface TeacherStudents {
  teacher: TeacherIdentity;
  summary: {
    totalStudents: number;
    lowRiskStudents: number;
    mediumRiskStudents: number;
    highRiskStudents: number;
  };
  classes: TeacherClassRef[];
  totalResults: number;
  students: {
    studentId: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
    schoolClassId: number;
    displayClassName: string;
    status: string;
    statusText: string;
    academicPerformance: number;
    academicPerformanceText: string;
    riskStatus: string;
    riskText: string;
    joinedAt: string;
    joinedAtText: string;
  }[];
}

/** GET /api/TeacherDashboard/students/{studentId}/details */
export interface TeacherStudentDetail {
  teacher: TeacherIdentity;
  student: {
    studentId: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
    schoolClassId: number;
    displayClassName: string;
    riskStatus: string;
    riskText: string;
    status: string;
    statusText: string;
    joinedAt: string;
    joinedAtText: string;
    imageUrl: string;
  };
  academicOverview: {
    academicAverage: number;
    academicAverageText: string;
    attendancePercentage: number;
    attendanceText: string;
    completedAssignments: number;
    totalAssignments: number;
    assignmentsText: string;
    completedQuizzes: number;
    participation: string;
  };
  guardianInfo: {
    guardianId: number;
    fullName: string;
    phoneNumber: string;
    relationshipToStudent: string;
    address: string;
    email: string;
  } | null;
  quickActions: { title: string; action: string }[];
}

/** GET /api/TeacherDashboard/assignments */
export interface TeacherAssignments {
  teacher: TeacherIdentity;
  summary: {
    totalAssignments: number;
    submitted: number;
    waiting: number;
    late: number;
  };
  classes: TeacherClassRef[];
  totalResults: number;
  assignments: {
    assignmentId: number;
    assignmentGroupId: string;
    title: string;
    description: string;
    subjectId: number;
    subjectName: string;
    schoolClassId: number;
    className: string;
    dueDate: string;
    dueDateText: string;
    assignedStudentsCount: number;
    submittedCount: number;
    submittedText: string;
    status: string;
    statusText: string;
    progressPercentage: number;
    createdAt: string;
    createdAtText: string;
  }[];
}

/**
 * GET /api/TeacherDashboard/announcements
 *
 * `announcements` is empty in the seed data; the item fields follow
 * `CreateAdminAnnouncementDto` and the summary's own category names.
 */
export interface TeacherAnnouncements {
  teacher: TeacherIdentity;
  summary: {
    totalAnnouncements: number;
    importantAnnouncements: number;
    academicAnnouncements: number;
    administrativeAnnouncements: number;
    eventsAnnouncements: number;
  };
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

/** GET /api/TeacherDashboard/settings */
export interface TeacherSettings {
  profile: {
    teacherId: number;
    fullName: string;
    email: string;
    phoneNumber: string;
    specialization: string;
    identifier: string;
    role: string;
    joinedAt: string;
    joinedAtText: string;
    imageUrl: string;
  };
  notificationSettings: {
    messages: boolean;
    assignments: boolean;
    announcements: boolean;
    calendarReminders: boolean;
    studentSubmissions: boolean;
  };
  language: { value: string; text: string };
  appearance: { theme: string; themeText: string };
  accountSettings: {
    canChangePassword: boolean;
    twoFactorEnabled: boolean;
    activeSessionsAvailable: boolean;
  };
  privacy: {
    showProfile: boolean;
    emailPrivacy: boolean;
    dataSharing: boolean;
  };
}

/** GET /api/TeacherDashboard/lessons/{lessonId}/details */
export interface TeacherLessonDetail {
  teacher: TeacherIdentity;
  lesson: {
    lessonId: number;
    title: string;
    overview: string;
    lessonNumber: number;
    chapterNumber: number;
    imageUrl: string;
    createdAt: string;
    updatedAt: string;
    status: string;
    statusText: string;
    subjectId: number;
    subjectName: string;
    schoolClassId: number;
    className: string;
  };
  progress: {
    totalStudents: number;
    completedStudents: number;
    inProgressStudents: number;
    notStartedStudents: number;
    progressPercentage: number;
  };
  contentSummary: {
    videosCount: number;
    filesCount: number;
    quizzesCount: number;
    quizQuestionsCount: number;
  };
  videos: { contentId: number; title: string; contentType: string; fileUrl: string }[];
  files: { contentId: number; title: string; contentType: string; fileUrl: string }[];
  quizzes: {
    quizId: number;
    title: string;
    isPublished: boolean;
    timeLimitMinutes: number;
    questionsCount: number;
    totalMarks: number;
  }[];
}

/** GET /api/TeacherDashboard/lessons/{lessonId}/quiz */
export interface TeacherLessonQuiz {
  lesson: {
    lessonId: number;
    title: string;
    lessonNumber: number;
    chapterNumber: number;
    subjectName: string;
    className: string;
  };
  quiz: {
    quizId: number;
    title: string;
    isPublished: boolean;
    status: string;
    statusText: string;
    questionsCount: number;
    totalMarks: number;
    questions: {
      questionId: number;
      questionText: string;
      questionType: string;
      /* Singular here, unlike the quiz's own `totalMarks` and unlike the
         student-side question, which sends `marks`. */
      mark: number;
      answers: {
        answerId: number;
        answerText: string;
        isCorrect: boolean;
      }[];
    }[];
  } | null;
}

/* -------------------------------------------------------------------------
   Lesson assets, teacher side
   ------------------------------------------------------------------------- */

/**
 * The lesson header both asset endpoints repeat. `/videos` also carries the
 * publish status; `/files` does not.
 */
export interface TeacherAssetLesson {
  lessonId: number;
  title: string;
  subjectName: string;
  className: string;
  status?: string;
  statusText?: string;
}

/** GET /api/TeacherDashboard/lessons/{lessonId}/videos */
export interface TeacherLessonVideos {
  lesson: TeacherAssetLesson;
  totalVideos: number;
  videos: {
    contentId: number;
    lessonId: number;
    title: string;
    description: string;
    videoUrl: string;
    durationMinutes: number;
    viewsCount: number;
    createdAt: string;
    uploadDateText: string;
  }[];
}

/** GET /api/TeacherDashboard/lessons/{lessonId}/files */
export interface TeacherLessonFiles {
  lesson: TeacherAssetLesson;
  totalFiles: number;
  files: {
    contentId: number;
    lessonId: number;
    fileName: string;
    title: string;
    description: string;
    fileUrl: string;
    fileType: string;
    fileExtension: string;
    fileSizeMB: number;
    downloadsCount: number;
    createdAt: string;
    uploadDateText: string;
  }[];
}

/**
 * GET /api/TeacherDashboard/calendar?weekStart=YYYY-MM-DD
 *
 * The teacher's week as the schedule screen draws it. Unlike
 * `/api/Schedules/teacher/{id}`, which returns a recurring pattern keyed by
 * `dayOfWeek` with bare ids, this is resolved and dated: one row per occurrence
 * in the requested week, names already looked up, and a category on each item.
 *
 * Captured from the live T300 account; swagger declares the response as a bare
 * `200 OK`.
 */
export interface TeacherCalendarItem {
  /** Id within `type` - a LiveClass 1 and an Assignment 1 are different rows. */
  sourceId: number;
  /** e.g. "LiveClass" | "Assignment". */
  type: string;
  /** Arabic category name, as the legend lists it ("حصة مباشرة"). */
  categoryLabel: string;
  /** Stable key per category, for the tint ("live-class"). */
  colorKey: string;
  title: string;
  description: string;
  subjectId: number;
  subjectName: string;
  schoolClassId: number;
  className: string;
  /** The occurrence's own date, not a weekday name. */
  date: string;
  startTime: string;
  endTime: string;
}

export interface TeacherCalendar {
  teacherId: number;
  weekStart: string;
  weekEnd: string;
  totalItems: number;
  items: TeacherCalendarItem[];
}
