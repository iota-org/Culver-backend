import { db } from '../knex';

export type ConversationRow = {
  id: string;
  type: string;
  name: string | null;
  avatar_url: string | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
};

export type CreateConversationInput = {
  id: string;
  type: string;
  name?: string | null;
  avatar_url?: string | null;
  created_by?: string | null;
};

export type UpdateConversationInput = {
  name?: string | null;
  avatar_url?: string | null;
  updated_at?: Date;
};

export const conversationsModel = {
  async findById(id: string): Promise<ConversationRow | undefined> {
    return db<ConversationRow>('conversations').where({ id }).first();
  },

  async findByCreatorId(userId: string): Promise<ConversationRow[]> {
    return db<ConversationRow>('conversations')
      .where({ created_by: userId })
      .orderBy('updated_at', 'desc');
  },

  async create(input: CreateConversationInput): Promise<ConversationRow> {
    const [conversation] = await db<ConversationRow>('conversations')
      .insert(input)
      .returning('*');

    return conversation;
  },

  async updateById(
    id: string,
    input: UpdateConversationInput,
  ): Promise<ConversationRow | undefined> {
    const [conversation] = await db<ConversationRow>('conversations')
      .where({ id })
      .update({
        ...input,
        updated_at: input.updated_at ?? new Date(),
      })
      .returning('*');

    return conversation;
  },

  async deleteById(id: string): Promise<number> {
    return db<ConversationRow>('conversations').where({ id }).delete();
  },
};