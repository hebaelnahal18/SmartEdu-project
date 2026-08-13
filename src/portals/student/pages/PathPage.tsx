import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { useLearningPath } from "@/hooks/api/useStudent";
import {
  MessageFab,
  PathDots,
  PathNodeMark,
  PathRule,
  PILL_HALF,
  ProgressCard,
  RULE_HALF,
  StageMarker,
} from "@/portals/student/components/PathParts";
import { u } from "@/portals/student/unit";
import { UnlockLessonSheet } from "@/portals/student/components/UnlockLessonSheet";
import lessonPeak from "@/assets/student/lesson-peak.svg";
import nodePlay from "@/assets/student/node-play.svg";
import nodeLockA from "@/assets/student/node-lock-a.svg";
import nodeLockB from "@/assets/student/node-lock-b.svg";
import nodeLockC from "@/assets/student/node-lock-c.svg";

/**
 * The lesson path inside a subject (`1913:937`, "بوابة الطالب 2").
 *
 * The same chrome and progress card as the learn tab, on the same plain white,
 * then two stacked columns: a dotted run under the stage marker, and below the
 * subject's peak
 * the lesson nodes - one open, four locked - with another dotted run between
 * each pair and one after the last.
 *
 * Both columns are flex stacks in the frame rather than absolute placements, so
 * they are stacks here too. Every `top` is the frame's own minus the 100px top
 * bar.
 *
 * The frame's four lock nodes use three different exports; the last two share
 * one. They are kept apart rather than collapsed into a single icon.
 */
/**
 * Lock artwork, cycled by position. The frame's four lock nodes use three
 * different exports and the last two share one; that sequence is reproduced
 * rather than collapsed into a single icon. An unlocked lesson always draws
 * `nodePlay` instead.
 */
const LOCK_ART = [nodeLockA, nodeLockB, nodeLockC, nodeLockC];

/* The node column's own geometry, from the frame: it starts at 620, and each
   entry is a 113-tall dotted run above a 100 node with an 11 gap either side.
   Named here because the page's height is derived from them - see below. */
const NODES_TOP = 620;
const DOTS_HEIGHT = 113;
const NODE_PITCH = DOTS_HEIGHT + 100;
const NODE_GAP = 11 * 2;
const NODES_END_PAD = 80;

