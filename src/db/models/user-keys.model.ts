import { db } from '../knex';

export type UserKeyRow = {
  id: string;
  user_id: string;
  identity_public_key: string;
  signed_prekey: string;
  signed_prekey_signature: string;
  signed_prekey_ts: Date;
  updated_at: Date;
};

export type UpsertUserKeyInput = {
  id: string;
  user_id: string;
  identity_public_key: string;
  signed_prekey: string;
  signed_prekey_signature: string;
  signed_prekey_ts: Date;
};

export const userKeysModel = {
  async findByUserId(userId: string): Promise<UserKeyRow | undefined> {
    return db<UserKeyRow>('user_keys').where({ user_id: userId }).first();
  },

  async upsert(input: UpsertUserKeyInput): Promise<UserKeyRow> {
    const [userKey] = await db<UserKeyRow>('user_keys')
      .insert({
        ...input,
        updated_at: new Date(),
      })
      .onConflict('user_id')
      .merge({
        identity_public_key: input.identity_public_key,
        signed_prekey: input.signed_prekey,
        signed_prekey_signature: input.signed_prekey_signature,
        signed_prekey_ts: input.signed_prekey_ts,
        updated_at: new Date(),
      })
      .returning('*');

    return userKey;
  },
};