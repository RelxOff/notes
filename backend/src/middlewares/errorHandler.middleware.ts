import type { Response } from "express";

export function throwError(
  origin: string,
  errorMessage: string,
  statusCode: number,
  res: Response,
) {
  // get error data
  const status = statusCode || 500;
  console.error(`[${origin}]:`, errorMessage);
  // return error data
  return res?.status(status).json({ error: errorMessage });
}
