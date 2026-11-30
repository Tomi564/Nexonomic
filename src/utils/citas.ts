import yaml from 'js-yaml';
import { coerceFrontmatterValues } from './noticias';

const yamlFiles = import.meta.glob('../content/citas/*.yaml', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

/** Parsea el YAML que guarda Keystatic (soporta `>-`, comillas, fechas, etc.). */
export function parseYamlFields(raw: string): Record<string, string> {
	try {
		const parsed = yaml.load(raw);
		if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
			return coerceFrontmatterValues(parsed as Record<string, unknown>);
		}
	} catch (err) {
		console.warn('[citas] YAML inválido:', err);
	}
	return {};
}

export type CitaEntry = {
	slug: string;
	author: string;
	role: string;
	text: string;
	fechaPublicacion: string;
};

export function getCitas(): CitaEntry[] {
	return Object.entries(yamlFiles)
		.map(([path, raw]) => {
			const slug = path.split('/').pop()!.replace('.yaml', '');
			const data = parseYamlFields(raw);
			return {
				slug,
				author: data.author ?? '',
				role: data.role ?? '',
				text: data.text ?? '',
				fechaPublicacion: data.fechaPublicacion ?? '',
			};
		})
		.filter((q) => q.text);
}
