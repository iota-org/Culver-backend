import { Worker, Job } from 'bullmq';
import { redisClient } from '../config/redis';
import { NotificationJobData } from './notification.queue';

const processNotification = async (
  job: Job<NotificationJobData>,
): Promise<void> => {
  const { messageId, conversationId, senderId, recipientId, messageType } =
    job.data;

  console.warn(
    `Processing notification job ${job.id} — message ${messageId} for recipient ${recipientId}`,
  );

  //still need to implement with FCM send pending device token flow

  console.warn(
    `Notification job ${job.id} processed — FCM send pending device token flow`,
  );
};

export const notificationWorker = new Worker<NotificationJobData>(
  'notifications',
  processNotification,
  {
    connection: redisClient,
    concurrency: 10,
  },
);

notificationWorker.on('completed', (job) => {
  console.warn(`Notification job ${job.id} completed`);
});

notificationWorker.on('failed', (job, err) => {
  console.error(`Notification job ${job?.id} failed:`, err.message);
});
