import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { usersModel } from '../../db/models/users.model';
import { isUserOnline } from '../../socket/registry';
import multer from 'multer';
import { storageService } from '../../services/storage.service';

export const usersRouter = Router();

const userIdParamsSchema = z.object({
  id: z.string().uuid(),
});

const updateMeBodySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  avatar_url: z.string().url().nullable().optional(),
  bio: z.string().max(160).nullable().optional(),
});

const searchUserQuerySchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
});
const updateStatusBodySchema = z.object({
  status: z.string().max(160).nullable().optional(),
});

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit for avatars
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed for avatars'));
    }
  },
});

usersRouter.get(
  '/search',
  validate(searchUserQuerySchema, 'query'),
  asyncWrapper(async (req: Request, res: Response) => {
    const { phone } = req.query as { phone: string };

    const user = await usersModel.findByPhoneNumber(phone);

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.status(200).json({ data: user });
  }),
);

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

// PATCH /api/v1/users/me/status
usersRouter.patch(
  '/me/status',
  asyncWrapper(requireAuth),
  validate(updateStatusBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { status } = req.body as { status?: string | null };

    const updated = await usersModel.updateProfile(req.user.id, {
      bio: status ?? null,
    });

    res.status(200).json({ data: updated });
  }),
);

// POST /api/v1/users/me/avatar
usersRouter.post(
  '/me/avatar',
  asyncWrapper(requireAuth),
  avatarUpload.single('avatar'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);
    if (!req.file) throw new AppError('No image provided', 400);

    const { buffer, mimetype } = req.file;

    // Upload to Cloudinary
    const uploaded = await storageService.uploadFile(buffer, mimetype);

    // Update user profile with new avatar URL
    const updatedUser = await usersModel.updateProfile(req.user.id, {
      avatar_url: uploaded.file_url,
    });

    if (!updatedUser) throw new AppError('User not found', 404);

    res.status(200).json({
      data: {
        user: updatedUser,
        avatar_url: uploaded.file_url,
        thumbnail_url: uploaded.thumbnail_url,
      },
    });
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

// under review

// GET /api/v1/users/:id/presence
usersRouter.get(
  '/:id/presence',
  asyncWrapper(requireAuth),
  validate(userIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    const { id } = req.params;

    const user = await usersModel.findById(id);
    if (!user) throw new AppError('User not found', 404);

    const online = await isUserOnline(id);

    res.status(200).json({
      data: {
        user_id: id,
        online,
        last_seen_at: user.last_seen_at,
      },
    });
  }),
);
