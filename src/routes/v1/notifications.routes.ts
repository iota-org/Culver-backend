import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { notificationsModel } from '../../db/models/notifications.model';
import { conversationMembersModel } from '../../db/models/conversation-members.model';

export const notificationsRouter = Router();

const conversationIdParamsSchema = z.object({
  conversationId: z.string().uuid(),
});

const updateNotificationBodySchema = z.object({
  muted: z.boolean().optional(),
  notify_mode: z.enum(['all', 'mentions', 'none']).optional(),
});

// GET /api/v1/notifications/settings
notificationsRouter.get(
  '/settings',
  asyncWrapper(requireAuth),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const settings = await notificationsModel.findByUserId(req.user.id);

    res.status(200).json({ data: settings });
  }),
);

// PATCH /api/v1/notifications/:conversationId
notificationsRouter.patch(
  '/:conversationId',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  validate(updateNotificationBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { conversationId } = req.params;
    const { muted, notify_mode } = req.body as {
      muted?: boolean;
      notify_mode?: 'all' | 'mentions' | 'none';
    };

    // Must be a member of the conversation
    const isMember = await conversationMembersModel.isMember(
      conversationId,
      req.user.id,
    );
    if (!isMember) throw new AppError('Conversation not found', 404);

    const notification = await notificationsModel.upsert({
      id: randomUUID(),
      user_id: req.user.id,
      conversation_id: conversationId,
      muted: muted ?? false,
      notify_mode: notify_mode ?? 'all',
    });

    res.status(200).json({ data: notification });
  }),
);
