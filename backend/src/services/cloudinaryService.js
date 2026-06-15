// server/src/services/cloudinaryService.js
import { v2 as cloudinary } from "cloudinary";
import logger from "../utils/logger.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a file buffer to Cloudinary.
 *
 * @param {Buffer} buffer      - Raw file bytes from multer memoryStorage
 * @param {object} opts
 * @param {string} opts.folder - Cloudinary folder, e.g. "gallery/basketball"
 * @param {boolean} opts.isVideo
 * @returns {{ public_id, media_url, thumbnail_url, duration_seconds }}
 */
export const uploadMedia = (buffer, { folder, isVideo }) => {
  return new Promise((resolve, reject) => {
    const baseOpts = {
      folder,
      eager_async: false,
    };

    const uploadOpts = isVideo
      ? {
          ...baseOpts,
          resource_type: "video",
          eager: [
            // streaming MP4
            { format: "mp4", quality: "auto:good", video_codec: "h264" },
            // JPEG thumbnail at 2-second mark
            { format: "jpg", crop: "fill", width: 640, height: 360, so: "2.0" },
          ],
        }
      : {
          ...baseOpts,
          resource_type: "image",
          // Cap resolution but keep aspect ratio; deliver as WebP
          transformation: [{ width: 1920, crop: "limit" }],
          eager: [
            { format: "webp", quality: "auto:good", fetch_format: "auto" },
          ],
        };

    const stream = cloudinary.uploader.upload_stream(uploadOpts, (error, result) => {
      if (error) return reject(error);

      if (isVideo) {
        resolve({
          public_id:        result.public_id,
          media_url:        result.eager[0].secure_url,   // MP4
          thumbnail_url:    result.eager[1].secure_url,   // JPEG at 2s
          duration_seconds: Math.round(result.duration ?? 0),
        });
      } else {
  resolve({
    public_id:        result.public_id,
    media_url:        result.secure_url,   // ← raw upload URL, max 1920px from transformation
    thumbnail_url:    null,
    duration_seconds: null,
  });
}
    });

    stream.end(buffer);
  });
};

/**
 * Delete a Cloudinary asset by public_id.
 * Errors are logged but never re-thrown — a failed delete should never
 * crash the caller; the asset simply becomes an orphan to clean up later.
 *
 * @param {string} publicId
 * @param {'image'|'video'} resourceType
 */
// cloudinaryService.js
export const deleteMedia = async (publicId, resourceType) => {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    logger.info({ message: "cloudinary:deleted", publicId, resourceType });
    return true;                          // ← add
  } catch (err) {
    logger.error({
      message: "cloudinary:delete_failed",
      publicId,
      resourceType,
      error: err.message,
    });
    return false;                         // ← add
  }
};