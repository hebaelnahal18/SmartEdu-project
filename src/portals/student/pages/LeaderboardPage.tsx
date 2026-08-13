import { Icon } from "@/components/icons";
import coinSrc from "@/assets/student/coin.webp";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { useLeaderboard, useStudentDashboard } from "@/hooks/api/useStudent";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import type { LeaderboardEntry } from "@/api/types/student";

const num = (n: number) => formatNumber(n, "arabic");

/**
 * Ordered from the current league outward. In RTL the first entry renders at
 * the right edge, which is where the file puts the unlocked badge.
 *
 * The tiers are the product's own ladder, not an endpoint - the API reports
 * only which one the student is in (`league: "Bronze League"`), so the list
 * stays here and `LEAGUE_ID` maps the API's name onto it.
 */
const LEAGUES = [
  { id: "bronze", label: "دوري البرونز" },
  { id: "silver", label: "الدوري الفضي" },
  { id: "amethyst", label: "دوري الجمشت" },
  { id: "emerald", label: "دوري الزمرد" },
  { id: "sapphire", label: "دوري السافير" },
  { id: "ruby", label: "دوري الياقوت" },
  { id: "diamond", label: "دوري الألماس" },
] as const;

const LEAGUE_ID: Record<string, string> = {
  "Bronze League": "bronze",
  "Silver League": "silver",
  "Amethyst League": "amethyst",
  "Emerald League": "emerald",
  "Sapphire League": "sapphire",
  "Ruby League": "ruby",
  "Diamond League": "diamond",
};

const PODIUM_STYLE: Record<number, { height: string; fill: string }> = {
  1: { height: "h-64", fill: "bg-gradient-to-b from-primary to-brand-blue-100" },
  2: { height: "h-52", fill: "bg-gradient-to-b from-brand-teal to-brand-teal-50" },
  3: { height: "h-44", fill: "bg-gradient-to-b from-brand-teal to-brand-teal-50" },
};

/**
 * Podium arrangement, not ranking: 3rd, 1st, 2nd, because RTL renders the
 * first entry at the right edge - which lands 2nd on the left and 3rd on the
 * right, as the file draws it. With fewer than three ranked students the
 * missing places are simply absent rather than faked.
 */
function podiumOrder(top: LeaderboardEntry[]): LeaderboardEntry[] {
  const byRank = (r: number) => top.find((e) => e.rank === r);
  return [byRank(3), byRank(1), byRank(2)].filter(
    (e): e is LeaderboardEntry => Boolean(e),
  );
}

/**
 * The score bar's coin treatment, reused as the leaderboard's identity mark.
 *
 * The frame's initials discs are gone: they carried no information the row did
 * not already state, and the API has no avatar for most accounts, so they
 * showed two letters of a name printed beside it. The points a student has
 * actually earned is what the podium is about, so the coin pill stands in.
 */
function CoinPill({ points }: { points: number }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#c5daff] px-2.5 py-1">
      <img src={coinSrc} alt="" className="size-5 shrink-0 select-none" />
      <span className="text-sm font-medium tabular-nums text-black">
        {num(points)}
      </span>
    </span>
  );
}

