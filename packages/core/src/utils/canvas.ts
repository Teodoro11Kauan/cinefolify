/**
 * Lê o texto de um quadro do tldraw salvo em `theories.canvas_json`, para
 * mostrar a teoria onde o quadro não abre (app no celular, prévia no feed).
 * Aceita o snapshot de `getSnapshot(store)` ({ document: { store } }), o de
 * `store.getStoreSnapshot()` ({ store }) e o arquivo .tldr ({ records: [] }).
 * Texto rico (tldraw 3.x: `props.richText`, JSON do TipTap) vira texto puro.
 */

export type CanvasTextKind = 'frame' | 'note' | 'text' | 'geo' | 'arrow' | 'other';

export interface CanvasTextBlock {
  kind: CanvasTextKind;
  text: string;
  x: number;
  y: number;
}

type AnyRecord = Record<string, unknown>;

function isRecord(v: unknown): v is AnyRecord {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function collectRecords(json: unknown): AnyRecord[] {
  if (!isRecord(json)) return [];
  const doc = isRecord(json.document) ? json.document : null;
  const store = (doc && doc.store) ?? json.store ?? json.records;
  if (Array.isArray(store)) return store.filter(isRecord);
  if (isRecord(store)) return Object.values(store).filter(isRecord);
  return [];
}

const BLOCK_NODES = new Set(['doc', 'bulletList', 'orderedList', 'listItem', 'blockquote']);

/** Texto puro de um documento TipTap/ProseMirror. */
export function richTextToPlain(node: unknown): string {
  if (!isRecord(node)) return '';
  if (node.type === 'hardBreak') return '\n';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  const parts = node.content.map(richTextToPlain);
  return parts.join(BLOCK_NODES.has(String(node.type)) ? '\n' : '');
}

function kindOf(type: unknown): CanvasTextKind {
  return type === 'frame' || type === 'note' || type === 'text' || type === 'geo' || type === 'arrow' ? type : 'other';
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Textos do quadro em ordem de leitura (de cima para baixo, da esquerda para a direita). */
export function extractCanvasText(json: unknown): CanvasTextBlock[] {
  const out: CanvasTextBlock[] = [];
  for (const r of collectRecords(json)) {
    if (r.typeName !== 'shape') continue;
    const props = isRecord(r.props) ? r.props : {};
    let text = typeof props.text === 'string' ? props.text : '';
    if (!text.trim() && props.richText) text = richTextToPlain(props.richText);
    if (!text.trim() && r.type === 'frame' && typeof props.name === 'string') text = props.name;
    text = text.replace(/\n{3,}/g, '\n\n').trim();
    if (!text) continue;
    out.push({ kind: kindOf(r.type), text, x: num(r.x), y: num(r.y) });
  }
  // Faixas de 40px: formas quase na mesma altura ficam lado a lado
  return out.sort((a, b) => Math.round(a.y / 40) - Math.round(b.y / 40) || a.x - b.x);
}

/** Quantas formas o quadro tem (para "12 elementos no quadro"). */
export function canvasShapeCount(json: unknown): number {
  return collectRecords(json).filter((r) => r.typeName === 'shape').length;
}
