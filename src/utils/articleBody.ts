import { marked } from 'marked';

marked.setOptions({
	gfm: true,
	breaks: true,
});

/** Limpia artefactos de pegado (Word/Edge) y caracteres invisibles antes de parsear Markdown. */
export function cleanArticleBodySource(raw: string): string {
	let s = raw.replace(/\r\n/g, '\n');
	s = s.replace(/<!--\s*StartFragment\s*-->/gi, '');
	s = s.replace(/<!--\s*EndFragment\s*-->/gi, '');
	s = s.replace(/(?:^|\n)\s*StartFragment\s*(?:\n|$)/gi, '\n');
	s = s.replace(/(?:^|\n)\s*EndFragment\s*(?:\n|$)/gi, '\n');
	s = s.replace(/\u200b/g, '');
	// Keystatic guarda los saltos de línea manuales como "\" al final de la línea. Un "\" seguido de
	// una línea que solo tiene "\" es en realidad un cambio de párrafo; y un "\" final suelto se
	// mostraba como barra literal.
	s = s.replace(/\\\n\\(?=\n|$)/g, '\n');
	s = s.replace(/^\\[ \t]*$/gm, '');
	s = s.replace(/\\(?=[ \t]*(?:\n[ \t]*\n|\s*$))/g, '');
	return s.trim();
}

/** Convierte el cuerpo de la noticia (.mdoc tras el frontmatter) a HTML seguro para `set:html`. */
export function articleBodyMarkdownToHtml(raw: string): string {
	const cleaned = cleanArticleBodySource(raw);
	const out = marked.parse(cleaned, { async: false });
	if (typeof out !== 'string') {
		throw new Error('articleBodyMarkdownToHtml: se esperaba salida síncrona');
	}
	return out;
}

/** Minutos estimados de lectura (≈200 palabras por minuto, mínimo 1). */
export function readingMinutes(raw: string): number {
	const text = cleanArticleBodySource(raw)
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // imágenes
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links → solo el texto
		.replace(/[#>*_`~\-|\\]/g, ' ');
	const words = text.split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 200));
}
