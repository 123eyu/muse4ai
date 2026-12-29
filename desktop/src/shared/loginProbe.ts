// What a waiting sign-in window sees (public issue #44): the answer of Muse's session check and whether the page
// shows Muse's own error screen. Pure rules, so the log line and the "signed in" decision are unit-tested.

export interface LoginProbe {
  /** HTTP status of the session check; 0 when the request itself failed (proxy, network). */
  http: number;
  /** The `status` field of a 200 answer ("assigned", "unavailable", …), else null. */
  status: string | null;
  /** The page shows Muse's own error screen instead of the sign-in form. */
  errorScreen: boolean;
}

/** Signed in only when Muse answers 200 and has assigned the session. */
export const loginSignedIn = (p: Pick<LoginProbe, "http" | "status">): boolean => p.http === 200 && p.status === "assigned";

/** Which step fails, for the diagnostic log: connection, session or Muse's page. */
export function loginStage(p: LoginProbe): "signed_in" | "connection" | "muse_page_error" | "session_not_ready" | "sign_in_needed" {
  if (loginSignedIn(p)) return "signed_in";
  if (p.http === 0) return "connection";
  if (p.errorScreen) return "muse_page_error";
  if (p.http === 200) return "session_not_ready";
  return "sign_in_needed";
}

/** One short log value; it holds only status words, never cookies or page text. */
export function loginProbeNote(p: LoginProbe): string {
  const status = p.status ? ` · ${p.status.replace(/[^\w-]/g, "").slice(0, 40)}` : "";
  return `${loginStage(p)} (session ${p.http}${status}${p.errorScreen ? " · error screen" : ""})`;
}
