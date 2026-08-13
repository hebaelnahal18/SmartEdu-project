/**
 * Every React Query key in the app, in one place.
 *
 * Keys are built here rather than inline so an invalidation after a mutation
 * cannot miss a cache entry through a typo, and so the prefix relationships
 * are visible instead of accidental.
 *
 * Two rules hold throughout:
 *
 * 1. **Every key, including the prefixes used for invalidation, is defined
 *    here.** A list that varies by filters exposes both `all()` - the prefix
 *    that matches every filter set - and `list(filters)` - one exact result.
 *    Writing `["admin", "students"]` at a call site to catch them all is how
 *    a key and its invalidation drift apart.
 *
 * 2. **Nesting is deliberate.** React Query matches by prefix, so a key that
 *    happens to start with another key is invalidated along with it. Things
 *    that should refresh together are nested on purpose (`lesson.all(id)`
 *    covers a lesson's detail, quiz and assets); things that should not are
 *    siblings, so `lesson.detail(id)` is a leaf and not the lesson prefix.
 */
export const queryKeys = {
  student: {
    dashboard: () => ["student", "dashboard"] as const,
    learningPath: () => ["student", "learning-path"] as const,
    /**
     * One lesson's content, as the Learning screens read it.
     *
     * A sibling of `shared.lesson`, not the same key: that one is
     * `/api/Lessons/{id}/details` as any role sees it, while this is whatever
     * the learning repository answers - the demo catalogue today. Sharing a key
     * would let one source serve the other's cache entry.
     */
    lesson: (id: number) => ["student", "learning-lesson", id] as const,
    leaderboard: () => ["student", "leaderboard"] as const,
    assignments: () => ["student", "assignments"] as const,
    assignment: (id: number) => ["student", "assignment", id] as const,
    /**
     * `/api/StudentRevision/cards` filters by `subjectId`, so the subject is
     * part of the cache identity - one static key for every course is how the
     * deck ended up showing another subject's words. `all()` is the prefix a
     * mutation invalidates; `list()` with no argument is the unfiltered deck.
     */
    revisionCards: {
      all: () => ["student", "revision", "cards"] as const,
      list: (subjectId?: number) =>
        ["student", "revision", "cards", subjectId ?? null] as const,
    },
    savedCards: () => ["student", "revision", "saved"] as const,
    revisionLists: () => ["student", "revision", "lists"] as const,
    quizzes: () => ["student", "quizzes"] as const,
    quiz: (id: number) => ["student", "quiz", id] as const,
  },

  teacher: {
    home: () => ["teacher", "home"] as const,
    classes: () => ["teacher", "classes"] as const,
    /**
     * One student, as the teacher sees them. `all(id)` is the prefix for
     * "anything about this student"; the four faces below are siblings so the
     * detail header and a tab's rows can be refreshed apart.
     */
    student: {
      all: (id: number) => ["teacher", "student", id] as const,
      detail: (id: number) => ["teacher", "student", id, "detail"] as const,
      grades: (id: number) => ["teacher", "student", id, "grades"] as const,
      attendance: (id: number) =>
        ["teacher", "student", id, "attendance"] as const,
      submissions: (id: number) =>
        ["teacher", "student", id, "submissions"] as const,
    },
    announcements: () => ["teacher", "announcements"] as const,
    settings: () => ["teacher", "settings"] as const,
    latestSubmissions: () => ["teacher", "latest-submissions"] as const,
    /**
     * Keyed by the week: the calendar endpoint answers per `weekStart`, so the
     * week has to be part of the identity or every week would share one cache
     * entry. `all()` is the prefix a mutation invalidates - setting an
     * assignment dates it, and the week it lands in is not knowable from here.
     */
    calendar: {
      all: () => ["teacher", "calendar"] as const,
      week: (weekStart: string) =>
        ["teacher", "calendar", weekStart] as const,
    },
    lessons: (classId: number, subjectId: number) =>
      ["teacher", "lessons", classId, subjectId] as const,

    /** Server-filtered; `all()` is what a mutation invalidates. */
    students: {
      all: () => ["teacher", "students"] as const,
      list: (filters?: unknown) =>
        ["teacher", "students", filters ?? null] as const,
    },
    assignments: {
      all: () => ["teacher", "assignments"] as const,
      list: (filters?: unknown) =>
        ["teacher", "assignments", filters ?? null] as const,
    },

    /**
     * One lesson's three faces. `all(id)` is the prefix for "anything about
     * this lesson"; the rest are siblings so they can be refreshed apart.
     */
    lesson: {
      all: (id: number) => ["teacher", "lesson", id] as const,
      detail: (id: number) => ["teacher", "lesson", id, "detail"] as const,
      quiz: (id: number) => ["teacher", "lesson", id, "quiz"] as const,
      assets: (id: number, kind: "videos" | "files") =>
        ["teacher", "lesson", id, "assets", kind] as const,
    },
  },

  guardian: {
    children: () => ["guardian", "children"] as const,
    /** `/api/Students/{id}` read with the guardian's token - see the service. */
    childRecord: (studentId: number) =>
      ["guardian", "child-record", studentId] as const,
    dashboard: (studentId: number) =>
      ["guardian", "dashboard", studentId] as const,
    attendance: (studentId: number) =>
      ["guardian", "attendance", studentId] as const,
    grades: (studentId: number) => ["guardian", "grades", studentId] as const,
    assignments: (studentId: number) =>
      ["guardian", "assignments", studentId] as const,
    assignmentDetail: (assignmentId: number) =>
      ["guardian", "assignment", assignmentId] as const,
    exams: (studentId: number) => ["guardian", "exams", studentId] as const,
    announcements: () => ["guardian", "announcements"] as const,
    settings: () => ["guardian", "settings"] as const,
  },

  admin: {
    summary: () => ["admin", "summary"] as const,
    reports: () => ["admin", "reports"] as const,
    subjectSuccessRates: () => ["admin", "subject-success-rates"] as const,
    levelDistribution: () => ["admin", "student-level-distribution"] as const,
    announcements: () => ["admin", "announcements"] as const,
    notifications: () => ["admin", "notifications"] as const,
    profile: () => ["admin", "profile"] as const,
    site: () => ["admin", "site"] as const,

    /* The management lists, each filterable. */
    /**
     * `record(id)` is the stored entity behind a row, read only while its edit
     * form is open. Singular, so it is not a prefix of the plural list key:
     * refreshing the table must not refetch a record nobody is editing.
     */
    students: {
      all: () => ["admin", "students"] as const,
      list: (params?: unknown) => ["admin", "students", params ?? null] as const,
      record: (id: number) => ["admin", "student", id] as const,
    },
    teachers: {
      all: () => ["admin", "teachers"] as const,
      list: (params?: unknown) => ["admin", "teachers", params ?? null] as const,
      record: (id: number) => ["admin", "teacher", id] as const,
    },
    guardians: {
      all: () => ["admin", "guardians"] as const,
      list: (params?: unknown) =>
        ["admin", "guardians", params ?? null] as const,
    },
    /** `/api/SchoolClasses` - the option list the creation forms read. */
    schoolClasses: () => ["admin", "school-classes"] as const,
    lessons: {
      all: () => ["admin", "lessons"] as const,
      list: (params?: unknown) => ["admin", "lessons", params ?? null] as const,
    },
    quizzes: {
      all: () => ["admin", "quizzes"] as const,
      list: (params?: unknown) => ["admin", "quizzes", params ?? null] as const,
    },
    assignments: {
      all: () => ["admin", "assignments"] as const,
      list: (params?: unknown) =>
        ["admin", "assignments", params ?? null] as const,
    },
  },

  shared: {
    conversations: () => ["messages", "conversations"] as const,
    conversation: (id: number) => ["messages", "conversation", id] as const,
    /** `/api/Lessons/{id}/details` - read by students and teachers alike. */
    lesson: (id: number) => ["lesson", id, "detail"] as const,
    /** `/api/Notifications` - the signed-in account's own notifications. */
    notifications: () => ["notifications"] as const,
    /**
     * `/api/Assignments/{id}` - the stored record behind a row, read only while
     * an edit form is open. Shared rather than per-portal: the teacher's table
     * and the admin's list different endpoints but edit the same record.
     *
     * Deliberately not nested under either portal's `assignments` prefix -
     * refreshing a table should not refetch a record nobody is editing.
     */
    assignment: (id: number) => ["assignment", id] as const,
  },
} as const;
