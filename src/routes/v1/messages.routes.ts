import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { messagesModel } from '../../db/models/messages.model';

export const messagesRouter = Router();

const messageIdParamsSchema = z.object({
  id: z.string().uuid(),
});

// DELETE /api/v1/messages/:id
messagesRouter.delete(
  '/:id',
  asyncWrapper(requireAuth),
  validate(messageIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;

    const message = await messagesModel.findById(id);
    if (!message) throw new AppError('Message not found', 404);

    // Only the sender can delete their message
    if (message.sender_id !== req.user.id) {
      throw new AppError('You can only delete your own messages', 403);
    }

    await messagesModel.softDeleteById(id);

    res.status(200).json({ data: { message: 'Message deleted successfully' } });
  }),
);
