import path from 'node:path';

export const PORT = process.env.PORT || 8000;
export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(import.meta.dirname, 'data');
export const DB_PATH = path.join(DATA_DIR, 'db.json');
export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;
export const RESET_CODE_TTL_MS = 15 * 60 * 1000;
export const RESET_MAX_ATTEMPTS = 5;
export const RESET_RESEND_COOLDOWN_MS = 60 * 1000;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const RESET_CODE_MINUTES = RESET_CODE_TTL_MS / 60000;
export const AVATAR_DIR = path.join(DATA_DIR, 'avatars');
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const MAX_BODY_BYTES = 256 * 1024;
export const MAX_AVATAR_BODY_BYTES = 4 * 1024 * 1024;
export const AVATAR_TYPES = {
  'image/jpeg': { ext: 'jpg', magic: [0xff, 0xd8, 0xff] },
  'image/png': { ext: 'png', magic: [0x89, 0x50, 0x4e, 0x47] },
};
export const AVATAR_CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png' };
