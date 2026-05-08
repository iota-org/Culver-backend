import { db } from '../knex';

export type DeviceRow = {
  id: string;
  user_id: string;
  device_token: string;
  platform: string | null;
  registration_id: string | null;
  created_at: Date;
};

export type CreateDeviceInput = {
  id: string;
  user_id: string;
  device_token: string;
  platform?: string | null;
  registration_id?: string | null;
};

export const devicesModel = {
  async findById(id: string): Promise<DeviceRow | undefined> {
    return db<DeviceRow>('devices').where({ id }).first();
  },

  async findByUserId(userId: string): Promise<DeviceRow[]> {
    return db<DeviceRow>('devices').where({ user_id: userId });
  },

  async create(input: CreateDeviceInput): Promise<DeviceRow> {
    const [device] = await db<DeviceRow>('devices').insert(input).returning('*');

    return device;
  },

  async deleteById(id: string): Promise<number> {
    return db<DeviceRow>('devices').where({ id }).delete();
  },
};