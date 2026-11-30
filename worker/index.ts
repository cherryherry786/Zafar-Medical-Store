import { handleChatRequest, type WorkerEnv } from "./chat";
import { verifyTurnstileAndIssueSession } from "./turnstile";

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      try {
        return await handleChatRequest(request, env);
      } catch {
        return new Response(
          JSON.stringify({
            error: {
              code: "INTERNAL_ERROR",
              message: "An unexpected error occurred.",
            },
          }),
          {
            status: 500,
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "no-store",
            },
          }
        );
      }
    }

    if (url.pathname === "/api/chat/session") {
      if (request.method !== "POST") {
        return new Response(
          JSON.stringify({
            error: {
              code: "METHOD_NOT_ALLOWED",
              message: "Only POST is allowed.",
            },
          }),
          { status: 405, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
        );
      }
      if (!env.TURNSTILE_SECRET_KEY || !env.CHAT_SESSION_SECRET) {
        return new Response(
          JSON.stringify({ sessionToken: "disabled", expiresAt: new Date(Date.now() + 1800000).toISOString() }),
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
    }

    return env.ASSETS.fetch(request);
  },
};
