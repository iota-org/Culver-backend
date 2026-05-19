import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { conversationMembersModel } from '../../db/models/conversation-members.model';
import { messagesModel } from '../../db/models/messages.model';
import { conversationsModel } from '../../db/models/conversations.model';

export const conversationsRouter = Router();

const conversationIdParamsSchema = z.object({
  id: z.string().uuid(),
});

const messageHistoryQuerySchema = z.object({
  before: z.string().datetime().optional(),
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .refine((value) => value >= 1 && value <= 100, {
      message: 'limit must be between 1 and 100',
    })
    .optional(),
});

conversationsRouter.get(
  '/',
  asyncWrapper(requireAuth),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const conversations =
      await conversationsModel.findForUserWithLastMessageAndUnreadCount(
        req.user.id,
      );

    res.status(200).json({ data: conversations });
  }),
);

conversationsRouter.get(
  '/:id/messages',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  validate(messageHistoryQuerySchema, 'query'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const conversationId = req.params.id;
    const isMember = await conversationMembersModel.isMember(
      conversationId,
      req.user.id,
    );

    if (!isMember) {
      throw new AppError('Conversation not found', 404);
    }

    const query = req.query as {
      before?: string;
      limit?: number;
    };

    const limit = query.limit ?? 50;

    const messages = await messagesModel.findByConversationPaginated({
      conversationId,
      before: query.before ? new Date(query.before) : undefined,
      limit,
    });

    const nextCursor =
      messages.length === limit
        ? messages[messages.length - 1]?.sent_at.toISOString()
        : null;

    res.status(200).json({
      data: messages,
      pagination: {
        limit,
        next_cursor: nextCursor,
      },
    });
  }),
);