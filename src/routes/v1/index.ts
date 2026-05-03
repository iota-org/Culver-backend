import { Router, Request, Response } from 'express';

export const v1Router = Router();

v1Router.get('/', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Culver API v1' });
});
