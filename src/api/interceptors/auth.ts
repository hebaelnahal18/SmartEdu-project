import type { AxiosInstance, InternalAxiosRequestConfig } from "axios";

/**
 * Request interceptor: the Authorization header, and the session's expiry.
 *
 * The token is supplied through a setter rather than imported from the auth
 * store, because the store imports the client to register these hooks - taking
 * the import the other way round would make the two modules circular.
 */

let getToken: () => string | null = () => null;
let onExpired: () => void = () => {};

export function setTokenGetter(fn: () => string | null) {
  getToken = fn;
}

/** The token the store currently holds, for code outside this interceptor. */
export function getCurrentToken(): string | null {
  return getToken();
}

/** Called when a request is made with a token that has already expired. */
export function setExpiredHandler(fn: () => void) {
  onExpired = fn;
}

/**
 * Reads `exp` out of a JWT without verifying it.
 *
 * Verification is the server's job; the client only needs to know whether it
 * is worth sending the token at all. Returns null for anything unparseable so
 * a malformed token is treated as "no expiry known" rather than as expired.
 */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const expiry = getTokenExpiry(token);
  // Thirty seconds of leeway: a token that expires mid-flight would come back
  // as a 401 anyway, and signing out slightly early is the calmer failure.
  return expiry !== null && Date.now() >= expiry - 30_000;
}

/** Endpoints that must not carry an Authorization header. */
const PUBLIC_PATHS = [
  "/api/Auth/login",
  "/api/Auth/register",
  "/api/Auth/forgot-password",
  "/api/Auth/verify-reset-code",
  "/api/Auth/reset-password",
];

export function attachAuth(instance: AxiosInstance) {
  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const isPublic = PUBLIC_PATHS.some((p) => config.url?.startsWith(p));

    if (!isPublic) {
      const token = getToken();
      if (token) {
        // Catching expiry here means an obviously-dead session ends without a
        // pointless round trip, and every in-flight screen gets the same
        // treatment as a server-side 401.
        if (isTokenExpired(token)) onExpired();
        else config.headers.Authorization = `Bearer ${token}`;
      }
    }

    // The API returns Arabic copy for statusText/message fields.
    config.headers["Accept-Language"] = "ar";
    return config;
  });
}