export default function StudentPathPage() {
  const navigate = useNavigate();
  const { subjectId } = useParams();
  const query = useLearningPath();
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  /* This subject's own next lesson - the first one on it that is open and
     unfinished. Scoped to the route's subject, not the account's overall
     `currentLesson`: the six subjects advance independently, so the lesson in
     reach on the maths path is not the one in reach on the Arabic path.
     Read out here rather than inside the boundary because the locked sheet is
     a sibling of it and needs the same node. */
  const wantedSubject = Number(subjectId);
  const current =
    (query.data?.learningPath ?? [])
      .filter((node) =>
        Number.isFinite(wantedSubject) ? node.subjectId === wantedSubject : true,
      )
      .find((node) => !node.isCompleted && !node.isLocked) ?? null;

  /* The frame is 1768 tall around its own five lock nodes. The node column is
     absolutely positioned, so it contributes no height of its own and a subject
     with more lessons than the frame drew simply ran off the bottom of the
     page - past the tab bar, with no room made for it. The height is measured
     from the column's own pitch instead, and never falls below the frame's. */
  const shownCount = (query.data?.learningPath ?? []).filter((node) =>
    Number.isFinite(wantedSubject) ? node.subjectId === wantedSubject : true,
  ).length;
  const columnEnd =
    NODES_TOP + shownCount * (NODE_PITCH + NODE_GAP) + DOTS_HEIGHT + NODES_END_PAD;

  return (
    <div
      className="se-path relative w-full"
      style={{ height: u(Math.max(1768, columnEnd)) }}
    >
      <QueryBoundary
        query={query}
        fallback={
          <>
            <ProgressCard top={31} value={null} title="رحلة الانطلاق في التعلم :" />
            <div
              className="absolute flex flex-col items-center"
              style={{ left: u(680), top: u(203), width: u(80), gap: u(10) }}
            >
              <PathDots />
              <StageMarker stage={1} wideRing />
            </div>
          </>
        }
      >
        {(data) => {
          /* The route names a subject; with none, the path's first subject
             stands in, which is what the tab links to anyway. */
          const wanted = Number(subjectId);
          const lessons = data.learningPath.filter((l) =>
            Number.isFinite(wanted) ? l.subjectId === wanted : true,
          );
          const subjectName =
            lessons[0]?.subjectName ?? data.learningPath[0]?.subjectName ?? "";

          return (
            <>
              <ProgressCard
                top={31}
                value={data.summary.learningProgress}
                title="رحلة الانطلاق في التعلم :"
              />

              {/* Stage marker column: one dotted run, then the marker. */}
              <div
                className="absolute flex flex-col items-center"
                style={{ left: u(680), top: u(203), width: u(80), gap: u(10) }}
              >
                <PathDots />
                <StageMarker stage={1} wideRing />
              </div>

              {/* The subject's peak and its label, with a rule out to either
                  side. */}
              <img
                src={lessonPeak}
                alt=""
                className="absolute select-none"
                style={{ left: u(635), top: u(423), width: u(170), height: u(161.644) }}
              />
              <div
                aria-hidden
                className="absolute bg-[#1684ff]"
                style={{
                  left: "50%",
                  translate: "-50%",
                  top: u(546),
                  width: u(274),
                  height: u(57),
                  borderRadius: u(30),
                }}
              />
              <p
                className="absolute font-medium whitespace-nowrap text-white"
                style={{
                  left: "50%",
                  translate: "-50%",
                  top: u(565),
                  fontSize: u(24),
                  lineHeight: u(21),
                }}
              >
                {subjectName}
              </p>
              {/* Stopping on the pill's edges, not tucked under it the way the
                  frame draws them - the pill is painted before these, so a
                  rule that ran under it would run straight across it. */}
              <PathRule top={575} left={u(0)} width={RULE_HALF} />
              <PathRule
                top={575}
                left={`calc(50% + ${u(PILL_HALF)})`}
                width={RULE_HALF}
              />

              <div
                className="absolute flex flex-col items-center"
                style={{ left: u(670), top: u(620), width: u(100), gap: u(11) }}
              >
                {lessons.map((lesson, i) => (
                  <div key={lesson.lessonId} className="contents">
                    <PathDots />
                    <PathNodeMark
                      src={
                        lesson.isLocked
                          ? LOCK_ART[i % LOCK_ART.length]
                          : nodePlay
                      }
                      /* Three states, three readings. The padlock and the tick
                         are the frame's own two arts; the ring marks the one
                         lesson in reach, which the two arts alone could not
                         distinguish from an already-finished one. The state is
                         also on the label, from the node's own `statusTextAr`,
                         so it does not rest on colour or artwork alone. */
                      current={lesson.lessonId === current?.lessonId}
                      label={`${lesson.title} - ${lesson.statusTextAr}`}
                      onSelect={
                        lesson.isLocked
                          ? (element) => {
                              trigger.current = element;
                              setUnlocking(lesson.title);
                            }
                          : /* The lesson's own gate. This read
                               `/student/gate/${lessonId}`, which matches none of
                               the three gate routes - so every tap on an
                               unlocked node landed on the 404 page. */
                            () =>
                              navigate(
                                `/student/gate/watch/${lesson.lessonId}`,
                              )
                      }
                    />
                  </div>
                ))}
                <PathDots />
              </div>

              {lessons.length === 0 ? (
                <div className="absolute inset-x-0" style={{ top: u(700) }}>
                  <EmptyState message="لا توجد دروس في هذه المادة بعد" />
                </div>
              ) : null}

              <MessageFab />
            </>
          );
        }}
      </QueryBoundary>

      {/* Tapping a locked lesson.
          It does not open - locking is sequential, and the only thing that
          moves it is finishing the lesson before it. So the sheet explains
          that, and its action goes to the lesson that is actually in reach.
          The frame's own sheet, at its own geometry and type; only the two
          strings differ, because the frame's promise to unlock a lesson is
          something neither the demo nor the API can perform. */}
      <UnlockLessonSheet
        lesson={unlocking ?? ""}
        title="أكمل الدرس السابق أولاً"
        confirmLabel="متابعة الدرس الحالي"
        open={unlocking !== null}
        onOpenChange={(open) => {
          if (!open) setUnlocking(null);
        }}
        onConfirm={() => {
          setUnlocking(null);
          navigate(
            current ? `/student/gate/watch/${current.lessonId}` : "/student/path",
          );
        }}
        returnFocusTo={trigger}
      />
    </div>
  );
}
