import { db } from '../knex';

export type UserRow = {
  id: string;
  phone_number: string;
  name: string;
  avatar_url: string | null;
  bio: string | null;
  is_verified: boolean;
  last_seen_at: Date | null;
  created_at: Date;
};

export type PublicUser = Pick<
  UserRow,
  'id' | 'phone_number' | 'name' | 'avatar_url' | 'bio' | 'is_verified' | 'last_seen_at' | 'created_at'
>;

export type UpdateUserProfileInput = {
  name?: string;
  avatar_url?: string | null;
  bio?: string | null;
};

const publicUserColumns = [
  'id',
  'phone_number',
  'name',
  'avatar_url',
  'bio',
  'is_verified',
  'last_seen_at',
  'created_at',
] satisfies Array<keyof PublicUser>;

export const usersModel = {
  async findById(id: string): Promise<PublicUser | undefined> {
    return db<UserRow>('users')
      .select(publicUserColumns)
      .where({ id })
      .first();
  },

  async findByPhoneNumber(phoneNumber: string): Promise<PublicUser | undefined> {
    return db<UserRow>('users')
      .select(publicUserColumns)
      .where({ phone_number: phoneNumber })
      .first();
  },

  async updateProfile(
    id: string,
    input: UpdateUserProfileInput,
  ): Promise<PublicUser | undefined> {
    const [updatedUser] = await db<UserRow>('users')
      .where({ id })
      .update(input)
      .returning(publicUserColumns);

    return updatedUser;
  },
};