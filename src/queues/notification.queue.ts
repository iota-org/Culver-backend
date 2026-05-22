import { Queue } from 'bullmq';
import { redisClient } from '../config/redis';

export type NotificationJobData = {
  messageId: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  messageType: string;
  sentAt: string;
};

export const notificationQueue = new Queue<NotificationJobData>(
  'notifications',
  {
    connection: redisClient,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    },
  },
);
