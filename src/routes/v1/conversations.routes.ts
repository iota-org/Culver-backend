import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { conversationMembersModel } from '../../db/models/conversation-members.model';
import { messagesModel } from '../../db/models/messages.model';
import { conversationsModel } from '../../db/models/conversations.model';
import { usersModel } from '../../db/models/users.model';
import { randomUUID } from 'crypto';
import { db } from '../../db/knex';
import { ConversationMemberRow } from '../../db/models/conversation-members.model';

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

const createConversationBodySchema = z.object({
  type: z.enum(['direct', 'group']),
  name: z.string().min(1).max(255).nullable().optional(),
  avatar_url: z.string().url().nullable().optional(),
  member_ids: z.array(z.string().uuid()).min(1).max(99),
});

const updateConversationBodySchema = z.object({
  name: z.string().min(1).max(255).nullable().optional(),
  avatar_url: z.string().url().nullable().optional(),
});

const addMemberBodySchema = z.object({
  user_id: z.string().uuid(),
});

const memberIdParamsSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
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

    const formatConversation = await Promise.all(
      conversations.map(async (conversation) => {
        if (conversation.type === 'direct') {
          const members = await conversationMembersModel.findByConversationId(
            conversation.id,
          );
          const otherMember = members.find((m) => m.user_id !== req.user!.id);

          if (otherMember) {
            const otherUser = await usersModel.findById(otherMember.user_id);
            return {
              ...conversation,
              name: otherUser?.name ?? null,
              avatar_url: otherUser?.avatar_url ?? conversation.avatar_url,
            };
          }
        }
        return conversation;
      }),
    );

    res.status(200).json({ data: formatConversation });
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
      userId: req.user.id,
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

conversationsRouter.post(
  '/',
  asyncWrapper(requireAuth),
  validate(createConversationBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { type, name, avatar_url, member_ids } = req.body as {
      type: 'direct' | 'group';
      name?: string | null;
      avatar_url?: string | null;
      member_ids: string[];
    };

    // For direct conversations, enforce exactly one other member
    if (type === 'direct' && member_ids.length !== 1) {
      throw new AppError(
        'Direct conversations must have exactly one other member',
        400,
      );
    }

    // For group conversations, name is required
    if (type === 'group' && !name?.trim()) {
      throw new AppError('Group conversations must have a name', 400);
    }

    // Check for existing direct conversation between these two users
    if (type === 'direct') {
      const existingMembers = await conversationMembersModel.findByUserId(
        req.user.id,
      );
      for (const membership of existingMembers) {
        const conversation = await conversationsModel.findById(
          membership.conversation_id,
        );
        if (conversation?.type !== 'direct') continue;

        const otherMember =
          await conversationMembersModel.findByConversationAndUser(
            membership.conversation_id,
            member_ids[0],
          );

        if (otherMember) {
          // Direct conversation already exists — return it
          res.status(200).json({ data: conversation });
          return;
        }
      }
    }

    const conversation = await conversationsModel.create({
      id: randomUUID(),
      type,
      name: name ?? null,
      avatar_url: avatar_url ?? null,
      created_by: req.user.id,
    });

    // Add creator as admin
    await conversationMembersModel.create({
      id: randomUUID(),
      conversation_id: conversation.id,
      user_id: req.user.id,
      role: 'admin',
    });

    // Add all other members
    await Promise.all(
      member_ids.map((memberId) =>
        conversationMembersModel.create({
          id: randomUUID(),
          conversation_id: conversation.id,
          user_id: memberId,
          role: 'member',
        }),
      ),
    );

    res.status(201).json({ data: conversation });
  }),
);

conversationsRouter.post(
  '/:id/members',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  validate(addMemberBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;
    const { user_id } = req.body as { user_id: string };

    // Must be admin to add members
    const membership = await conversationMembersModel.findByConversationAndUser(
      id,
      req.user.id,
    );

    if (!membership) throw new AppError('Conversation not found', 404);
    if (membership.role !== 'admin')
      throw new AppError('Only admins can add members', 403);

    // Check member count with max of 100
    const members = await conversationMembersModel.findByConversationId(id);
    if (members.length >= 100) {
      throw new AppError(
        'Conversation has reached the maximum of 100 members',
        400,
      );
    }

    // Check if already a member
    const existing = await conversationMembersModel.findByConversationAndUser(
      id,
      user_id,
    );
    if (existing) throw new AppError('User is already a member', 409);

    const member = await conversationMembersModel.create({
      id: randomUUID(),
      conversation_id: id,
      user_id,
      role: 'member',
    });

    res.status(201).json({ data: member });
  }),
);

