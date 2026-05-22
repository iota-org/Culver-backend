import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { userKeysModel } from '../../db/models/user-keys.model';
import { otpsModel } from '../../db/models/otps.model';
import { signalService } from '../../services/signal.service';

export const keysRouter = Router();

const uploadKeysBodySchema = z.object({
  identity_public_key: z.string().min(1, 'Identity public key is required'),
  signed_prekey: z.string().min(1, 'Signed prekey is required'),
  signed_prekey_signature: z
    .string()
    .min(1, 'Signed prekey signature is required'),
  signed_prekey_ts: z.string().datetime('Invalid signed prekey timestamp'),
  one_time_prekeys: z
    .array(
      z.object({
        key_id: z.number().int().positive(),
        public_key: z.string().min(1),
      }),
    )
    .min(1, 'At least one one-time prekey is required')
    .max(100, 'Maximum 100 one-time prekeys per upload'),
});

const userIdParamsSchema = z.object({
  userId: z.string().uuid(),
});

const replenishPrekeysBodySchema = z.object({
  one_time_prekeys: z
    .array(
      z.object({
        key_id: z.number().int().positive(),
        public_key: z.string().min(1),
      }),
    )
    .min(1, 'At least one one-time prekey is required')
    .max(100, 'Maximum 100 one-time prekeys per upload'),
});

// POST /api/v1/keys/upload
keysRouter.post(
  '/upload',
  asyncWrapper(requireAuth),
  validate(uploadKeysBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const {
      identity_public_key,
      signed_prekey,
      signed_prekey_signature,
      signed_prekey_ts,
      one_time_prekeys,
    } = req.body as z.infer<typeof uploadKeysBodySchema>;

    // Validate identity public key format
    if (!signalService.validatePublicKey(identity_public_key)) {
      throw new AppError('Invalid identity public key', 400);
    }

    // Validate signed prekey and its signature
    if (
      !signalService.validateSignedPrekey(
        identity_public_key,
        signed_prekey,
        signed_prekey_signature,
      )
    ) {
      throw new AppError('Invalid signed prekey or signature', 400);
    }

    // Validate all one-time prekeys
    const invalidPrekey = one_time_prekeys.find(
      (otp) => !signalService.validateOneTimePrekey(otp.public_key),
    );
    if (invalidPrekey) {
      throw new AppError(
        `Invalid one-time prekey with key_id ${invalidPrekey.key_id}`,
        400,
      );
    }

    // Upsert identity + signed prekey
    const userKey = await userKeysModel.upsert({
      id: randomUUID(),
      user_id: req.user.id,
      identity_public_key,
      signed_prekey,
      signed_prekey_signature,
      signed_prekey_ts: new Date(signed_prekey_ts),
    });

    // Store one-time prekeys
    await Promise.all(
      one_time_prekeys.map((otp) =>
        otpsModel.create({
          id: randomUUID(),
          user_id: req.user!.id,
          key_id: otp.key_id,
          public_key: otp.public_key,
        }),
      ),
    );

    res.status(201).json({
      data: {
        user_key: userKey,
        one_time_prekeys_uploaded: one_time_prekeys.length,
      },
    });
  }),
);

// GET /api/v1/keys/:userId
keysRouter.get(
  '/:userId',
  asyncWrapper(requireAuth),
  validate(userIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { userId } = req.params;

    // Get identity + signed prekey
    const userKey = await userKeysModel.findByUserId(userId);
    if (!userKey) {
      throw new AppError('No keys found for this user', 404);
    }

    // Get and consume one unused one-time prekey
    const availablePrekeys = await otpsModel.findUnusedByUserId(userId);
    const oneTimePrekey = availablePrekeys[0] ?? null;

    if (oneTimePrekey) {
      await otpsModel.markAsUsed(oneTimePrekey.id);
    }

    res.status(200).json({
      data: {
        identity_public_key: userKey.identity_public_key,
        signed_prekey: userKey.signed_prekey,
        signed_prekey_signature: userKey.signed_prekey_signature,
        signed_prekey_ts: userKey.signed_prekey_ts,
        one_time_prekey: oneTimePrekey
          ? {
              key_id: oneTimePrekey.key_id,
              public_key: oneTimePrekey.public_key,
            }
          : null,
      },
    });
  }),
);

// POST /api/v1/keys/prekeys
keysRouter.post(
  '/prekeys',
  asyncWrapper(requireAuth),
  validate(replenishPrekeysBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { one_time_prekeys } = req.body as {
      one_time_prekeys: Array<{ key_id: number; public_key: string }>;
    };

    // Validate all prekeys
    const invalidPrekey = one_time_prekeys.find(
      (otp: { key_id: number; public_key: string }) =>
        !signalService.validateOneTimePrekey(otp.public_key),
    );
    if (invalidPrekey) {
      throw new AppError(
        `Invalid one-time prekey with key_id ${invalidPrekey.key_id}`,
        400,
      );
    }

    // Check remaining unused prekeys count
    const existing = await otpsModel.findUnusedByUserId(req.user.id);

    await Promise.all(
      one_time_prekeys.map((otp) =>
        otpsModel.create({
          id: randomUUID(),
          user_id: req.user!.id,
          key_id: otp.key_id,
          public_key: otp.public_key,
        }),
      ),
    );

    res.status(201).json({
      data: {
        one_time_prekeys_uploaded: one_time_prekeys.length,
        total_available: existing.length + one_time_prekeys.length,
      },
    });
  }),
);
