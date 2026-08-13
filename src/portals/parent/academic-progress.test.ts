import { describe, expect, it } from "vitest";
import {
  hasAtRiskSubject,
  progressColor,
  progressLegend,
  progressTone,
} from "./academic-progress";

/**
 * The colour of a bar on the parent dashboard is a claim about a child's
 * performance, so it is pinned against the payload the live API actually sends
 * rather than against the enum the screen was first written for.
 */
const LIVE = [
  { subjectId: 3, subjectName: "اللغة الإنجليزية", percentage: 94, status: "Stable", statusText: "مستقر" },
  { subjectId: 1, subjectName: "الرياضيات", percentage: 60, status: "At Academic Risk", statusText: "في خطر" },
  { subjectId: 5, subjectName: "الحاسوب", percentage: 87.75, status: "Stable", statusText: "مستقر" },
];

const PINK = "var(--se-pink-500)"; // #ee4c9a
const AMBER = "var(--se-amber-500)"; // #feb827

describe("progressTone", () => {
  it("reads 'At Academic Risk' as risk", () => {
    // The spelling the live API sends, with spaces.
    expect(progressTone("At Academic Risk")).toBe("risk");
    expect(progressColor("At Academic Risk")).toBe(AMBER);
  });

  it("ignores spacing, separators and case", () => {
    for (const spelling of [
      "At Academic Risk",
      "AtAcademicRisk",
      "at_academic_risk",
      "at-academic-risk",
      "AT ACADEMIC RISK",
    ]) {
      expect(progressColor(spelling)).toBe(AMBER);
    }
  });

  it("keeps the stable subjects pink", () => {
    expect(progressColor("Stable")).toBe(PINK);
    expect(progressColor("Good")).toBe(PINK);
  });

  it("still honours the statuses the screen was written against", () => {
    expect(progressColor("NeedsAttention")).toBe(AMBER);
    expect(progressColor("Weak")).toBe(AMBER);
    expect(progressColor("AtRisk")).toBe(AMBER);
  });

  it("does not flag a status it does not recognise", () => {
    // Colouring an unknown value as risk would assert something about a child
    // that the payload does not say.
    expect(progressTone("SomethingNew")).toBe("stable");
    expect(progressTone(null)).toBe("stable");
    expect(progressTone("")).toBe("stable");
  });
});

describe("the live payload", () => {
  it("colours only الرياضيات amber", () => {
    expect(
      LIVE.map((row) => [row.subjectName, progressColor(row.status)]),
    ).toEqual([
      ["اللغة الإنجليزية", PINK],
      ["الرياضيات", AMBER],
      ["الحاسوب", PINK],
    ]);
  });

  it("builds the legend from the statuses present, in the API's words", () => {
    expect(progressLegend(LIVE)).toEqual([
      { tone: "stable", color: PINK, label: "مستقر" },
      { tone: "risk", color: AMBER, label: "في خطر" },
    ]);
  });

  it("reports one legend entry when every subject is stable", () => {
    const allStable = LIVE.filter((row) => row.status === "Stable");
    expect(progressLegend(allStable)).toHaveLength(1);
    expect(hasAtRiskSubject(allStable)).toBe(false);
  });

  it("raises the advisory line for this payload", () => {
    expect(hasAtRiskSubject(LIVE)).toBe(true);
  });

  it("survives a row with no status at all", () => {
    const broken = [{ ...LIVE[0], status: "", statusText: "" }];
    expect(progressLegend(broken)).toEqual([]);
    expect(hasAtRiskSubject(broken)).toBe(false);
  });
});
