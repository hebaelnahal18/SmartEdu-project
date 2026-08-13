import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { useLearningPath } from "@/hooks/api/useStudent";
import {
  MessageFab,
  PathDots,
  PathRule,
  PeakNode,
  PILL_HALF,
  ProgressCard,
  RULE_HALF,
  StageMarker,
} from "@/portals/student/components/PathParts";
import { u } from "@/portals/student/unit";
import peak1 from "@/assets/student/peak-1.svg";
import peak2 from "@/assets/student/peak-2.svg";
import peak3 from "@/assets/student/peak-3.svg";
import peak4 from "@/assets/student/peak-4.svg";
import peak5 from "@/assets/student/peak-5.svg";
import peak6 from "@/assets/student/peak-6.svg";

/**
 * The learn tab (`1913:649`, "بوابة الطالب 1").
 *
 * Six subjects strung down the artboard's centre line with the stage markers
 * between them, on plain white. Every offset below is the frame's own, shifted
 * up by the 100px top bar - a `top` here is the frame's `top` minus 100 - and
 * the page ends at 2228 so the tab bar lands on the frame's 2328.
 *
 * The frame is not regular, and it is not tidied up here: the pills sit at +0,
 * +0, +0, +2, -2 and -2 from the centre line, the peaks at +35, +35, +35, +37,
 * +33 and +33 from the 41.67% line, the left-hand rules start at 0, 0, 0, 2, -2
 * and -2, and the fifth right-hand rule is off level by 0.19 degrees.
 *
 * The six entries are **slots**, not content: the subjects that fill them come
 * from `/api/StudentDashboard/learning-path`, grouped by subject in path
 * order. A student enrolled in fewer than six subjects uses the first N slots
 * and the trailing markers move up to meet them, so the composition never ends
 * in a band of empty artboard.
 */
const SUBJECT_SLOTS = [
  {
    peakSrc: peak1,
    peakTop: 422,
    peakLeft: 35,
    pillTop: 545,
    pillHeight: 61,
    pillLeft: 0,
    labelTop: 565,
  },
  {
    peakSrc: peak2,
    peakTop: 659,
    peakLeft: 35,
    pillTop: 787,
    pillHeight: 57,
    pillLeft: 0,
    labelTop: 805,
  },
  {
    peakSrc: peak3,
    peakTop: 904,
    peakLeft: 35,
    pillTop: 1027,
    pillHeight: 57,
    pillLeft: 0,
    labelTop: 1045,
  },
  {
    peakSrc: peak4,
    peakTop: 1137,
    peakLeft: 37,
    pillTop: 1261,
    pillHeight: 57,
    pillLeft: 2,
    labelTop: 1279,
  },
  {
    peakSrc: peak5,
    peakTop: 1389,
    peakLeft: 33,
    pillTop: 1514,
    pillHeight: 57,
    pillLeft: -2,
    labelTop: 1532,
  },
  {
    peakSrc: peak6,
    peakTop: 1649,
    peakLeft: 33,
    pillTop: 1775,
    pillHeight: 57,
    pillLeft: -2,
    labelTop: 1793,
  },
];

/**
 * Rule pairs, in frame order.
 *
 * Only the `top` is the rule's own. The frame tucks both ends well under the
 * pill - 30 past its left edge, 63 past its right - and then covers them with
 * it, which works in a file where the pill is painted after its own rules and
 * not here, where every rule is painted after every pill. So each end is taken
 * from the pill it meets instead of from the frame, and the line stops on the
 * edge rather than crossing it.
 *
 * The group's own nudge - the ±2 the frame gives slots 4, 5 and 6, which moves
 * the pill and both its rules together - comes from the slot's `pillLeft`.
 */
const RULES = [
  { top: 579 },
  { top: 816 },
  { top: 1056 },
  { top: 1290 },
  { top: 1543, rotate: 0.19 },
  { top: 1804 },
];

export default function StudentHomePage() {
  const query = useLearningPath();

  return (
    <div className="se-path relative w-full" style={{ height: u(2228) }}>
      <QueryBoundary
        query={query}
        fallback={
          <>
            <ProgressCard top={31} value={null} title="رحلة الانطلاق في التعلم :" />
            <PathDots top={193} />
            <StageMarker stage={1} top={316} />
          </>
        }
      >
        {(data) => {
          /* One entry per subject, in the order the path first reaches it. */
          const subjects: { id: number; label: string }[] = [];
          for (const lesson of data.learningPath) {
            if (!subjects.some((s) => s.id === lesson.subjectId)) {
              subjects.push({ id: lesson.subjectId, label: lesson.subjectName });
            }
          }
          const shown = subjects.slice(0, SUBJECT_SLOTS.length);

          /* The frame runs the tail (dots, stage 2, stage 3) below the sixth
             rule. With fewer subjects those anchors shift up by the rules the
             frame did not need, keeping the frame's own spacing. */
          const lastRule = RULES[Math.max(shown.length - 1, 0)].top;
          const shift = RULES[RULES.length - 1].top - lastRule;

          return (
            <>
              <ProgressCard
                top={31}
                value={data.summary.learningProgress}
                title="رحلة الانطلاق في التعلم :"
              />

              <PathDots top={193} />
              <StageMarker stage={1} top={316} />

              {shown.length === 0 ? (
                <div
                  className="absolute inset-x-0"
                  style={{ top: u(460) }}
                >
                  <EmptyState message="لا توجد دروس متاحة بعد" />
                </div>
              ) : null}

              {shown.map((subject, i) => {
                const slot = SUBJECT_SLOTS[i];
                return (
                  <PeakNode
                    key={subject.id}
                    peakSrc={slot.peakSrc}
                    peakTop={slot.peakTop}
                    peakLeft={slot.peakLeft}
                    pillTop={slot.pillTop}
                    pillLeft={slot.pillLeft}
                    pillHeight={slot.pillHeight}
                    labelTop={slot.labelTop}
                    label={subject.label}
                    to={`/student/path/${subject.id}`}
                  />
                );
              })}

              {RULES.slice(0, shown.length).map((rule, i) => {
                const nudge = SUBJECT_SLOTS[i].pillLeft;
                return (
                  <div key={rule.top} className="contents">
                    <PathRule
                      top={rule.top}
                      left={u(nudge)}
                      width={RULE_HALF}
                    />
                    <PathRule
                      top={rule.top}
                      left={`calc(50% + ${u(nudge + PILL_HALF)})`}
                      width={RULE_HALF}
                      rotate={rule.rotate}
                    />
                  </div>
                );
              })}

              <PathDots top={1845 - shift} />
              <StageMarker stage={2} top={1968 - shift} />
              {/* This run alone is 3 left of the other two, and stage 3 is 3
                  left of the other two markers - the frame's own drift down
                  the tail, kept rather than squared up. */}
              <PathDots
                top={2061 - shift}
                left={`calc(41.67% + ${u(105)})`}
              />
              <StageMarker stage={3} top={2184 - shift} centreOffset={77} />

              <MessageFab />
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
