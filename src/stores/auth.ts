import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  setTokenGetter,
  setExpiredHandler,
  isTokenExpired,
} from "@/api/interceptors/auth";
import { setUnauthorizedHandler } from "@/api/interceptors/error";
import type { ApiRole, LoginResponse } from "@/api/types/auth";

/**
 * The signed-in session.
 *
 * The API's role names are PascalCase (`Guardian`), while the app's routes and
 * portal config use lower-case slugs and call the guardian portal `parent`.
 * The mapping is pinned in one place here so no screen has to know both.
 */
export type Role = "admin" | "teacher" | "parent" | "student";

export const ROLE_FROM_API: Record<ApiRole, Role> = {
  Admin: "admin",
  Teacher: "teacher",
  Student: "student",
  Guardian: "parent",
};

export const ROLE_TO_API: Record<Role, ApiRole> = {
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
  parent: "Guardian",
};

/**
 * The Arabic name of each role.
 *
 * Second line under the name in the topbar, and the label the role picker and
 * the API's role enum both resolve to - one spelling, in one place.
 */
export const ROLE_LABEL: Record<Role, string> = {
  admin: "مدير النظام",
  teacher: "معلم",
  parent: "ولي أمر",
  student: "طالب",
};

export interface AuthUser {
  /** AppUser id from the token's nameidentifier claim. */
  id: number;
  name: string;
  email: string;
  /** Login identifier, e.g. "S400". */
  identifier: string;
  role: Role;
  roleLabel: string;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  /**
   * Whether "تذكرني" was ticked.
   *
   * Persisted alongside the token because it decides whether the session may
   * outlive the browser session - see `SESSION_MARK` below.
   */
  remember: boolean;
  signIn: (response: LoginResponse, remember?: boolean) => AuthUser;
  signOut: () => void;
  /** True when a token exists and has not expired. */
  isAuthenticated: () => boolean;
}

/**
 * Marks the current *browser* session.
 *
 * `sessionStorage` is cleared when the tab is closed, `localStorage` is not.
 * A session signed in without "تذكرني" is dropped as soon as this mark is gone,
 * which is what makes the checkbox mean something: ticked, the session survives
 * a restart; unticked, it lasts only as long as the tab does. A refresh keeps
 * the mark, so reloading never signs anyone out.
 */
const SESSION_MARK = "smartedu.session";

function markSession() {
  try {
    sessionStorage.setItem(SESSION_MARK, "1");
  } catch {
    /* private mode: the session simply will not survive a reload */
  }
}

function sessionMarked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_MARK) === "1";
  } catch {
    return false;
  }
}

/** Where each role lands after signing in. */
export const HOME_BY_ROLE: Record<Role, string> = {
  admin: "/admin",
  teacher: "/teacher",
  parent: "/parent",
  student: "/student",
};

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      remember: false,

      signIn: (response, remember = false) => {
        const role = ROLE_FROM_API[response.role];
        const user: AuthUser = {
          id: response.id,
          name: response.fullName,
          email: response.email,
          identifier: response.identifier,
          role,
          roleLabel: ROLE_LABEL[role],
        };
        markSession();
        set({ token: response.token, user, remember });
        return user;
      },

      signOut: () => set({ token: null, user: null, remember: false }),

      isAuthenticated: () => {
        const { token } = get();
        return Boolean(token) && !isTokenExpired(token!);
      },
    }),
    {
      name: "smartedu.auth",
      // `localStorage`, so a refresh or a second tab keeps the session. The
      // token is a short-lived JWT and the app is not multi-tenant on one
      // device; a full auth rework is warranted only once refresh tokens exist.
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        remember: state.remember,
      }),
    },
  ),
);

/**
 * Wire the store into the HTTP client.
 *
 * Done here rather than inside the interceptors so those stay free of store
 * imports - otherwise the two modules would import each other.
 */
setTokenGetter(() => useAuth.getState().token);

/** A 401 from the server, or a token we already know has expired. */
const endSession = () => {
  if (useAuth.getState().token) useAuth.getState().signOut();
};

setUnauthorizedHandler(endSession);
setExpiredHandler(endSession);

/**
 * Settle the restored session before any screen renders against it.
 *
 * Two reasons to drop it: the token expired while the tab was closed, or it
 * was signed in without "تذكرني" and the browser session it belonged to has
 * ended. Otherwise the browser-session mark is re-stamped, so a reload keeps
 * the session and a restart does not.
 */
{
  const state = useAuth.getState();
  if (state.token) {
    if (!state.isAuthenticated() || (!state.remember && !sessionMarked())) {
      state.signOut();
    } else {
      markSession();
    }
  }
}
