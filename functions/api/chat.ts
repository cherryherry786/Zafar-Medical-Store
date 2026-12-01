import { handleChatRequest, type WorkerEnv } from "../../worker/chat";

export const onRequest = async (context: {
  request: Request;
  env: Record<string, unknown>;
}): Promise<Response> => {
  try {
    // Pages Functions provide the same Workers AI binding and runtime variables.
    // Static assets are served by Pages itself, so the Worker ASSETS binding is not needed here.
    return await handleChatRequest(
      context.request,
      context.env as unknown as WorkerEnv
    );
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
};
