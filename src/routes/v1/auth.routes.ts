import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/requireAuth';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { validate } from '../../middleware/validate';
import { usersModel } from '../../db/models/users.model';

export const authRouter = Router();

const checkPhoneQuerySchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
});

authRouter.get(
  '/check-phone',
  validate(checkPhoneQuerySchema, 'query'),
  asyncWrapper(async (req: Request, res: Response) => {
    const { phone } = req.query as { phone: string };

    const user = await usersModel.findByPhoneNumber(phone);

    res.status(200).json({
      data: {
        exists: Boolean(user),
      },
    });
  }),
);

authRouter.get(
  '/me',
  asyncWrapper(requireAuth),
  asyncWrapper(async (req: Request, res: Response) => {
    res.status(200).json({
      data: {
        user: req.user,
        auth: {
          firebase_uid: req.auth?.uid,
          provider: req.auth?.firebase.sign_in_provider ?? null,
        },
      },
    });
  }),
);
