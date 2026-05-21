import type { Request, Response, NextFunction } from "express";

export const loggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;

    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${
        res.statusCode
      } ${duration}ms`,
    );
  });

  next();
};

// optional: helper buat log manual
export const log = {
  info: (msg: string, data?: any) => {
    console.log(`[INFO] ${msg}`, data ?? "");
  },
  error: (msg: string, data?: any) => {
    console.error(`[ERROR] ${msg}`, data ?? "");
  },
  debug: (msg: string, data?: any) => {
    if (process.env.NODE_ENV !== "production") {
      console.debug(`[DEBUG] ${msg}`, data ?? "");
    }
  },
};
