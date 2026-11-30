export class AppError extends Error {
  code: string;
  constructor(message: string, code = "APP_ERROR") {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function toFriendlyError(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): AppError {
  if (err instanceof AppError) return err;
  if (err && typeof err === "object") {
    const rec = err as { code?: unknown; message?: unknown };
    const code = typeof rec.code === "string" ? rec.code : undefined;

    if (code === "23505") {
      return new AppError(
        "A product with this name or SKU already exists.",
        "23505"
      );
    }
    if (code === "23514") {
      return new AppError(
        "One of the values is out of the allowed range.",
        "23514"
      );
    }

    if (typeof rec.message === "string") {
      const msg = rec.message;
      if (msg.toLowerCase().includes("invalid login credentials")) {
        return new AppError(
          "Email or password is wrong. Check both and try again.",
          "INVALID_CREDENTIALS"
        );
      }
      if (msg.toLowerCase().includes("already registered")) {
        return new AppError(
          "That email is already registered. Log in instead.",
          "EMAIL_EXISTS"
        );
      }
      return new AppError(msg, code || "SERVICE_ERROR");
    }
  }
  return new AppError(fallback, "UNKNOWN_ERROR");
}
