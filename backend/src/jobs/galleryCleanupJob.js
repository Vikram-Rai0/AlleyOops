// server/src/jobs/galleryCleanupJob.js
// Nightly cron: hard-deletes expired event media from Cloudinary + DB.
// Visibility is already controlled by WHERE event_at > NOW() in public queries —
// this job reclaims Cloudinary storage for items that have been invisible for ≥24 h.
import cron from "node-cron";
import { deleteMedia } from "../services/cloudinaryService.js";
import { getExpiredEventMedia, batchDeleteEventMedia } from "../services/galleryService.js";
import logger from "../utils/logger.js";

export const startGalleryCleanupJob = () => {
  // Run at 2:00 AM every night
  cron.schedule("0 2 * * *", async () => {
    logger.info({ message: "gallery-cleanup:start" });

    try {
      const expired = await getExpiredEventMedia();

      if (!expired.length) {
        logger.info({ message: "gallery-cleanup:nothing_to_clean" });
        return;
      }

      const successfulIds = [];

      for (const row of expired) {
        try {
          await deleteMedia(row.cloudinary_public_id, row.media_type);
          successfulIds.push(row.id);
        } catch (err) {
          // deleteMedia already logs internally; continue the loop so one
          // failed Cloudinary delete doesn't block the rest.
          logger.error({
            message: "gallery-cleanup:cloudinary_delete_failed",
            id: row.id,
            publicId: row.cloudinary_public_id,
            error: err.message,
          });
        }
      }

      // Only remove DB rows whose Cloudinary assets were successfully deleted
      if (successfulIds.length) {
        await batchDeleteEventMedia(successfulIds);
      }

      logger.info({
        message: "gallery-cleanup:done",
        total: expired.length,
        removed: successfulIds.length,
        failed: expired.length - successfulIds.length,
      });
    } catch (err) {
      logger.error({
        message: "gallery-cleanup:failed",
        error: err.message,
        stack: err.stack,
      });
    }
  });

  logger.info({ message: "gallery-cleanup:scheduled", schedule: "0 2 * * * (2:00 AM daily)" });
};