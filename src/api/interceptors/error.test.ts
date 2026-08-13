import { describe, expect, it, vi } from "vitest";
import axios, { AxiosError, AxiosHeaders } from "axios";
import { ApiError, attachErrorNormaliser, setUnauthorizedHandler } from "./error";

/**
 * Every failure this API can produce, put through the interceptor.
 *
 * The point is not that the copy is right - it is that *nothing* escapes as a
 * raw `AxiosError`, an English server string, or an undefined message. A screen
 * that renders `error.message` must always get an Arabic sentence, whatever the
 * server sent.
 */

const instance = axios.create();
attachErrorNormaliser(instance);

/** Push a failure through the interceptor the same way a real response does. */
function reject(error: AxiosError): Promise<ApiError> {
  const handler = (
    instance.interceptors.response as unknown as {
      handlers: { rejected: (e: AxiosError) => Promise<never> }[];
    }
  ).handlers[0].rejected;
  return handler(error).catch((e: ApiError) => e);
}

function httpError(status: number, data?: unknown, code?: string): AxiosError {
  const error = new AxiosError("boom", code);
  if (status > 0) {
    error.response = {
      status,
      statusText: "",
      data,
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
    } as AxiosError["response"];
  }
  return error;
}

const STATUSES = [400, 401, 403, 404, 408, 409, 422, 429, 500, 502, 503, 504];

describe("error normaliser", () => {
  it("gives every documented status an Arabic message", async () => {
    for (const status of STATUSES) {
      const error = await reject(httpError(status));
      expect(error, `status ${status}`).toBeInstanceOf(ApiError);
      expect(error.status).toBe(status);
      // Arabic, non-empty, and not the raw axios text.
      expect(error.message).toMatch(/[؀-ۿ]/);
      expect(error.message).not.toBe("boom");
    }
  });

  it("falls back for an undocumented status rather than sending undefined", async () => {
    const teapot = await reject(httpError(418));
    expect(teapot.message).toMatch(/[؀-ۿ]/);

    // Any unlisted 5xx is still a server error, not "unexpected".
    const unlisted = await reject(httpError(507));
    expect(unlisted.message).toMatch(/[؀-ۿ]/);
    expect(unlisted.isTransient).toBe(true);
  });

  it("treats no response as offline, and a timeout as 408", async () => {
    const offline = await reject(httpError(0));
    expect(offline.status).toBe(0);
    expect(offline.isTransient).toBe(true);
    expect(offline.message).toMatch(/[؀-ۿ]/);

    for (const code of ["ECONNABORTED", "ETIMEDOUT"]) {
      const timeout = await reject(httpError(0, undefined, code));
      expect(timeout.status, code).toBe(408);
      expect(timeout.message).toMatch(/[؀-ۿ]/);
    }
  });

  it("flattens ProblemDetails field errors and lower-cases the keys", async () => {
    const error = await reject(
      httpError(422, {
        title: "One or more validation errors occurred.",
        errors: {
          GradeLevel: ["The gradeLevel field is required."],
          Identifier: ["Required.", "Too short."],
          Note: "not an array",
        },
      }),
    );

    expect(error.fields).toEqual({
      gradeLevel: "The gradeLevel field is required.",
      identifier: "Required. Too short.",
      note: "not an array",
    });
    // The user-facing message stays Arabic even though the server sent English.
    expect(error.message).toMatch(/[؀-ۿ]/);
    expect(error.detail).toBe("One or more validation errors occurred.");
  });

  it("keeps a bare English body out of the user-facing message", async () => {
    const error = await reject(httpError(404, "Lesson not found."));
    expect(error.detail).toBe("Lesson not found.");
    expect(error.message).not.toContain("Lesson");
    expect(error.message).toMatch(/[؀-ۿ]/);
  });

  it("survives a body that is not the shape it expects", async () => {
    for (const body of [null, undefined, "", 42, [], { errors: {} }]) {
      const error = await reject(httpError(500, body));
      expect(error).toBeInstanceOf(ApiError);
      expect(error.message).toMatch(/[؀-ۿ]/);
      expect(error.fields).toBeUndefined();
    }
  });

  it("marks only 0 and 5xx as worth retrying", async () => {
    for (const status of [0, 500, 503]) {
      expect((await reject(httpError(status))).isTransient, `${status}`).toBe(
        true,
      );
    }
    for (const status of [400, 401, 403, 404, 422, 429]) {
      expect((await reject(httpError(status))).isTransient, `${status}`).toBe(
        false,
      );
    }
  });

  it("notifies the auth store on a 401, and on nothing else", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    await reject(httpError(401));
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    for (const status of [403, 404, 422, 429, 500, 0]) {
      await reject(httpError(status));
    }
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    setUnauthorizedHandler(() => {});
  });
});
