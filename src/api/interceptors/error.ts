import type { AxiosError, AxiosInstance } from "axios";
import { getCurrentToken, isTokenExpired } from "@/api/interceptors/auth";

/**
 * Response interceptor: one error type for the whole app.
 *
 * Every failure - HTTP status, dropped connection, timeout - arrives at a
 * component as an `ApiError` with a status, an Arabic message safe to render,
 * and optional field errors. Screens never inspect `AxiosError`, so no screen
 * has to know how this API happens to report problems.
 *
 * The API is inconsistent about that: a 404 comes back as a bare text body
 * ("Lesson not found."), a 400 as RFC-7807 ProblemDetails with an `errors`
 * map, and some handlers send `{ message }`. All three are normalised here.
 */

export interface ApiErrorShape {
  /** HTTP status, or 0 for network/timeout failures that never got a response. */
  status: number;
  /** Arabic, ready to display. */
  message: string;
  /** Validation errors keyed by field name, for forms. */
  fields?: Record<string, string>;
  /** The server's own message, in whatever language it sent - for logs. */
  detail?: string;
}

export class ApiError extends Error implements ApiErrorShape {
  status: number;
  fields?: Record<string, string>;
  detail?: string;

  constructor({ status, message, fields, detail }: ApiErrorShape) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
    this.detail = detail;
  }

  /** True when retrying might plausibly work. */
  get isTransient() {
    return this.status === 0 || this.status >= 500;
  }
}

/**
 * Friendly copy per status. Never leaks a server stack trace.
 *
 * Every portal surfaces these through `QueryBoundary`, so they are the words a
 * user actually reads when a request fails.
 */
const UNEXPECTED = "حدث خطأ غير متوقع، حاول مرة أخرى.";

const STATUS_MESSAGE: Record<number, string> = {
  0: "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.",
  400: "البيانات المرسلة غير صحيحة. راجع الحقول وحاول مرة أخرى.",
  401: "انتهت جلستك. سجّل الدخول مرة أخرى للمتابعة.",
  403: "ليس لديك صلاحية للوصول إلى هذا المحتوى.",
  404: "لم يتم العثور على البيانات المطلوبة.",
  408: "استغرق الطلب وقتًا أطول من المتوقع. حاول مرة أخرى.",
  409: "تعارض في البيانات. حدّث الصفحة وحاول مرة أخرى.",
  422: "تعذر قبول البيانات المرسلة. راجع الحقول وحاول مرة أخرى.",
  429: "عدد كبير من المحاولات. انتظر قليلًا ثم حاول مرة أخرى.",
  500: "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.",
  502: "الخادم غير متاح حاليًا. حاول مرة أخرى بعد قليل.",
  503: "الخدمة غير متاحة حاليًا. حاول مرة أخرى بعد قليل.",
  504: "استغرق الخادم وقتًا طويلًا للرد. حاول مرة أخرى.",
};

function statusMessage(status: number): string {
  return (
    STATUS_MESSAGE[status] ??
    (status >= 500 ? STATUS_MESSAGE[500] : undefined) ??
    UNEXPECTED
  );
}

/** ASP.NET ProblemDetails `errors` is `{ field: string[] }`; flatten it. */
function toFieldErrors(
  errors: Record<string, string[] | string> | undefined,
): Record<string, string> | undefined {
  if (!errors) return undefined;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    // Lower-case the first letter: the API reports `GradeLevel` where the
    // form field is `gradeLevel`.
    const field = key.charAt(0).toLowerCase() + key.slice(1);
    out[field] = Array.isArray(value) ? value.join(" ") : String(value);
  }
  return Object.keys(out).length ? out : undefined;
}

interface ProblemDetails {
  title?: string;
  detail?: string;
  message?: string;
  errors?: Record<string, string[] | string>;
}

let onUnauthorized: () => void = () => {};

/** Called on any 401, so the auth store can clear the dead session. */
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export function attachErrorNormaliser(instance: AxiosInstance) {
  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ProblemDetails | string>) => {
      // No response at all: DNS failure, offline, CORS, or the timeout above.
      const timedOut =
        error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
      const status = error.response?.status ?? (timedOut ? 408 : 0);

      /* A 401 only ends the session when the session is actually over.
         `/TeacherDashboard/latest-submissions` answers 401 "Teacher profile not
         found." while every other endpoint accepts the same token, so a live
         token means the refusal belongs to that one resource and is reported on
         that request rather than signing the user out. An expired or missing
         token still ends the session. */
      const token = getCurrentToken();
      const sessionOver = !token || isTokenExpired(token);
      if (status === 401 && sessionOver) onUnauthorized();

      const data = error.response?.data;
      const problem = typeof data === "object" && data !== null ? data : null;
      // Bare-text bodies ("Lesson not found.") are English and meant for
      // developers; they go to `detail`, never to the user.
      const detail =
        typeof data === "string" && data.trim()
          ? data.trim()
          : (problem?.detail ?? problem?.message ?? problem?.title);

      const fields = toFieldErrors(problem?.errors);

      return Promise.reject(
        new ApiError({
          status,
          message:
            // "Your session expired" is only true when it did; a 401 on a live
            // token is the server refusing this one resource.
            status === 401 && !sessionOver
              ? statusMessage(403)
              : statusMessage(status),
          fields,
          detail,
        }),
      );
    },
  );
}
