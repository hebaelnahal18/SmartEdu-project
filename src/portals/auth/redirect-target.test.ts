import { describe, expect, it } from "vitest";
import { redirectTarget } from "./redirect-target";

/**
 * The post-login redirect reads a path out of navigation state, which is not a
 * trusted input. These cases are the ones that would turn it into an open
 * redirect if the check were a bare `startsWith("/")`.
 */
describe("redirectTarget", () => {
  it("accepts an in-app path, from a string or a Location", () => {
    expect(redirectTarget({ from: "/teacher/students" })).toBe(
      "/teacher/students",
    );
    expect(
      redirectTarget({
        from: { pathname: "/admin/reports", search: "?tab=1", hash: "#top" },
      }),
    ).toBe("/admin/reports?tab=1#top");
    expect(redirectTarget({ from: { pathname: "/parent" } })).toBe("/parent");
  });

  it("refuses anything that could leave the app", () => {
    for (const from of [
      "//evil.test/phish", // protocol-relative: a bare "/" check lets this through
      "https://evil.test",
      "http://evil.test",
      "javascript:alert(1)",
      "/\\evil.test",
      "/teacher\\..\\admin",
      "teacher/students", // not absolute
      "",
    ]) {
      expect(redirectTarget({ from }), from).toBeUndefined();
    }
  });

  it("returns nothing when there is no usable state", () => {
    for (const state of [
      undefined,
      null,
      "",
      42,
      {},
      { from: null },
      { from: 42 },
      { from: {} },
      { from: { pathname: 7 } },
    ]) {
      expect(redirectTarget(state)).toBeUndefined();
    }
  });
});
