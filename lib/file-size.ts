import { statSync } from "node:fs";
import path from "node:path";

// Size of a file under public/, read at build time and shown beside its download link, so someone
// on a metered connection knows what a tap will cost. Null if the file can't be read (the build's
// graph validation already fails on a missing download, so this is only a fallback).
export function fileSize(publicPath: string): string | null {
  try {
    const bytes = statSync(path.join(process.cwd(), "public", publicPath)).size;
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  } catch {
    return null;
  }
}