export default function StudentLeaderboardPage() {
  const leaderboard = useLeaderboard();
  // `daySequence` lives on the dashboard, not the leaderboard, so the stat row
  // needs both. It renders from whichever has arrived.
  const dashboard = useStudentDashboard();

  return (
    <div className="se-page flex flex-col gap-6">
      <QueryBoundary
        query={leaderboard}
        fallback={
          <div className="flex flex-col gap-6">
            <Skeleton className="h-[168px] rounded-md" />
            <Skeleton className="h-[92px] rounded-md" />
            <Skeleton className="h-[320px] rounded-md" />
            <Skeleton className="h-[200px] rounded-md" />
          </div>
        }
      >
        {(data) => {
          const currentId = LEAGUE_ID[data.league] ?? "bronze";
          const current = LEAGUES.find((l) => l.id === currentId) ?? LEAGUES[0];
          const podium = podiumOrder(data.topStudents);
          // Everything below the podium: the API's own `otherStudents`, or the
          // tail of the full board when it does not split them out.
          const rest = data.otherStudents.length
            ? data.otherStudents
            : data.leaderboard.filter((e) => e.rank > 3);

          const stats = [
            {
              id: "streak",
              label: "متتالية النهار",
              value: dashboard.data
                ? num(dashboard.data.progressive.daySequence)
                : "-",
              accent: "bg-brand-orange",
            },
            {
              id: "xp",
              label: "إجمالي نقاط الخبرة",
              value: num(data.currentStudent?.totalExperiencePoints ?? 0),
              accent: "bg-brand-yellow",
            },
            {
              id: "average",
              label: "معدل",
              value: dashboard.data
                ? num(Math.round(dashboard.data.ratings.totalRate))
                : "-",
              accent: "bg-brand-blue",
            },
          ];

          return (
            <>
              {/* Aligned to the page column, not bled past it. */}
              <section className="bg-primary text-primary-foreground rounded-md px-5 py-5">
                <ul className="flex items-center justify-between gap-1">
                  {LEAGUES.map((league) => {
                    const unlocked = league.id === currentId;
                    return (
                      <li key={league.id}>
                        {/* Seven badges at 44 plus their gaps come to 332,
                            which will not fit a phone's 318 column, so the
                            tier steps down rather than wrapping - the row
                            reads as a progression and must stay one line. */}
                        <span
                          className="relative flex size-9 items-center justify-center sm:size-11"
                          title={league.label}
                        >
                          <svg
                            viewBox="0 0 48 48"
                            className="absolute inset-0 size-9 sm:size-11"
                          >
                            <polygon
                              points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
                              className={
                                unlocked ? "fill-warning" : "fill-white/25"
                              }
                            />
                          </svg>
                          <Icon
                            name={unlocked ? "leaderboard" : "lock"}
                            size={18}
                            className="relative"
                            label={
                              unlocked
                                ? `${league.label} (الدوري الحالي)`
                                : `${league.label} (مقفل)`
                            }
                          />
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <h2 className="mt-4 text-center text-base font-bold">
                  {current.label}
                </h2>
                <p className="mt-1 text-center text-sm text-white/85">
                  {`اكسب ${num(500)} نقطة خبرة وأكمل ${num(20)} درسا للارتقاء بالمستوى`}
                </p>
              </section>

              <section>
                <h2 className="mb-3 text-start text-lg font-bold">تقدمي</h2>
                <ul className="grid grid-cols-3 gap-3">
                  {stats.map((stat) => (
                    <li
                      key={stat.id}
                      className="border-border bg-card relative overflow-hidden rounded-md border p-3"
                    >
                      <span
                        className={cn(
                          "absolute inset-x-0 bottom-0 h-1.5",
                          stat.accent,
                        )}
                        aria-hidden
                      />
                      <p className="text-muted-foreground text-center text-xs">
                        {stat.label}
                      </p>
                      <p className="text-primary mt-1 text-center text-base font-bold tabular-nums">
                        {stat.value}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              {/* The podium is decorative arrangement; the ranking itself is
                  stated in each entry's label so it does not depend on column
                  height. */}
              {podium.length ? (
                <section aria-label="أفضل ثلاثة">
                  <ul className="flex items-end justify-center gap-2">
                    {podium.map((entry) => {
                      const style = PODIUM_STYLE[entry.rank];
                      return (
                        <li
                          key={entry.studentId}
                          className="flex flex-1 flex-col items-center"
                        >
                          <CoinPill points={entry.totalExperiencePoints} />
                          {/* Reserved height so a two-line name cannot push
                              down into the column below. */}
                          <p className="mt-2 flex min-h-10 items-start justify-center text-center text-sm leading-tight font-bold">
                            {entry.fullName}
                          </p>

                          <div
                            className={cn(
                              "relative mt-3 flex w-full items-start justify-center rounded-t-lg",
                              style.height,
                              style.fill,
                            )}
                          >
                            <span className="absolute inset-x-0 top-12 text-center text-5xl font-black text-white/90 tabular-nums">
                              {num(entry.rank)}
                            </span>
                            <span className="sr-only">
                              {`المركز ${num(entry.rank)}: ${entry.fullName}، ${num(entry.totalExperiencePoints)} نقطة`}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}

              {rest.length ? (
                <section aria-label="بقية الترتيب">
                  <ul className="border-border bg-card divide-border divide-y rounded-md border">
                    {rest.map((entry) => (
                      <li
                        key={entry.studentId}
                        className={cn(
                          "flex items-center gap-3 p-3",
                          entry.isCurrentStudent && "bg-primary/5",
                        )}
                      >
                        <span className="text-muted-foreground w-8 shrink-0 text-sm tabular-nums">
                          {String(entry.rank).padStart(2, "0")}.
                        </span>
                        <span className="min-w-0 flex-1 truncate text-base font-semibold">
                          {entry.fullName}
                        </span>
                        <CoinPill points={entry.totalExperiencePoints} />
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
