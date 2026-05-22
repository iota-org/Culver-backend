import { Router, Request, Response } from 'express';
import { authRouter } from './auth.routes';
import { usersRouter } from './users.routes';
import { conversationsRouter } from './conversations.routes';
import { devicesRouter } from './devices.routes';
import { keysRouter } from './keys.routes';
import { contactsRouter } from './contacts.routes';
import { messagesRouter } from './messages.routes';
import { notificationsRouter } from './notifications.routes';
import { mediaRouter } from './media.routes';

export const v1Router = Router();

v1Router.get('/', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Culver API v1' });
});

v1Router.use('/auth', authRouter);
v1Router.use('/users', usersRouter);
v1Router.use('/conversations', conversationsRouter);
v1Router.use('/devices', devicesRouter);
v1Router.use('/keys', keysRouter);
v1Router.use('/contacts', contactsRouter);
v1Router.use('/messages', messagesRouter);
v1Router.use('/notifications', notificationsRouter);
v1Router.use('/media', mediaRouter);
