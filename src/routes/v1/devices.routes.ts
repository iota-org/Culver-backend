import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { devicesModel } from '../../db/models/devices.model';

export const devicesRouter = Router();

const registerDeviceBodySchema = z.object({
  device_token: z.string().min(1, 'Device token is required'),
  platform: z.enum(['web', 'android', 'ios']).optional(),
  registration_id: z.string().nullable().optional(),
});
const deviceIdParamsSchema = z.object({
  deviceId: z.string().uuid(),
});

devicesRouter.post(
  '/register',
  asyncWrapper(requireAuth),
  validate(registerDeviceBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { device_token, platform, registration_id } = req.body as {
      device_token: string;
      platform?: 'web' | 'android' | 'ios';
      registration_id?: string | null;
    };

    // Check if this token is already registered for this user
    const existing = await devicesModel.findByUserId(req.user.id);
    const alreadyRegistered = existing.find(
      (d) => d.device_token === device_token,
    );

    if (alreadyRegistered) {
      res.status(200).json({ data: alreadyRegistered });
      return;
    }

    const device = await devicesModel.create({
      id: randomUUID(),
      user_id: req.user.id,
      device_token,
      platform: platform ?? null,
      registration_id: registration_id ?? null,
    });

    res.status(201).json({ data: device });
  }),
);

// DELETE /api/v1/devices/:deviceId
devicesRouter.delete(
  '/:deviceId',
  asyncWrapper(requireAuth),
  validate(deviceIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { deviceId } = req.params;

    const device = await devicesModel.findById(deviceId);
    if (!device) throw new AppError('Device not found', 404);

    // Can only delete your own devices
    if (device.user_id !== req.user.id) {
      throw new AppError('Unauthorized', 403);
    }

    await devicesModel.deleteById(deviceId);

    res
      .status(200)
      .json({ data: { message: 'Device unregistered successfully' } });
  }),
);
