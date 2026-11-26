import fs from "fs";
import os from "os";
import path from "path";

const BUNDLED_DATA_DIR = path.join(process.cwd(), ".data");
const TMP_DATA_DIR = path.join(os.tmpdir(), "rotorcraft-academy-data");

let resolvedDataDir: string | null = null;

/**
 * Returns a writable directory for server-side JSON persistence.
 * - Locally: uses `<project>/.data`.
 * - On Vercel (read-only deployment filesystem): uses `<os.tmpdir()>/rotorcraft-academy-data`
 *   and seeds files from bundled `.data` on first access so reads/writes never throw EROFS.
 */
export function getWritableDataDir(): string {
  if (resolvedDataDir) return resolvedDataDir;

  const isServerlessReadOnly = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  );

  if (!isServerlessReadOnly) {
    try {
      if (!fs.existsSync(BUNDLED_DATA_DIR)) {
        fs.mkdirSync(BUNDLED_DATA_DIR, { recursive: true });
      }
      fs.accessSync(BUNDLED_DATA_DIR, fs.constants.W_OK);
      resolvedDataDir = BUNDLED_DATA_DIR;
      return resolvedDataDir;
    } catch {
      // Fall through to writable tmp directory
    }
  }

  if (!fs.existsSync(TMP_DATA_DIR)) {
    fs.mkdirSync(TMP_DATA_DIR, { recursive: true });
  }
  resolvedDataDir = TMP_DATA_DIR;
  return resolvedDataDir;
}

/**
 * Resolves a relative file path inside the writable data directory,
 * creating parent folders and seeding from bundled `.data` when running from `/tmp`.
 */
export function resolveDataFile(relativePath: string): string {
  const dir = getWritableDataDir();
  const targetPath = path.join(dir, relativePath);
  const parentDir = path.dirname(targetPath);

  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  if (dir !== BUNDLED_DATA_DIR && !fs.existsSync(targetPath)) {
    const bundledPath = path.join(BUNDLED_DATA_DIR, relativePath);
    if (fs.existsSync(bundledPath)) {
      try {
        fs.copyFileSync(bundledPath, targetPath);
      } catch {
        // Ignore seed copy errors; caller will fall back to defaults
      }
    }
  }

  return targetPath;
}
