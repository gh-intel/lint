// Judges text for AI-sounding wording. Library for gate.ts, and a command:
//   bun tools/public-text/check.ts <file>...     lists the hits; exits 1 when the total reaches the limit
import { LIMIT, RULES, type Rule } from "./rules.ts";

export type Line = { file: string; line: number; text: string };
export type Hit = Line & { rule: Rule; proposal?: string };

const JA = /[ぁ-んァ-ヶ]/;
const CODE = /\.(?:ts|tsx|js|mjs|go|astro)$/;

/** The readable text of one line: comments, code, tags, link targets and front matter keys removed. */
export function readable(file: string, line: string): string {
	let s = line;
	if (CODE.test(file)) {
		if (/^\s*(?:\/\/|\/?\*)/.test(s)) return "";
		const strings = [...s.matchAll(/"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2]);
		s = strings.filter((t) => JA.test(t) || /\w+ \w+ \w+/.test(t)).join("。 ");
	}
	return s
		.replace(/<!--.*?-->/g, "")
		.replace(/`[^`]*`/g, "x")
		.replace(/\]\([^)]*\)/g, "]")
		.replace(/https?:\/\/\S+/g, "")
		.replace(/<[^>]+>/g, " ")
		.replace(/\{\{.*?\}\}/g, "")
		.trim();
}

/** The lines of a file that are prose: fenced code is left out. */
export function proseLines(file: string, content: string): Line[] {
	const out: Line[] = [];
	let fence = "";
	content.split("\n").forEach((text, i) => {
		const mark = CODE.test(file) ? null : /^\s*(```+|~~~+)/.exec(text);
		if (mark && (!fence || mark[1].startsWith(fence))) {
			fence = fence ? "" : mark[1];
			return;
		}
		if (!fence && text.trim()) out.push({ file, line: i + 1, text });
	});
	return out;
}

export function hits(lines: Line[]): Hit[] {
	const out: Hit[] = [];
	for (const l of lines) {
		for (const s of readable(l.file, l.text).split(/(?<=[。！？!?])\s*|(?<=\.)\s+/)) {
			// A table cell that holds only a dash means "none".
			const text = s.replace(/\|\s*—\s*(?=\|)/g, "| ").trim();
			if (!text) continue;
			const lang = JA.test(text) ? "ja" : "en";
			for (const rule of RULES) {
				if (rule.lang !== lang || !rule.pattern.test(text)) continue;
				const proposal = rule.fix?.(text);
				out.push({ ...l, text, rule, proposal: proposal === text ? undefined : proposal });
			}
		}
	}
	return out;
}

export const score = (h: Hit[]) => h.reduce((n, x) => n + x.rule.weight, 0);
export const isSlop = (h: Hit[]) => score(h) >= LIMIT;

if (import.meta.main) {
	const files = process.argv.slice(2);
	const found = hits((await Promise.all(files.map(async (f) => proseLines(f, await Bun.file(f).text())))).flat());
	for (const h of found) console.log(`${h.file}:${h.line}: [${h.rule.id}] ${h.text}`);
	console.log(`${found.length} hits, score ${score(found)} (limit ${LIMIT})`);
	process.exit(isSlop(found) ? 1 : 0);
}
