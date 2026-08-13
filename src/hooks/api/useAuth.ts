import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { authService } from "@/services/auth.service";
import { HOME_BY_ROLE, ROLE_TO_API, useAuth, type Role } from "@/stores/auth";
import type { ApiError } from "@/api/interceptors/error";

/**
 * Sign in, then land on the portal the API says this account belongs to.
 *
 * The role is sent as part of the credentials (Swagger's `LoginDto` requires
 * it) but the redirect follows the role in the *response*, not the one that
 * was requested - the server is the authority on who this account is.
 */
export function useLogin() {
  const signIn = useAuth((s) => s.signIn);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation<
    { to: string },
    ApiError,
    {
      identifier: string;
      password: string;
      role: Role;
      /** "تذكرني": lets the session outlive the browser session. */
      remember?: boolean;
      /** Where the guard turned them away from, if anywhere. */
      from?: string;
    }
  >({
    mutationFn: async ({ identifier, password, role, remember, from }) => {
      const response = await authService.login({
        identifier,
        password,
        role: ROLE_TO_API[role],
      });
      const user = signIn(response, remember);
      const home = HOME_BY_ROLE[user.role];

      /* Back to whatever they were trying to reach - but only if it belongs to
         the portal they actually signed into. A teacher who deep-linked to an
         admin URL would otherwise land straight on a 403, and the role in the
         *response* is the authority, not the one they picked on the form. */
      const to = from?.startsWith(`${home}/`) || from === home ? from : home;
      return { to };
    },
    onSuccess: ({ to }) => {
      // The previous session's cache must not leak into the new one.
      queryClient.clear();
      navigate(to, { replace: true });
    },
  });
}

/**
 * Drop every cached response the moment a session ends, however it ended.
 *
 * `useLogout` clears the cache itself, but a session can also end without
 * anyone pressing anything - a 401, or a token found expired - and that path
 * runs inside the store, which has no access to the query client. Without this
 * the previous account's data would sit in memory until the next sign-in.
 */
export function useClearCacheOnSignOut() {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      useAuth.subscribe((state, previous) => {
        if (previous.token && !state.token) queryClient.clear();
      }),
    [queryClient],
  );
}

/** Clear the session and its cached data, then return to the portal picker. */
export function useLogout() {
  const signOut = useAuth((s) => s.signOut);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return () => {
    signOut();
    queryClient.clear();
    navigate("/sign-in", { replace: true });
  };
}

export function useForgotPassword() {
  return useMutation({ mutationFn: authService.forgotPassword });
}

export function useVerifyResetCode() {
  return useMutation({ mutationFn: authService.verifyResetCode });
}

export function useResetPassword() {
  return useMutation({ mutationFn: authService.resetPassword });
}
