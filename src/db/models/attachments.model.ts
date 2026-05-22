import { db } from '../knex';

export type AttachmentRow = {
  id: string;
  message_id: string;
  file_url: string;
  media_type: string;
  file_size_bytes: number;
  encrypted_key: string;
  thumbnail_url: string | null;
  public_id: string | null;
  created_at: Date;
};

export type CreateAttachmentInput = {
  id: string;
  message_id: string;
  file_url: string;
  media_type: string;
  file_size_bytes: number;
  encrypted_key: string;
  thumbnail_url?: string | null;
  public_id?: string | null;
};

export const attachmentsModel = {
  async findById(id: string): Promise<AttachmentRow | undefined> {
    return db<AttachmentRow>('attachments').where({ id }).first();
  },

  async findByMessageId(messageId: string): Promise<AttachmentRow[]> {
    return db<AttachmentRow>('attachments')
      .where({ message_id: messageId })
      .orderBy('created_at', 'asc');
  },

  async create(input: CreateAttachmentInput): Promise<AttachmentRow> {
    const [attachment] = await db<AttachmentRow>('attachments')
      .insert(input)
      .returning('*');

    return attachment;
  },

  async deleteById(id: string): Promise<number> {
    return db<AttachmentRow>('attachments').where({ id }).delete();
  },
};
