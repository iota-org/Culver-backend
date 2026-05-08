import { db } from '../knex';

export type SessionRow = {
  id: string;
  user_id: string;
  device_id: string | null;
  refresh_token: string;
  expires_at: Date;
  created_at: Date;
};

export type CreateSessionInput = {
  id: string;
  user_id: string;
  device_id?: string | null;
  refresh_token: string;
  expires_at: Date;
};

export const sessionsModel = {
  async findById(id: string): Promise<SessionRow | undefined> {
    return db<SessionRow>('sessions').where({ id }).first();
  },

  async findByRefreshToken(
    refreshToken: string,
  ): Promise<SessionRow | undefined> {
    return db<SessionRow>('sessions')
      .where({ refresh_token: refreshToken })
      .first();
  },

  async findByUserId(userId: string): Promise<SessionRow[]> {
    return db<SessionRow>('sessions').where({ user_id: userId });
  },

  async create(input: CreateSessionInput): Promise<SessionRow> {
    const [session] = await db<SessionRow>('sessions')
      .insert(input)
      .returning('*');

    return session;
  },

  async deleteById(id: string): Promise<number> {
    return db<SessionRow>('sessions').where({ id }).delete();
  },

  async deleteExpired(now: Date = new Date()): Promise<number> {
    return db<SessionRow>('sessions').where('expires_at', '<', now).delete();
  },
};