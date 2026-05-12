import { db } from '../knex';

export type ConversationMemberRow = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: string;
  joined_at: Date;
  last_read_at: Date | null;
};

export type CreateConversationMemberInput = {
  id: string;
  conversation_id: string;
  user_id: string;
  role?: string;
  last_read_at?: Date | null;
};

export const conversationMembersModel = {
  async findByConversationId(
    conversationId: string,
  ): Promise<ConversationMemberRow[]> {
    return db<ConversationMemberRow>('conversation_members')
      .where({ conversation_id: conversationId })
      .orderBy('joined_at', 'asc');
  },

  async findByUserId(userId: string): Promise<ConversationMemberRow[]> {
    return db<ConversationMemberRow>('conversation_members').where({
      user_id: userId,
    });
  },

  async findByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<ConversationMemberRow | undefined> {
    return db<ConversationMemberRow>('conversation_members')
      .where({
        conversation_id: conversationId,
        user_id: userId,
      })
      .first();
  },

  // added isMember method to check if a user is a member of a conversation
  async isMember(conversationId: string, userId: string): Promise<boolean> {
    const member = await this.findByConversationAndUser(conversationId, userId);
    return member !== undefined;
  },

  async create(
    input: CreateConversationMemberInput,
  ): Promise<ConversationMemberRow> {
    const [member] = await db<ConversationMemberRow>('conversation_members')
      .insert(input)
      .returning('*');

    return member;
  },

  async updateLastReadAt(
    conversationId: string,
    userId: string,
    lastReadAt: Date = new Date(),
  ): Promise<ConversationMemberRow | undefined> {
    const [member] = await db<ConversationMemberRow>('conversation_members')
      .where({
        conversation_id: conversationId,
        user_id: userId,
      })
      .update({ last_read_at: lastReadAt })
      .returning('*');

    return member;
  },

  async deleteByConversationAndUser(
    conversationId: string,
    userId: string,
  ): Promise<number> {
    return db<ConversationMemberRow>('conversation_members')
      .where({
        conversation_id: conversationId,
        user_id: userId,
      })
      .delete();
  },
};
