

/**
 * Student portal response shapes, captured from the live API against the
 * seeded S400 account. Swagger declares all of them as bare `200 OK`.
 */

/** The signed-in student, repeated at the head of most of these payloads. */
export interface StudentRef {
  id: number;
  fullName: string;
  studentNumber: string;
  gradeLevel: string;
  className: string;
  riskStatus: string;
  imageUrl: string;
}

/** GET /api/StudentDashboard/my-dashboard */
export interface StudentDashboard {
  student: StudentRef;
  progressive: {
    level: string;
    totalExperiencePoints: number;
    daySequence: number;
    completionRate: number;
    pendingAssignments: number;
    completedAssignments: number;
    badgesCount: number;
  };
  ratings: {
    studyEvaluation: number;
    activityParticipation: number;
    academicEvaluation: number;
    totalRate: number;
  };
  weeklyExperiencePoints: { day: string; date: string; xp: number }[];
  badges: {
    id?: number;
    name: string;
    description: string;
    imageUrl: string;
    earnedAt: string;
  }[];
  league: string;
}

/** One lesson in the ordered path; also the shape of `currentLesson`. */
export interface LearningPathNode {
  lessonId: number;
  orderNumber: number;
  chapterNumber: number;
  lessonNumber: number;
  title: string;
  subjectId: number;
  subjectName: string;
  status: string;
  isCompleted: boolean;
  isLocked: boolean;
  canStart: boolean;
  statusTextAr: string;
  statusTextEn: string;
}

/** GET /api/StudentDashboard/learning-path */
export interface LearningPath {
  student: StudentRef;
  summary: {
    totalLessons: number;
    completedLessons: number;
    remainingLessons: number;
    learningProgress: number;
  };
  currentLesson: LearningPathNode | null;
  learningPath: LearningPathNode[];
}

export interface LeaderboardEntry {
  rank: number;
  studentId: number;
  fullName: string;
  studentNumber: string;
  gradeLevel: string;
  className: string;
  imageUrl: string;
  totalExperiencePoints: number;
  level: string;
  league: string;
  isCurrentStudent: boolean;
}

/** GET /api/StudentDashboard/leaderboard */
export interface Leaderboard {
  league: string;
  currentStudent: LeaderboardEntry | null;
  topStudents: LeaderboardEntry[];
  otherStudents: LeaderboardEntry[];
  leaderboard: LeaderboardEntry[];
}

export interface StudentAssignmentRow {
  assignmentId: number;
  title: string;
  description: string;
  subjectId: number;
  subjectName: string;
  assignmentGroupId: string;
  questionsCount: number;
  dueDate: string;
  isCompleted: boolean;
  completedDate: string | null;
  notes: string;
  status: string;
  /** Built in English by the API ("4 day(s)"); rebuilt for display. */
  remainingTime: string;
  hasSubmission: boolean;
  submissionId: number;
  fileUrl: string;
}

/** GET /api/StudentDashboard/my-assignments */
export interface StudentAssignments {
  student: {
    studentId: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
  };
  summary: {
    totalAssignments: number;
    completedAssignments: number;
    pendingAssignments: number;
    overdueAssignments: number;
  };
  subjects: { subjectId: number; subjectName: string; code: string }[];
  assignments: StudentAssignmentRow[];
}

/** GET /api/StudentDashboard/assignments/{assignmentId} */
export interface StudentAssignmentDetail {
  assignment: {
    id: number;
    title: string;
    description: string;
    dueDate: string;
    dueDateText: string;
    notes: string;
    subjectId: number;
    subjectName: string;
    status: string;
    statusTextAr: string;
  };
  submission: {
    id: number;
    fileUrl: string;
    submittedAt: string;
    submittedAtText: string;
    grade: number | null;
    feedback: string;
  } | null;
}

export interface RevisionCard {
  cardId: number;
  subjectId: number;
  subjectName: string;
  question: string;
  answer: string;
  /**
   * The vocabulary screens read the card as a headword and a gloss, while
   * `/api/StudentRevision/cards` answers `question` / `answer` on the seeded
   * maths deck. Both spellings are declared because the screens are typed
   * against the first pair and the endpoint returns the second.
   */
  word: string;
  meaning: string;
  imageUrl: string;
  audioUrl: string;
  isSaved: boolean;
}

/** GET /api/StudentRevision/cards */
export interface RevisionCards {
  totalCards: number;
  cards: RevisionCard[];
}

export interface RevisionList {
  listId: number;
  name: string;
  description: string;
  cardsCount: number;
  imageUrl: string;
  createdAt: string;
  cards?: RevisionCard[];
}

/** GET /api/StudentRevision/lists */
export interface RevisionLists {
  totalLists: number;
  lists: RevisionList[];
}

/* -------------------------------------------------------------------------
   Quizzes, from the student's side
   ------------------------------------------------------------------------- */

/** GET /api/Quizzes/student/available */
export interface AvailableQuizzes {
  student: {
    id: number;
    fullName: string;
    studentNumber: string;
    gradeLevel: string;
    className: string;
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
    totalMarks: number;
    timeLimitMinutes: number;
    timeText: string;
    isSubmitted: boolean;
    status: string;
    statusText: string;
  }[];
}

/** GET /api/Quizzes/student/details/{quizId} */
export interface QuizDetails {
  quiz: {
    quizId: number;
    quizTitle: string;
    lessonId: number;
    lessonTitle: string;
    subjectId: number;
    subjectName: string;
    timeLimitMinutes: number;
    timeText: string;
    questionsCount: number;
    totalMarks: number;
    alreadySubmitted: boolean;
  };
  questions: {
    questionNumber: number;
    questionId: number;
    questionText: string;
    questionType: string;
    marks: number;
    /** `isCorrect` is deliberately absent here - it is not sent to students. */
    answers: { answerId: number; answerText: string }[];
  }[];
}
