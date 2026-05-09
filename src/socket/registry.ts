import { redisClient } from '../config/redis';

const REGISTRY_PREFIX = 'socket:user:';
const SOCKET_TTL = 60 * 60 * 24; // 24 hours

export const registerConnection = async (
  userId: string,
  socketId: string,
): Promise<void> => {
  await redisClient.set(
    `${REGISTRY_PREFIX}${userId}`,
    socketId,
    'EX',
    SOCKET_TTL,
  );
};

export const removeConnection = async (userId: string): Promise<void> => {
  await redisClient.del(`${REGISTRY_PREFIX}${userId}`);
};

export const getSocketId = async (userId: string): Promise<string | null> => {
  return redisClient.get(`${REGISTRY_PREFIX}${userId}`);
};

export const isUserOnline = async (userId: string): Promise<boolean> => {
  const socketId = await getSocketId(userId);
  return socketId !== null;
};
