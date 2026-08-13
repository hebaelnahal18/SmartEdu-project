/**
 * Auth response shapes.
 *
 * Swagger documents every `/api/Auth/*` response as a bare `200 OK` with no
 * schema, so these are captured from the live API rather than generated.
 */

/** The `role` discriminator, exactly as the API spells it. */
export type ApiRole = "Admin" | "Teacher" | "Student" | "Guardian";

/** POST /api/Auth/login */
export interface LoginResponse {
  message: string;
  token: string;
  id: number;
  fullName: string;
  email: string;
  identifier: string;
  role: ApiRole;
}

/**
 * The password-reset routes answer `200 OK` whether they worked or not, and put
 * the outcome in the body: `{ success: false, message: "Email not found." }`
 * comes back with a 200 status. The error interceptor only sees the status, so
 * `authService` has to read `success` itself - see `expectSuccess` there.
 */
export interface MessageResponse {
  success?: boolean;
  message: string;
}
