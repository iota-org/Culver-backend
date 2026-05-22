import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { contactsModel } from '../../db/models/contacts.model';
import { usersModel } from '../../db/models/users.model';

export const contactsRouter = Router();

const addContactBodySchema = z.object({
  user_id: z.string().uuid('Invalid user ID'),
  display_name: z.string().min(1).max(255).nullable().optional(),
});

const contactIdParamsSchema = z.object({
  id: z.string().uuid('Invalid contact ID'),
});

// GET /api/v1/contacts
contactsRouter.get(
  '/',
  asyncWrapper(requireAuth),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const contacts = await contactsModel.findByOwnerId(req.user.id);

    res.status(200).json({ data: contacts });
  }),
);

// POST /api/v1/contacts
contactsRouter.post(
  '/',
  asyncWrapper(requireAuth),
  validate(addContactBodySchema, 'body'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { user_id, display_name } = req.body as {
      user_id: string;
      display_name?: string | null;
    };

    // Can't add yourself
    if (user_id === req.user.id) {
      throw new AppError('You cannot add yourself as a contact', 400);
    }

    // Check the user exists
    const userToAdd = await usersModel.findById(user_id);
    if (!userToAdd) {
      throw new AppError('User not found', 404);
    }

    // Check if already a contact
    const existing = await contactsModel.findByOwnerAndContact(
      req.user.id,
      user_id,
    );
    if (existing) {
      throw new AppError('User is already in your contacts', 409);
    }

    const contact = await contactsModel.create({
      id: randomUUID(),
      owner_id: req.user.id,
      contact_user_id: user_id,
      display_name: display_name ?? null,
    });

    res.status(201).json({ data: contact });
  }),
);

// DELETE /api/v1/contacts/:id
contactsRouter.delete(
  '/:id',
  asyncWrapper(requireAuth),
  validate(contactIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { id } = req.params;

    const deleted = await contactsModel.deleteByOwnerAndContact(
      req.user.id,
      id,
    );

    if (!deleted) {
      throw new AppError('Contact not found', 404);
    }

    res.status(200).json({ data: { message: 'Contact removed successfully' } });
  }),
);
