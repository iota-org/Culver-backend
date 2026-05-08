import { db } from '../knex';

export type OtpRow = {
  id: string;
  user_id: string;
  key_id: number;
  public_key: string;
  used: boolean;
  created_at: Date;
};

export type CreateOtpInput = {
  id: string;
  user_id: string;
  key_id: number;
  public_key: string;
  used?: boolean;
};

export const otpsModel = {
  async findUnusedByUserId(userId: string): Promise<OtpRow[]> {
    return db<OtpRow>('otps')
      .where({ user_id: userId, used: false })
      .orderBy('created_at', 'asc');
  },

  async create(input: CreateOtpInput): Promise<OtpRow> {
    const [otp] = await db<OtpRow>('otps').insert(input).returning('*');

    return otp;
  },

  async markAsUsed(id: string): Promise<OtpRow | undefined> {
    const [otp] = await db<OtpRow>('otps')
      .where({ id })
      .update({ used: true })
      .returning('*');

    return otp;
  },
};