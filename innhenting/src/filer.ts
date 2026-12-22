import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { z } from 'zod';

export const datafil = (navn: string) => fileURLToPath(new URL(`../../data/${navn}`, import.meta.url));

/** Leser en datafil. Null betyr at den ikke finnes ennå. En ugyldig fil er en feil. */
export async function lesFil<S extends z.ZodType>(sti: string, skjema: S): Promise<z.output<S> | null> {
  let tekst: string;
  try {
    tekst = await readFile(sti, 'utf8');
  } catch (feil) {
    if ((feil as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw feil;
  }
  return skjema.parse(JSON.parse(tekst));
}

export async function skrivFil(sti: string, innhold: unknown): Promise<void> {
  await mkdir(dirname(sti), { recursive: true });
  await writeFile(sti, `${JSON.stringify(innhold, null, 1)}\n`);
}