conversationsRouter.patch(
  '/:id',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  validate(updateConversationBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;

    // Must be an admin to update
    const membership = await conversationMembersModel.findByConversationAndUser(
      id,
      req.user.id,
    );

    if (!membership) throw new AppError('Conversation not found', 404);
    if (membership.role !== 'admin')
      throw new AppError('Only admins can update this conversation', 403);

    const conversation = await conversationsModel.updateById(id, req.body);

    if (!conversation) throw new AppError('Conversation not found', 404);

    res.status(200).json({ data: conversation });
  }),
);

conversationsRouter.delete(
  '/:id/members/:userId',
  asyncWrapper(requireAuth),
  validate(memberIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id, userId } = req.params;

    const requesterMembership =
      await conversationMembersModel.findByConversationAndUser(id, req.user.id);

    if (!requesterMembership) throw new AppError('Conversation not found', 404);

    // Admins can remove anyone, members can only remove themselves
    const isSelf = userId === req.user.id;
    if (!isSelf && requesterMembership.role !== 'admin') {
      throw new AppError('Only admins can remove other members', 403);
    }

    const deleted = await conversationMembersModel.deleteByConversationAndUser(
      id,
      userId,
    );

    if (!deleted) throw new AppError('Member not found', 404);

    res.status(200).json({ data: { message: 'Member removed successfully' } });
  }),
);

// under review

// GET /api/v1/conversations/:id
conversationsRouter.get(
  '/:id',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;

    const isMember = await conversationMembersModel.isMember(id, req.user.id);
    if (!isMember) throw new AppError('Conversation not found', 404);

    const conversation = await conversationsModel.findById(id);
    if (!conversation) throw new AppError('Conversation not found', 404);

    res.status(200).json({ data: conversation });
  }),
);

// DELETE /api/v1/conversations/:id
conversationsRouter.delete(
  '/:id',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;

    const membership = await conversationMembersModel.findByConversationAndUser(
      id,
      req.user.id,
    );

    if (!membership) throw new AppError('Conversation not found', 404);

    // Only admins can delete a group — anyone can leave a direct
    const conversation = await conversationsModel.findById(id);
    if (!conversation) throw new AppError('Conversation not found', 404);

    if (conversation.type === 'group' && membership.role !== 'admin') {
      throw new AppError('Only admins can delete a group conversation', 403);
    }

    await conversationsModel.deleteById(id);

    res
      .status(200)
      .json({ data: { message: 'Conversation deleted successfully' } });
  }),
);

// GET /api/v1/conversations/:id/members
conversationsRouter.get(
  '/:id/members',
  asyncWrapper(requireAuth),
  validate(conversationIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;

    const isMember = await conversationMembersModel.isMember(id, req.user.id);
    if (!isMember) throw new AppError('Conversation not found', 404);

    const members = await conversationMembersModel.findByConversationId(id);

    res.status(200).json({ data: members });
  }),
);

// PATCH /api/v1/conversations/:id/members/:userId
conversationsRouter.patch(
  '/:id/members/:userId',
  asyncWrapper(requireAuth),
  validate(memberIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id, userId } = req.params;

    const requesterMembership =
      await conversationMembersModel.findByConversationAndUser(id, req.user.id);

    if (!requesterMembership) throw new AppError('Conversation not found', 404);
    if (requesterMembership.role !== 'admin') {
      throw new AppError('Only admins can change member roles', 403);
    }

    const targetMembership =
      await conversationMembersModel.findByConversationAndUser(id, userId);

    if (!targetMembership) throw new AppError('Member not found', 404);

    const roleSchema = z.object({ role: z.enum(['admin', 'member']) });
    const parsed = roleSchema.safeParse(req.body);
    if (!parsed.success)
      throw new AppError('Role must be admin or member', 400);

    const updated = await db<ConversationMemberRow>('conversation_members')
      .where({ conversation_id: id, user_id: userId })
      .update({ role: parsed.data.role })
      .returning('*');

    res.status(200).json({ data: updated[0] });
  }),
);
