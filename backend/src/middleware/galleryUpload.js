// server/src/middleware/galleryUpload.js
import multer from "multer";

// ── Allowed MIME types ────────────────────────────────────────
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
]);

// ── Magic byte signatures ─────────────────────────────────────
// Returns true if the buffer's header matches the declared MIME type.
const checkMagicBytes = (buffer, mimetype) => {
  if (buffer.length < 12) return false;

  switch (mimetype) {
    case "image/jpeg":
      // FF D8 FF
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

    case "image/png":
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );

    case "image/webp":
      // Bytes 0-3 = "RIFF", bytes 8-11 = "WEBP"
      return (
        buffer[0] === 0x52 && buffer[1] === 0x49 &&   // RI
        buffer[2] === 0x46 && buffer[3] === 0x46 &&   // FF
        buffer[8] === 0x57 && buffer[9] === 0x45 &&   // WE
        buffer[10] === 0x42 && buffer[11] === 0x50    // BP
      );

    case "video/mp4":
    case "video/quicktime":
      // "ftyp" box at offset 4 (bytes 4-7)
      return (
        buffer[4] === 0x66 && buffer[5] === 0x74 &&
        buffer[6] === 0x79 && buffer[7] === 0x70
      );

    case "video/webm":
      // 1A 45 DF A3
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );

    default:
      return false;
  }
};

// ── Multer instance ───────────────────────────────────────────
// Outer fileSize limit is the larger cap (100 MB for videos).
// Per-type enforcement (images ≤ 10 MB) happens in the controller
// after MIME is known.
const MAX_UPLOAD_BYTES = parseInt(process.env.MAX_VIDEO_SIZE_MB ?? "100") * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error(
        `Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WebP, MP4, MOV, WebM.`,
      );
      err.status = 400;
      cb(err);
    }
  },
});


// export const galleryUploadMiddleware = upload.single("media");
// ── Exported middleware: single field "media" ─────────────────
export const galleryUploadMiddleware = (req, res, next) => {
  upload.single("media")(req, res, (err) => {
    if (err) return next(err);
    next(); // req.file AND req.body both populated here
  });
};


// ── Magic-byte guard (use after galleryUploadMiddleware) ──────
export const validateMagicBytes = (req, res, next) => {
  if (!req.file) return next(); // multer will have already errored

  const { buffer, mimetype } = req.file;

  if (!checkMagicBytes(buffer, mimetype)) {
    return res.status(400).json({
      success: false,
      message:
        "File content does not match its declared type. Spoofed extensions are not allowed.",
      data: null,
      error: "INVALID_FILE",
    });
  }

  next();
};