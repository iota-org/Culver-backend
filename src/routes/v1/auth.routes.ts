import { Router, Request, Response } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { asyncWrapper } from '../../middleware/asyncWrapper';

export const authRouter = Router();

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
