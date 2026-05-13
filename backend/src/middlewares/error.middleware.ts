import type { Request, Response, NextFunction } from "express";

export const globalErrorHandler = (
  // is unknown because an error can be anything from an object to any type of variable (string, number boolean etc)
  err: unknown,
  _req: Request,
  res: Response,
  // express searches for parameter length of 4 for the fallback (error)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  // default values
  let statusCode = 500;
  let message = "an unexpected server error occurred";

  // Strict runtime introspection to extract error properties cleanly without using 'any'
  if (err && typeof err === "object") {
    if ("statusCode" in err && typeof err.statusCode === "number") {
      statusCode = err.statusCode;
    }
    if ("message" in err && typeof err.message === "string") {
      message = err.message;
    }
  }

  console.error("!!! system ERROR pipeline captured: !!!", err);

  res.status(statusCode).json({
    status: statusCode >= 400 && statusCode < 500 ? "fail" : "error",
    message,
  });
};
