import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Absolute path of server/uploads
export const UPLOADS_DIR = path.join(__dirname, "..", "uploads");

// Thumbnails and profile photos are served publicly. Everything else goes through protected routes.
export const THUMBNAILS_DIR = path.join(UPLOADS_DIR, "thumbnails");
export const AVATARS_DIR = path.join(UPLOADS_DIR, "avatars");