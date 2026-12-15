import fs from "fs/promises";
import path from "path";
import { UPLOADS_DIR } from "../config/paths.js";

// Deletes a stored file given its public path, e.g. "/uploads/thumbnails/abc.jpg".
export default async function deleteUpload(publicPath) {
  if (!publicPath || !publicPath.startsWith("/uploads/")) return;

  const fullPath = path.join(UPLOADS_DIR, publicPath.replace("/uploads/", ""));

  // Safety: never touch anything outside the uploads folder
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) return;

  try {
    await fs.unlink(fullPath);
  } catch {
    /* file already gone: nothing to do */
  }
}