import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Icon, type IconName } from "@/components/icons";
import { TonePill } from "@/components/data/TonePill";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { TILE_TONE } from "@/components/data/tones";
import { useTeacherStudentDetail } from "@/hooks/api/useTeacher";
import { StudentRecordPanel } from "@/portals/teacher/components/StudentRecordPanel";
import { formatNumber } from "@/lib/format";
import { displayDate, statusLabel } from "@/lib/api-format";

const num = (n: number) => formatNumber(n, "arabic");

/**
 * The frame's tab strip.
 *
 * The overview is drawn from `/students/{id}/details`; the other three each
 * read their own shared controller - see `StudentRecordPanel`.
 */
const TABS = [
  { value: "overview", label: "نظرة عامة" },
  { value: "grades", label: "الدرجات" },
  { value: "attendance", label: "الحضور" },
  { value: "assignments", label: "الواجبات" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

/** Icon and tone per quick action, keyed by the API's own `action` verb. */
/* Keyed on the `action` values `/students/{id}/details` actually sends;
   anything unrecognised falls through to the generic icon. */
const ACTION_ICON: Record<string, IconName> = {
  SendGuardianMessage: "parents",
  ViewStudentMessages: "messages",
  AddNote: "add",
  DownloadStudentReport: "reports",
};

/** Only the two messaging actions have somewhere real to go. */
const ACTION_LINK: Record<string, string> = {
  SendGuardianMessage: "/teacher/messages",
  ViewStudentMessages: "/teacher/messages",
};

export default function TeacherStudentDetailPage() {
  const { studentId } = useParams();
  const id = Number(studentId);
  const query = useTeacherStudentDetail(Number.isFinite(id) ? id : undefined);
  const [tab, setTab] = useState<TabValue>("overview");

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="مسار التنقل" className="text-muted-foreground text-sm">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/teacher" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الرئيسية
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link to="/teacher/students" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الطلاب
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-foreground">
            {query.data?.student.fullName ?? "…"}
          </li>
        </ol>
      </nav>

      <Link
        to="/teacher/students"
        className="text-primary focus-visible:ring-ring flex items-center gap-2 self-start rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
      >
        <Icon name="arrowStart" size={16} />
        العودة للطلاب
      </Link>

      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-[120px] rounded-md" />
            <Skeleton className="h-11 w-80 rounded-sm" />
            <div className="grid gap-4 xl:grid-cols-2">
              <Skeleton className="h-64 rounded-md" />
              <Skeleton className="h-64 rounded-md" />
            </div>
          </div>
        }
      >
        {(data) => {
          const { student, academicOverview: overview, guardianInfo } = data;

          const metrics: {
            id: string;
            label: string;
            value: string;
            icon: IconName;
            tone: keyof typeof TILE_TONE;
          }[] = [
            {
              id: "average",
              label: "المعدل الأكاديمي",
              value: overview.academicAverageText,
              icon: "reports",
              tone: "violet",
            },
            {
              id: "attendance",
              label: "الحضور",
              value: overview.attendanceText,
              icon: "schedule",
              tone: "teal",
            },
            {
              id: "assignments",
              label: "الواجبات",
              value: overview.assignmentsText,
              icon: "assignments",
              tone: "blue",
            },
            {
              id: "quizzes",
              label: "الاختبارات المكتملة",
              value: num(overview.completedQuizzes),
              icon: "quizzes",
              tone: "yellow",
            },
            {
              id: "participation",
              label: "المشاركة",
              value: overview.participation,
              icon: "students",
              tone: "pink",
            },
          ];

          return (
            <>
              <section className="border-border bg-card flex flex-wrap items-center gap-4 rounded-md border p-5">
                <TonePill
                  tone={student.status === "Active" ? "success" : "neutral"}
                >
                  {statusLabel(student.status, student.statusText)}
                </TonePill>

                <div className="min-w-64 flex-1 text-start">
                  <div className="flex flex-wrap items-center justify-start gap-2">
                    <span className="text-muted-foreground bg-muted rounded-xs px-2 py-1 text-xs">
                      {student.studentNumber}
                    </span>
                    <span className="bg-surface-violet text-brand-violet rounded-xs px-2 py-1 text-xs">
                      {student.displayClassName || student.className}
                    </span>
                    <span className="bg-surface-blue text-brand-blue rounded-xs px-2 py-1 text-xs">
                      {student.gradeLevel}
                    </span>
                    <h2 className="text-xl font-bold">{student.fullName}</h2>
                  </div>

                  <dl className="text-muted-foreground mt-2 flex flex-wrap items-center justify-start gap-x-6 gap-y-1 text-sm">
                    {/* The frame showed birth date and gender; the API reports
                        neither here, so the row carries what it does send. */}
                    <span className="flex items-center gap-1.5">
                      {displayDate(student.joinedAtText)}
                      <Icon name="clock" size={15} />
                    </span>
                    <span className="flex items-center gap-1.5">
                      {student.riskText}
                      <Icon name="danger" size={15} />
                    </span>
                  </dl>
                </div>

                <Avatar className="size-16">
                  {student.imageUrl ? (
                    <AvatarImage src={student.imageUrl} alt="" />
                  ) : null}
                  <AvatarFallback>
                    {student.fullName.slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
              </section>

              {/* Radix hands back a bare `string`; the strip only ever renders
                  the four values above, so it is narrowed back here. */}
              <Tabs
                value={tab}
                onValueChange={(next) => setTab(next as TabValue)}
              >
                <TabsList>
                  {TABS.map((item) => (
                    <TabsTrigger key={item.value} value={item.value}>
                      {item.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              {tab !== "overview" ? (
                <StudentRecordPanel
                  studentId={Number.isFinite(id) ? id : undefined}
                  tab={tab}
                />
              ) : (
                <div className="grid items-start gap-4 xl:grid-cols-2">
                  <div className="order-2 flex flex-col gap-4 xl:order-1">
                    <section className="border-border bg-card rounded-md border p-5">
                      <h3 className="mb-4 flex items-center justify-start gap-2 text-base font-semibold">
                        نظرة أكاديمية وتحليلية
                        <Icon
                          name="reports"
                          size={18}
                          className="text-brand-violet"
                        />
                      </h3>

                      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {metrics.map((metric) => (
                          <li
                            key={metric.id}
                            className={cn(
                              "flex flex-col gap-2 rounded-sm p-3",
                              TILE_TONE[metric.tone],
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex size-7 items-center justify-center rounded-full bg-white/70">
                                <Icon name={metric.icon} size={15} />
                              </span>
                              <span className="text-foreground/70 text-xs">
                                {metric.label}
                              </span>
                            </div>
                            <p className="text-foreground text-start text-lg font-bold tabular-nums">
                              {metric.value}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </section>

                    {data.quickActions.length ? (
                      <section className="border-border bg-card rounded-md border p-5">
                        <h3 className="mb-4 flex items-center justify-start gap-2 text-base font-semibold">
                          إجراءات سريعة
                          <Icon
                            name="add"
                            size={18}
                            className="text-brand-violet"
                          />
                        </h3>

                        {/* The API suggests these actions but does not back all
                            of them: the two that are about messaging lead to
                            the messages screen, the way the dashboard's own
                            quick actions are links. `AddNote` and
                            `DownloadStudentReport` have no endpoint anywhere in
                            Swagger, so they are inert rather than silently
                            swallowing a click. */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          {data.quickActions.map((action) => {
                            const to = ACTION_LINK[action.action];
                            const icon = (
                              <Icon
                                name={ACTION_ICON[action.action] ?? "add"}
                                size={16}
                              />
                            );

                            return to ? (
                              <Button
                                key={action.action}
                                asChild
                                variant="outline"
                                size="sm"
                                className="justify-between"
                              >
                                <Link to={to}>
                                  {action.title}
                                  {icon}
                                </Link>
                              </Button>
                            ) : (
                              <Button
                                key={action.action}
                                variant="outline"
                                size="sm"
                                className="justify-between"
                                disabled
                                title="هذا الإجراء غير متاح حاليًا"
                              >
                                {action.title}
                                {icon}
                              </Button>
                            );
                          })}
                        </div>
                      </section>
                    ) : null}
                  </div>

                  <section className="border-border bg-card order-1 rounded-md border p-5 xl:order-2">
                    <h3 className="mb-4 flex items-center justify-start gap-2 text-base font-semibold">
                      معلومات ولي الأمر
                      <Icon
                        name="parents"
                        size={18}
                        className="text-brand-violet"
                      />
                    </h3>

                    {guardianInfo ? (
                      <ul className="flex flex-col gap-4">
                        <li className="border-border flex flex-col gap-3 rounded-sm border p-4">
                          <div className="flex items-center gap-3">
                            <div className="min-w-0 flex-1 text-start">
                              <p className="text-base font-semibold">
                                {guardianInfo.fullName}
                              </p>
                              <p className="text-primary text-sm">
                                {guardianInfo.relationshipToStudent}
                              </p>
                            </div>
                            <Avatar className="size-11">
                              <AvatarFallback>
                                {guardianInfo.fullName.slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                          </div>

                          <dl className="text-muted-foreground flex flex-col items-end gap-1 text-sm">
                            <div className="flex items-center gap-2">
                              <dd dir="ltr">{guardianInfo.phoneNumber}</dd>
                              <Icon name="parents" size={15} />
                            </div>
                            <div className="flex items-center gap-2">
                              <dd dir="ltr">{guardianInfo.email}</dd>
                              <Icon name="mail" size={15} />
                            </div>
                          </dl>

                          <div className="grid grid-cols-2 gap-2">
                            <Button variant="outline" size="sm" asChild>
                              <Link to="/teacher/messages">
                                <Icon name="messages" size={15} />
                                إرسال رسالة
                              </Link>
                            </Button>
                            <Button variant="secondary" size="sm" asChild>
                              <a href={`tel:${guardianInfo.phoneNumber}`}>
                                <Icon name="parents" size={15} />
                                اتصال
                              </a>
                            </Button>
                          </div>
                        </li>
                      </ul>
                    ) : (
                      <EmptyState message="لا توجد بيانات ولي أمر مسجلة" />
                    )}
                  </section>
                </div>
              )}
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
