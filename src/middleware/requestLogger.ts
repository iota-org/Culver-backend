import { Request, Response, NextFunction } from 'express';

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const start = Date.now();
  const { method, url } = req;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const timestamp = new Date().toISOString();

    const log = `[${timestamp}] ${method} ${url} ${status} - ${duration}ms`;

    if (status >= 500) {
      console.error(log);
    } else if (status >= 400) {
      console.warn(log);
    } else {
      console.warn(log);
    }
  });

  next();
};
