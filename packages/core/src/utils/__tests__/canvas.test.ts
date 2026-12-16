import { describe, expect, it } from 'vitest';
import { canvasShapeCount, extractCanvasText, richTextToPlain } from '../canvas';

const rich = (...paragraphs: string[]) => ({
  type: 'doc',
  content: paragraphs.map((p) => ({ type: 'paragraph', content: p ? [{ type: 'text', text: p }] : [] })),
});

describe('extractCanvasText', () => {
  it('lê o snapshot do getSnapshot (document.store) com texto rico, em ordem de leitura', () => {
    const snapshot = {
      document: {
        store: {
          'shape:b': { typeName: 'shape', type: 'note', x: 400, y: 10, props: { richText: rich('Pista 2') } },
          'shape:a': { typeName: 'shape', type: 'geo', x: 0, y: 0, props: { richText: rich('Pista 1', 'continua') } },
          'shape:c': { typeName: 'shape', type: 'text', x: 0, y: 300, props: { richText: rich('Conclusão') } },
          'shape:d': { typeName: 'shape', type: 'draw', x: 50, y: 50, props: { segments: [] } },
          'page:1': { typeName: 'page', name: 'Página 1' },
        },
        schema: {},
      },
      session: {},
    };
    const blocks = extractCanvasText(snapshot);
    expect(blocks.map((b) => b.text)).toEqual(['Pista 1\ncontinua', 'Pista 2', 'Conclusão']);
    expect(blocks[1].kind).toBe('note');
    expect(canvasShapeCount(snapshot)).toBe(4);
  });

  it('aceita o formato antigo (props.text), store.getStoreSnapshot e nome de frame', () => {
    const snap = {
      store: {
        f: { typeName: 'shape', type: 'frame', x: 0, y: 0, props: { name: 'Linha do tempo' } },
        t: { typeName: 'shape', type: 'arrow', x: 10, y: 200, props: { text: 'causa' } },
      },
    };
    expect(extractCanvasText(snap)).toEqual([
      { kind: 'frame', text: 'Linha do tempo', x: 0, y: 0 },
      { kind: 'arrow', text: 'causa', x: 10, y: 200 },
    ]);
    const tldr = { records: Object.values(snap.store) };
    expect(extractCanvasText(tldr)).toHaveLength(2);
  });

  it('não quebra com lixo', () => {
    expect(extractCanvasText(null)).toEqual([]);
    expect(extractCanvasText('x')).toEqual([]);
    expect(extractCanvasText({ document: { store: 5 } })).toEqual([]);
    expect(canvasShapeCount(undefined)).toBe(0);
    expect(richTextToPlain({ type: 'paragraph', content: [{ type: 'text', text: 'a' }, { type: 'hardBreak' }, { type: 'text', text: 'b' }] })).toBe('a\nb');
  });
});
