/**
 * Invitados = personas entrevistadas en el programa (campo "Invitado" de cada Programa).
 * No hay que cargar nada extra en Keystatic. Si una Cita tiene como autor a un invitado
 * (mismo nombre, sin importar tildes ni mayúsculas), se suma a su página /invitados/<slug>.
 * Los autores de citas que NO fueron entrevistados no tienen página.
 */
import { getCitas, type CitaEntry } from './citas';
import { getNoticias, sortNoticiasRecentFirst, type NoticiaEntry } from './noticias';
import { getProgramas, resolveProgramaYoutubeId, sortProgramasRecentFirst, type ProgramaEntry } from './programas';
import { extractYoutubeId } from './youtube';

export type Invitado = {
  slug: string;
  name: string;
  role: string;
  programas: ProgramaEntry[];
  citas: CitaEntry[];
  noticias: NoticiaEntry[];
};

/** "Juan Carlos De Pablo" → "juan carlos de pablo" (sin tildes, espacios normalizados). */
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** "Santiago Riobó" → "santiago-riobo" */
export function invitadoSlug(name: string): string {
  return normalizeName(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function invitadoHref(name: string): string {
  return `/invitados/${invitadoSlug(name)}/`;
}

let cache: Promise<Invitado[]> | null = null;

/** Todos los invitados, ordenados por su episodio más reciente. */
export function getInvitados(): Promise<Invitado[]> {
  cache ??= buildInvitados();
  return cache;
}

async function buildInvitados(): Promise<Invitado[]> {
  const programas = sortProgramasRecentFirst(await getProgramas());
  const citas = getCitas();
  const noticias = sortNoticiasRecentFirst(await getNoticias());

  const byKey = new Map<string, Invitado>();
  const ensure = (name: string): Invitado | null => {
    // Solo se crean invitados desde Programas (ver más abajo).
    const key = normalizeName(name);
    const slug = invitadoSlug(name);
    if (!key || !slug) return null;
    let inv = byKey.get(key);
    if (!inv) {
      inv = { slug, name: name.trim(), role: '', programas: [], citas: [], noticias: [] };
      byKey.set(key, inv);
    }
    return inv;
  };

  for (const p of programas) {
    const inv = ensure(p.data.guest ?? '');
    if (!inv) continue;
    inv.programas.push(p);
    if (!inv.role && p.data.guestRole) inv.role = p.data.guestRole.trim();
  }

  for (const c of citas) {
    const inv = byKey.get(normalizeName(c.author));
    if (!inv) continue; // autor de cita que no pasó por el programa: sin página
    inv.citas.push(c);
    if (!inv.role && c.role) inv.role = c.role.trim();
  }

  // Notas: las que comparten video con un episodio del invitado, o que lo nombran en el título.
  for (const inv of byKey.values()) {
    const videoIds = new Set(inv.programas.map((p) => resolveProgramaYoutubeId(p.data)).filter(Boolean));
    const nameKey = normalizeName(inv.name);
    inv.noticias = noticias.filter((n) => {
      const id = extractYoutubeId(n.data.youtubeUrl ?? '');
      if (id && videoIds.has(id)) return true;
      return normalizeName(n.data.title ?? '').includes(nameKey);
    });
  }

  // byKey conserva el orden de inserción: programas ya vienen del más reciente al más viejo.
  return [...byKey.values()];
}

/** Mapa nombre normalizado → href, para enlazar nombres desde otras páginas. */
export async function getInvitadoHrefMap(): Promise<Map<string, string>> {
  const invitados = await getInvitados();
  return new Map(invitados.map((i) => [normalizeName(i.name), `/invitados/${i.slug}/`]));
}
