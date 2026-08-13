import { api } from "@/api/client";
import { ApiError } from "@/api/interceptors/error";
import type { LoginResponse, MessageResponse } from "@/api/types/auth";
import type {
  ForgotPasswordDto,
  LoginDto,
  ResetPasswordDto,
  VerifyResetCodeDto,
} from "@/api/types/models";

/**
 * The password-reset routes report failure in the body, not the status: a
 * wrong code comes back as `200 OK` with `{ success: false, message: "Invalid
 * reset code." }`. Axios and the error interceptor both read that as a success,
 * so the body is checked here and a refusal is turned into the same `ApiError`
 * every other failure produces.
 *
 * The messages are the server's own English strings, which are not what an
 * Arabic screen should show, so the known ones are translated and anything
 * unrecognised falls back to a generic line rather than leaking English.
 */
const REFUSALS: Record<string, string> = {
  "email not found.": "لا يوجد حساب بهذا البريد الإلكتروني",
  "invalid reset code.": "رمز التحقق غير صحيح",
  "reset code expired.": "انتهت صلاحية رمز التحقق",
  "user not found.": "لا يوجد حساب بهذا البريد الإلكتروني",
  "passwords do not match.": "كلمتا المرور غير متطابقتين",
};

function expectSuccess(body: MessageResponse): MessageResponse {
  if (body.success === false) {
    const known = REFUSALS[body.message?.trim().toLowerCase() ?? ""];
    throw new ApiError({
      status: 400,
      message: known ?? "تعذر إتمام العملية، حاول مرة أخرى",
      detail: body.message,
    });
  }
  return body;
}

/**
 * `/api/Auth/*`.
 *
 * Bodies are the generated Swagger DTOs, so a field rename in the spec becomes
 * a type error here rather than a 400 at runtime.
 */
export const authService = {
  login: (body: LoginDto) =>
    api.post<LoginResponse>("/api/Auth/login", body).then((r) => r.data),

  forgotPassword: (body: ForgotPasswordDto) =>
    api
      .post<MessageResponse>("/api/Auth/forgot-password", body)
      .then((r) => expectSuccess(r.data)),

  verifyResetCode: (body: VerifyResetCodeDto) =>
    api
      .post<MessageResponse>("/api/Auth/verify-reset-code", body)
      .then((r) => expectSuccess(r.data)),

  resetPassword: (body: ResetPasswordDto) =>
    api
      .post<MessageResponse>("/api/Auth/reset-password", body)
      .then((r) => expectSuccess(r.data)),
};
