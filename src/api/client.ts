import axios, { type AxiosInstance } from "axios";
import { attachAuth } from "@/api/interceptors/auth";
import { attachErrorNormaliser } from "@/api/interceptors/error";

/**
 * The single Axios instance every request in the app goes through.
 *
 * Nothing calls `axios` directly and nothing calls `fetch`: services under
 * `src/services` own the URLs and payloads, hooks under `src/hooks/api` own
 * the caching, and components only ever see the hooks. That is what keeps the
 * base URL, the auth header and the error shape decided in one place.
 *
 * `VITE_API_URL` is the bare origin. Swagger's paths already carry the `/api`
 * prefix (`/api/Auth/login`), and services reproduce them verbatim so the spec
 * stays readable as the source of truth - hence no `/api` here.
 */
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "") ??
  "";

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  // The API is a cold-start Azure app; the first request after an idle period
  // routinely takes ten seconds or more, so the timeout is generous.
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

attachAuth(api);
attachErrorNormaliser(api);
