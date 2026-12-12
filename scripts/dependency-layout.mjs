import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

export const dependencyFile = (name) =>
  name.endsWith('_filetest.gno') ? join('filetests', name) : name;

export async function removePinnedFlatFiletest(directory, name, digest) {
  if (!name.endsWith('_filetest.gno')) return;
  const oldFlat = join(directory, name);
  try {
    const old = await readFile(oldFlat);
    if (createHash('sha256').update(old).digest('hex') !== digest)
      throw Error('Refusing to replace a modified flat filetest: ' + oldFlat);
    await unlink(oldFlat);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
