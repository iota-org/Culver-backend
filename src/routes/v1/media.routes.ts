import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import multer from 'multer';
import { asyncWrapper } from '../../middleware/asyncWrapper';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth } from '../../middleware/requireAuth';
import { validate } from '../../middleware/validate';
import { attachmentsModel } from '../../db/models/attachments.model';
import { storageService } from '../../services/storage.service';

export const mediaRouter = Router();

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'audio/webm',
  'audio/mpeg',
  'audio/ogg',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
  },
});

const attachmentIdParamsSchema = z.object({
  attachmentId: z.string().uuid(),
});

const uploadBodySchema = z.object({
  message_id: z.string().uuid('Invalid message ID'),
  encrypted_key: z.string().min(1, 'Encrypted key is required'),
});

// POST /api/v1/media/upload
mediaRouter.post(
  '/upload',
  asyncWrapper(requireAuth),
  upload.single('file'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);
    if (!req.file) throw new AppError('No file provided', 400);

    const parsed = uploadBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('message_id and encrypted_key are required', 400);
    }

    const { message_id, encrypted_key } = parsed.data;
    const { buffer, mimetype } = req.file;

    // Upload to Cloudinary
    const uploaded = await storageService.uploadFile(buffer, mimetype);

    // Store metadata in PostgreSQL
    const attachment = await attachmentsModel.create({
      id: randomUUID(),
      message_id,
      file_url: uploaded.file_url,
      media_type: mimetype,
      file_size_bytes: uploaded.file_size_bytes,
      encrypted_key,
      thumbnail_url: uploaded.thumbnail_url,
    });

    res.status(201).json({ data: attachment });
  }),
);

// GET /api/v1/media/:attachmentId
mediaRouter.get(
  '/:attachmentId',
  asyncWrapper(requireAuth),
  validate(attachmentIdParamsSchema, 'params'),
  asyncWrapper(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError('Unauthorized', 401);

    const { attachmentId } = req.params;

    const attachment = await attachmentsModel.findById(attachmentId);
    if (!attachment) throw new AppError('Attachment not found', 404);

    // Generate a signed URL for secure access
    const signedUrl = storageService.getSignedUrl(
      attachment.file_url,
      attachment.media_type,
    );

    res.status(200).json({
      data: {
        ...attachment,
        signed_url: signedUrl,
      },
    });
  }),
);
