import { Router, Request, Response } from 'express';
import { authRouter } from './auth.routes';
import { usersRouter } from './users.routes';
import { conversationsRouter } from './conversations.routes';

export const v1Router = Router();

v1Router.get('/', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Culver API v1' });
});

v1Router.use('/auth', authRouter);
v1Router.use('/users', usersRouter);
v1Router.use('/conversations', conversationsRouter);