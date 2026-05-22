import { cloudinary } from '../config/cloudinary';
import { Readable } from 'stream';

export type UploadedFile = {
  file_url: string;
  thumbnail_url: string | null;
  media_type: string;
  file_size_bytes: number;
  public_id: string;
};

const getResourceType = (
  mimeType: string,
): 'image' | 'video' | 'raw' | 'auto' => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'video'; // Cloudinary handles audio as video
  return 'raw';
};

const getFolder = (mimeType: string): string => {
  if (mimeType.startsWith('image/')) return 'culver/images';
  if (mimeType.startsWith('video/')) return 'culver/videos';
  if (mimeType.startsWith('audio/')) return 'culver/audio';
  return 'culver/documents';
};

export const storageService = {
  async uploadFile(
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<UploadedFile> {
    const resourceType = getResourceType(mimeType);
    const folder = getFolder(mimeType);
    const isImage = mimeType.startsWith('image/');

    return new Promise((resolve, reject) => {
      const uploadOptions: Parameters<
        typeof cloudinary.uploader.upload_stream
      >[0] = {
        folder,
        resource_type: resourceType,
        // Auto-compress and optimize images
        ...(isImage && {
          transformation: [
            {
              width: 1920,
              height: 1080,
              crop: 'limit',
              quality: 'auto',
              fetch_format: 'auto',
            },
          ],
          eager: [
            // Generate thumbnail automatically
            {
              width: 200,
              height: 200,
              crop: 'fill',
              quality: 'auto',
              format: 'jpg',
            },
          ],
          eager_async: false,
        }),
      };

      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error('Upload failed'));
            return;
          }

          const thumbnailUrl =
            isImage && result.eager?.[0]?.secure_url
              ? result.eager[0].secure_url
              : null;

          resolve({
            file_url: result.secure_url,
            thumbnail_url: thumbnailUrl,
            media_type: mimeType,
            file_size_bytes: result.bytes,
            public_id: result.public_id,
          });
        },
      );

      // buffer upload stream
      const readable = new Readable();
      readable.push(fileBuffer);
      readable.push(null);
      readable.pipe(stream);
    });
  },

  async deleteFile(publicId: string, mimeType: string): Promise<void> {
    const resourceType = getResourceType(mimeType);
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  },

  // Generate a signed URL with expiry for secure access
  getSignedUrl(publicId: string, mimeType: string): string {
    const resourceType = getResourceType(mimeType);
    return cloudinary.url(publicId, {
      resource_type: resourceType,
      secure: true,
      sign_url: true,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour
    });
  },
};
