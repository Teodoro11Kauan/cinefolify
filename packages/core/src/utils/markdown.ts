/**
 * Markdown do Cinefolify: um subconjunto pequeno e previsível, igual no
 * mobile e no desktop. Gera uma árvore (não HTML): cada plataforma desenha
 * com os próprios componentes, então não existe innerHTML nem XSS.
 *
 * Suporta: # títulos (1–3), **negrito**, *itálico*, ~~riscado~~, `código`,
 * blocos ``` ```, > citação, listas (- e 1.), ---, [links](https://...),
 * links soltos e ||spoiler||. Quebra de linha simples vira quebra de linha
 * (é o que quem escreve uma review espera).
 */

export type MdInline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: MdInline[] }
  | { type: 'em'; children: MdInline[] }
  | { type: 'strike'; children: MdInline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: MdInline[] }
  | { type: 'spoiler'; id: number; children: MdInline[] }
  | { type: 'br' };

export type MdBlock =
  | { type: 'heading'; level: 1 | 2 | 3; children: MdInline[] }
  | { type: 'paragraph'; children: MdInline[] }
  | { type: 'quote'; children: MdBlock[] }
  | { type: 'list'; ordered: boolean; start: number; items: MdInline[][] }
  | { type: 'code'; text: string; lang: string | null }
  | { type: 'hr' };

