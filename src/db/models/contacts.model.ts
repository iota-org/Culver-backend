import { db } from '../knex';

export type ContactRow = {
  id: string;
  owner_id: string;
  contact_user_id: string;
  display_name: string | null;
  created_at: Date;
};

export type CreateContactInput = {
  id: string;
  owner_id: string;
  contact_user_id: string;
  display_name?: string | null;
};

export type UpdateContactInput = {
  display_name?: string | null;
};

export const contactsModel = {
  async findByOwnerId(ownerId: string): Promise<ContactRow[]> {
    return db<ContactRow>('contacts')
      .where({ owner_id: ownerId })
      .orderBy('created_at', 'desc');
  },

  async findByOwnerAndContact(
    ownerId: string,
    contactUserId: string,
  ): Promise<ContactRow | undefined> {
    return db<ContactRow>('contacts')
      .where({
        owner_id: ownerId,
        contact_user_id: contactUserId,
      })
      .first();
  },

  async create(input: CreateContactInput): Promise<ContactRow> {
    const [contact] = await db<ContactRow>('contacts')
      .insert(input)
      .returning('*');

    return contact;
  },

  async updateDisplayName(
    ownerId: string,
    contactUserId: string,
    input: UpdateContactInput,
  ): Promise<ContactRow | undefined> {
    const [contact] = await db<ContactRow>('contacts')
      .where({
        owner_id: ownerId,
        contact_user_id: contactUserId,
      })
      .update(input)
      .returning('*');

    return contact;
  },

  async deleteByOwnerAndContact(
    ownerId: string,
    contactUserId: string,
  ): Promise<number> {
    return db<ContactRow>('contacts')
      .where({
        owner_id: ownerId,
        contact_user_id: contactUserId,
      })
      .delete();
  },
};