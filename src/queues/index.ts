import { notificationQueue, NotificationJobData } from './notification.queue';

export const queueNotification = async (
  data: NotificationJobData,
): Promise<void> => {
  await notificationQueue.add('send-notification', data, {
    jobId: `notification:${data.messageId}:${data.recipientId}`,
  });

  console.warn(
    `Notification queued for recipient ${data.recipientId} — message ${data.messageId}`,
  );
};
