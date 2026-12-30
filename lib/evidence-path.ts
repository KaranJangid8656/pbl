import fs from "node:fs/promises";
import path from "node:path";
export async function resolveEvidencePath(base: string, relative: string): Promise<string|null> {
  if (path.isAbsolute(relative)) return null;
  try {
    const root = await fs.realpath(path.join(base,"images"));
    const target = await fs.realpath(path.resolve(base,relative));
    const within = path.relative(root,target);
    if (within.startsWith("..") || path.isAbsolute(within) || path.extname(target).toLowerCase() !== ".png") return null;
    return (await fs.stat(target)).isFile() ? target : null;
  } catch { return null; }
}
