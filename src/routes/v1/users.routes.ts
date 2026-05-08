import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { usersModel } from '../../db/models/users.model';

export const usersRouter = Router();

const userIdParamsSchema = z.object({
  id: z.string().uuid(),
});

const updateMeBodySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  avatar_url: z.string().url().nullable().optional(),
  bio: z.string().max(160).nullable().optional(),
});

usersRouter.patch(
  '/me',
  asyncWrapper(requireAuth),
  validate(updateMeBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError('Unauthorized', 401);

    const updatedUser = await usersModel.updateProfile(userId, req.body);

    if (!updatedUser) {
      throw new AppError('User not found', 404);
    }

    res.status(200).json({ data: updatedUser });
  }),
);

usersRouter.get(
  '/:id',
  validate(userIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    const user = await usersModel.findById(req.params.id);

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.status(200).json({ data: user });
  }),
);