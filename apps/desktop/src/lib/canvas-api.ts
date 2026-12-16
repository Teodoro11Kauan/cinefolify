/**
 * O que o quadro (tldraw, carregado sob demanda) expõe para a página da teoria.
 * Fica num arquivo separado para a página não puxar o tldraw no bundle principal.
 */
export interface CanvasApi {
  /** Snapshot completo (document + session) para gravar em theories.canvas_json */
  snapshot(): unknown;
  /** Quantas formas existem na página atual */
  shapeCount(): number;
  exportPng(): Promise<Blob | null>;
  exportSvg(): Promise<string | null>;
  /** Textos do quadro organizados para virar Markdown */
  outline(): CanvasOutline;
}

export interface CanvasOutline {
  /** Molduras (frames) com os textos que estão dentro delas */
  frames: { name: string; items: string[] }[];
  /** Textos soltos, na ordem de leitura (de cima para baixo, da esquerda para a direita) */
  loose: string[];
  /** Setas que ligam duas formas com texto */
  links: { from: string; to: string; label: string }[];
}

/** Monta o Markdown de uma teoria em quadro. */
export function outlineToMarkdown(o: CanvasOutline, meta: { name: string; titleName: string; author?: string | null }) {
  const lines: string[] = [`# ${meta.name}`, ''];
  lines.push(`Teoria${meta.author ? ` de @${meta.author}` : ''} sobre *${meta.titleName}*. Exportada do Cinefolify.`, '');
  for (const f of o.frames) {
    lines.push(`## ${f.name || 'Moldura'}`, '');
    if (f.items.length) lines.push(...f.items.map((t) => `- ${oneLine(t)}`));
    else lines.push('_(vazia)_');
    lines.push('');
  }
  if (o.loose.length) {
    lines.push(o.frames.length ? '## Outras anotações' : '## Anotações', '');
    lines.push(...o.loose.map((t) => `- ${oneLine(t)}`), '');
  }
  if (o.links.length) {
    lines.push('## Ligações', '');
    lines.push(...o.links.map((l) => `- ${oneLine(l.from)} → ${oneLine(l.to)}${l.label ? ` (${oneLine(l.label)})` : ''}`), '');
  }
  if (!o.frames.length && !o.loose.length && !o.links.length) lines.push('_O quadro ainda não tem textos._', '');
  return lines.join('\n');
}

function oneLine(s: string) {
  return s.replace(/\s*\n+\s*/g, ' / ').trim();
}