const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const FENCE = /^\s{0,3}(```|~~~)\s*([\w+-]*)\s*$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const BULLET = /^\s{0,3}[-*+]\s+(.*)$/;
const ORDERED = /^\s{0,3}(\d{1,9})[.)]\s+(.*)$/;

/** Só http(s) e mailto viram link clicável. `javascript:` e afins ficam como texto. */
export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^https?:\/\/[^\s]+$/i.test(h)) return h;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return h;
  return null;
}

export function parseMarkdown(source: string | null | undefined): MdBlock[] {
  const counter = { spoiler: 0 };
  return parseBlocks((source ?? '').replace(/\r\n?/g, '\n').split('\n'), counter);
}

function parseBlocks(lines: string[], counter: { spoiler: number }): MdBlock[] {
  const blocks: MdBlock[] = [];
  let i = 0;
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n'), counter) });
      paragraph = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      flushParagraph();
      i++;
      continue;
    }

    const fence = line.match(FENCE);
    if (fence) {
      flushParagraph();
      const marker = fence[1];
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        body.push(lines[i]);
        i++;
      }
      i++; // fecha o bloco (ou fim do texto)
      blocks.push({ type: 'code', text: body.join('\n'), lang: fence[2] || null });
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      flushParagraph();
      const level = Math.min(heading[1].length, 3) as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, children: parseInline(heading[2], counter) });
      i++;
      continue;
    }

    if (HR.test(line)) {
      flushParagraph();
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    if (QUOTE.test(line)) {
      flushParagraph();
      const inner: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        inner.push(lines[i].match(QUOTE)![1]);
        i++;
      }
      blocks.push({ type: 'quote', children: parseBlocks(inner, counter) });
      continue;
    }

    const bullet = line.match(BULLET);
    const ordered = line.match(ORDERED);
    if (bullet || ordered) {
      flushParagraph();
      const isOrdered = !bullet;
      const start = ordered ? parseInt(ordered[1], 10) : 1;
      const items: string[] = [];
      while (i < lines.length) {
        const l = lines[i];
        const b = l.match(BULLET);
        const o = l.match(ORDERED);
        if (isOrdered ? o : b) {
          items.push((isOrdered ? o![2] : b![1]) ?? '');
          i++;
        } else if (l.trim() && /^\s{2,}/.test(l) && items.length) {
          // continuação indentada do item anterior
          items[items.length - 1] += '\n' + l.trim();
          i++;
        } else {
          break;
        }
      }
      blocks.push({
        type: 'list',
        ordered: isOrdered,
        start,
        items: items.map((t) => parseInline(t, counter)),
      });
      continue;
    }

    paragraph.push(line);
    i++;
  }
  flushParagraph();
  return blocks;
}

type Delim = { open: string; close: string; kind: 'strong' | 'em' | 'strike' | 'spoiler' };

const DELIMS: Delim[] = [
  { open: '||', close: '||', kind: 'spoiler' },
  { open: '**', close: '**', kind: 'strong' },
  { open: '__', close: '__', kind: 'strong' },
  { open: '~~', close: '~~', kind: 'strike' },
  { open: '*', close: '*', kind: 'em' },
  { open: '_', close: '_', kind: 'em' },
];

const URL_RE = /^https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"\]]/i;

export function parseInline(src: string, counter: { spoiler: number } = { spoiler: 0 }): MdInline[] {
  const out: MdInline[] = [];
  let text = '';
  const pushText = () => {
    if (text) {
      out.push({ type: 'text', text });
      text = '';
    }
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    // Escape: \* vira * literal
    if (ch === '\\' && i + 1 < src.length && /[\\`*_~|[\]()#>+\-.!]/.test(src[i + 1])) {
      text += src[i + 1];
      i += 2;
      continue;
    }

    if (ch === '\n') {
      pushText();
      out.push({ type: 'br' });
      i++;
      continue;
    }

    if (ch === '`') {
      const end = src.indexOf('`', i + 1);
      if (end > i + 1) {
        pushText();
        out.push({ type: 'code', text: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    if (ch === '[') {
      const closeBracket = findClosing(src, i + 1, ']');
      if (closeBracket > i && src[closeBracket + 1] === '(') {
        const closeParen = src.indexOf(')', closeBracket + 2);
        if (closeParen > closeBracket) {
          const label = src.slice(i + 1, closeBracket);
          const href = safeHref(src.slice(closeBracket + 2, closeParen));
          pushText();
          const children = parseInline(label, counter);
          if (href) out.push({ type: 'link', href, children });
          else out.push(...children);
          i = closeParen + 1;
          continue;
        }
      }
    }

    if ((ch === 'h' || ch === 'H') && (i === 0 || /[\s(]/.test(src[i - 1]))) {
      const m = src.slice(i).match(URL_RE);
      if (m) {
        pushText();
        out.push({ type: 'link', href: m[0], children: [{ type: 'text', text: m[0] }] });
        i += m[0].length;
        continue;
      }
    }

    let matched = false;
    for (const d of DELIMS) {
      if (!src.startsWith(d.open, i)) continue;
      // "_" só marca itálico fora de palavras (snake_case continua texto)
      if (d.open === '_' || d.open === '__') {
        const before = src[i - 1];
        if (before && /[\p{L}\p{N}]/u.test(before)) continue;
      }
      const innerStart = i + d.open.length;
      // Delimitador seguido de espaço não abre ênfase ("2 * 3")
      if (!src[innerStart] || /\s/.test(src[innerStart])) continue;
      const end = findDelimiterEnd(src, innerStart, d);
      if (end < 0) continue;
      pushText();
      const inner = src.slice(innerStart, end);
      if (d.kind === 'spoiler') {
        out.push({ type: 'spoiler', id: counter.spoiler++, children: parseInline(inner, counter) });
      } else {
        out.push({ type: d.kind, children: parseInline(inner, counter) });
      }
      i = end + d.close.length;
      matched = true;
      break;
    }
    if (matched) continue;

    text += ch;
    i++;
  }
  pushText();
  return out;
}

function findClosing(src: string, from: number, close: string): number {
  let depth = 0;
  for (let j = from; j < src.length; j++) {
    if (src[j] === '\\') {
      j++;
      continue;
    }
    if (src[j] === '[') depth++;
    else if (src[j] === close) {
      if (depth === 0) return j;
      depth--;
    } else if (src[j] === '\n' && src[j + 1] === '\n') return -1;
  }
  return -1;
}

function findDelimiterEnd(src: string, from: number, d: Delim): number {
  let j = from;
  while (j < src.length) {
    if (src[j] === '\\') {
      j += 2;
      continue;
    }
    if (src[j] === '`') {
      const end = src.indexOf('`', j + 1);
      if (end > j) {
        j = end + 1;
        continue;
      }
    }
    if (src.startsWith(d.close, j) && j > from && !/\s/.test(src[j - 1])) {
      // "**" não fecha "*" (itálico): pula o par de negrito inteiro
      if (d.close === '*' && src[j + 1] === '*') {
        const strongEnd = src.indexOf('**', j + 2);
        if (strongEnd > 0) {
          j = strongEnd + 2;
          continue;
        }
      }
      if (d.close === '_' && src[j + 1] && /[\p{L}\p{N}]/u.test(src[j + 1])) {
        j++;
        continue;
      }
      return j;
    }
    j++;
  }
  return -1;
}

/** Texto puro (sem marcação). Spoilers viram "[spoiler]" por padrão. */
export function markdownToPlainText(source: string | null | undefined, opts: { revealSpoilers?: boolean } = {}): string {
  const blocks = parseMarkdown(source);
  const inline = (nodes: MdInline[]): string =>
    nodes
      .map((n) => {
        switch (n.type) {
          case 'text':
          case 'code':
            return n.text;
          case 'br':
            return '\n';
          case 'spoiler':
            return opts.revealSpoilers ? inline(n.children) : '[spoiler]';
          default:
            return inline(n.children);
        }
      })
      .join('');
  const block = (b: MdBlock): string => {
    switch (b.type) {
      case 'heading':
      case 'paragraph':
        return inline(b.children);
      case 'quote':
        return b.children.map(block).join('\n');
      case 'list':
        return b.items.map((it, idx) => `${b.ordered ? `${b.start + idx}.` : '•'} ${inline(it)}`).join('\n');
      case 'code':
        return b.text;
      case 'hr':
        return '';
    }
  };
  return blocks.map(block).filter(Boolean).join('\n\n').trim();
}

/** Trecho curto para cards de feed/listas, sem revelar spoiler. */
export function markdownExcerpt(source: string | null | undefined, max = 220): string {
  const plain = markdownToPlainText(source).replace(/\s+/g, ' ').trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function countWords(source: string | null | undefined): number {
  const plain = markdownToPlainText(source, { revealSpoilers: true });
  return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
}

export function hasSpoilerMarkup(source: string | null | undefined): boolean {
  return /\|\|[^|\n][\s\S]*?\|\|/.test(source ?? '');
}

// ----------------------------------------------------------------------------
// Edição: ações da barra de ferramentas (mesma lógica no mobile e no desktop)
// ----------------------------------------------------------------------------

export type MdAction = 'bold' | 'italic' | 'strike' | 'heading' | 'quote' | 'list' | 'ordered' | 'code' | 'link' | 'spoiler' | 'hr';

export interface MdEditResult {
  text: string;
  selection: { start: number; end: number };
}

const WRAP: Partial<Record<MdAction, [string, string, string]>> = {
  bold: ['**', '**', 'negrito'],
  italic: ['*', '*', 'itálico'],
  strike: ['~~', '~~', 'riscado'],
  code: ['`', '`', 'código'],
  spoiler: ['||', '||', 'spoiler'],
};

const LINE_PREFIX: Partial<Record<MdAction, string>> = {
  heading: '## ',
  quote: '> ',
  list: '- ',
  ordered: '1. ',
};

/**
 * Aplica uma ação da barra no texto, respeitando a seleção. Clicar de novo
 * numa seleção já marcada tira a marcação.
 */
export function applyMarkdownAction(text: string, sel: { start: number; end: number }, action: MdAction): MdEditResult {
  const start = Math.max(0, Math.min(sel.start, sel.end));
  const end = Math.min(text.length, Math.max(sel.start, sel.end));
  const selected = text.slice(start, end);

  const wrap = WRAP[action];
  if (wrap) {
    const [open, close, placeholder] = wrap;
    // Já marcado ao redor da seleção: desfaz
    if (text.slice(start - open.length, start) === open && text.slice(end, end + close.length) === close) {
      const next = text.slice(0, start - open.length) + selected + text.slice(end + close.length);
      return { text: next, selection: { start: start - open.length, end: end - open.length } };
    }
    const body = selected || placeholder;
    const next = text.slice(0, start) + open + body + close + text.slice(end);
    return { text: next, selection: { start: start + open.length, end: start + open.length + body.length } };
  }

  if (action === 'link') {
    const label = selected || 'texto';
    const insert = `[${label}](https://)`;
    const next = text.slice(0, start) + insert + text.slice(end);
    const urlStart = start + label.length + 3;
    return { text: next, selection: { start: urlStart, end: urlStart + 8 } };
  }

  if (action === 'hr') {
    const before = text.slice(0, start);
    const pad = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
    const insert = `${pad}---\n\n`;
    const next = before + insert + text.slice(end);
    const cursor = start + insert.length;
    return { text: next, selection: { start: cursor, end: cursor } };
  }

  const prefix = LINE_PREFIX[action]!;
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEndIdx = text.indexOf('\n', end);
  const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
  const lines = text.slice(lineStart, lineEnd).split('\n');
  const allPrefixed = lines.every((l) => (action === 'ordered' ? /^\d+\.\s/.test(l) : l.startsWith(prefix)));
  const changed = lines.map((l, idx) => {
    if (allPrefixed) return action === 'ordered' ? l.replace(/^\d+\.\s/, '') : l.slice(prefix.length);
    const clean = l.replace(/^(#{1,6}\s|>\s?|[-*+]\s|\d+\.\s)/, '');
    return action === 'ordered' ? `${idx + 1}. ${clean}` : prefix + clean;
  });
  const block = changed.join('\n');
  const next = text.slice(0, lineStart) + block + text.slice(lineEnd);
  // Cursor no fim das linhas alteradas: dá para continuar escrevendo
  const cursor = lineStart + block.length;
  return { text: next, selection: { start: cursor, end: cursor } };
}
