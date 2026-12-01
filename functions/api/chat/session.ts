import { verifyTurnstileAndIssueSession } from "../../../worker/turnstile";

interface SessionEnv {
  TURNSTILE_SECRET_KEY?: string;
  CHAT_SESSION_SECRET?: string;
}

export const onRequest = async (context: {
  request: Request;
  env: SessionEnv;
}): Promise<Response> => {
  const { request, env } = context;
  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({
        error: { code: "METHOD_NOT_ALLOWED", message: "Only POST is allowed." },
      }),
      { status: 405, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  }

  // Turnstile is optional. Until its keys are configured, issue a non-authenticating
  // marker; the chat handler only enforces signed sessions when both secrets exist.
  if (!env.TURNSTILE_SECRET_KEY || !env.CHAT_SESSION_SECRET) {
    return new Response(
      JSON.stringify({
        sessionToken: "disabled",
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      }),
      { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  }

  let body: { turnstileToken?: string };
  try {
    body = (await request.json()) as { turnstileToken?: string };
  } catch {
    return new Response(
      JSON.stringify({ error: { code: "BAD_JSON", message: "Invalid JSON" } }),
      { status: 400, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  }

  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const issued = await verifyTurnstileAndIssueSession(
    String(body.turnstileToken || ""),
    ip,
    env.TURNSTILE_SECRET_KEY,
    env.CHAT_SESSION_SECRET
  );
  if (!issued) {
    return new Response(
      JSON.stringify({ error: { code: "TURNSTILE_FAILED", message: "Verification failed." } }),
      { status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
    );
  }
  return new Response(JSON.stringify(issued), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};
