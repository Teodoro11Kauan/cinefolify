import { describe, expect, it } from 'vitest';
import {
  applyMarkdownAction,
  countWords,
  hasSpoilerMarkup,
  markdownExcerpt,
  markdownToPlainText,
  parseInline,
  parseMarkdown,
  safeHref,
} from '../markdown';

describe('parseMarkdown', () => {
  it('reconhece títulos, parágrafos, citação, listas, hr e código', () => {
    const md = [
      '# Título',
      '',
      'Primeira linha',
      'segunda linha',
      '',
      '> citação',
      '',
      '- um',
      '- dois',
      '',
      '3. três',
      '4. quatro',
      '',
      '---',
      '',
      '```ts',
      'const a = 1;',
      '```',
    ].join('\n');
    const blocks = parseMarkdown(md);
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'paragraph', 'quote', 'list', 'list', 'hr', 'code']);
    const p = blocks[1] as Extract<(typeof blocks)[number], { type: 'paragraph' }>;
    // quebra de linha simples vira <br>
    expect(p.children.some((c) => c.type === 'br')).toBe(true);
    const ordered = blocks[4] as Extract<(typeof blocks)[number], { type: 'list' }>;
    expect(ordered.ordered).toBe(true);
    expect(ordered.start).toBe(3);
    const code = blocks[6] as Extract<(typeof blocks)[number], { type: 'code' }>;
    expect(code.lang).toBe('ts');
    expect(code.text).toBe('const a = 1;');
  });

  it('limita títulos ao nível 3', () => {
    const [h] = parseMarkdown('##### pequeno');
    expect(h).toMatchObject({ type: 'heading', level: 3 });
  });

  it('aceita texto vazio ou nulo', () => {
    expect(parseMarkdown('')).toEqual([]);
    expect(parseMarkdown(null)).toEqual([]);
  });
});

describe('parseInline', () => {
  it('negrito, itálico, riscado e código', () => {
    const nodes = parseInline('**forte** e *leve* e ~~fora~~ e `x = 1`');
    expect(nodes.map((n) => n.type)).toEqual(['strong', 'text', 'em', 'text', 'strike', 'text', 'code']);
  });

  it('não trata snake_case como itálico', () => {
    const nodes = parseInline('variavel_com_underscore');
    expect(nodes).toEqual([{ type: 'text', text: 'variavel_com_underscore' }]);
  });

  it('não abre ênfase com espaço depois do asterisco', () => {
    const nodes = parseInline('2 * 3 * 4');
    expect(nodes).toEqual([{ type: 'text', text: '2 * 3 * 4' }]);
  });

  it('spoiler com ids sequenciais', () => {
    const nodes = parseInline('||Snape|| e ||Dumbledore||');
    const spoilers = nodes.filter((n) => n.type === 'spoiler');
    expect(spoilers).toHaveLength(2);
    expect(spoilers.map((s) => (s as { id: number }).id)).toEqual([0, 1]);
  });

  it('links só com http(s)/mailto', () => {
    const ok = parseInline('[site](https://example.com)');
    expect(ok[0]).toMatchObject({ type: 'link', href: 'https://example.com' });
    const bad = parseInline('[clique](javascript:alert(1))');
    expect(bad.every((n) => n.type !== 'link')).toBe(true);
  });

  it('link solto vira link sem pegar a pontuação final', () => {
    const nodes = parseInline('veja https://themoviedb.org/tv/1399.');
    const link = nodes.find((n) => n.type === 'link');
    expect(link).toMatchObject({ href: 'https://themoviedb.org/tv/1399' });
  });

  it('escape com barra', () => {
    expect(parseInline('\\*literal\\*')).toEqual([{ type: 'text', text: '*literal*' }]);
  });
});

describe('texto puro e trechos', () => {
  it('esconde spoiler por padrão', () => {
    expect(markdownToPlainText('O vilão é ||o mordomo||')).toBe('O vilão é [spoiler]');
    expect(markdownToPlainText('O vilão é ||o mordomo||', { revealSpoilers: true })).toBe('O vilão é o mordomo');
  });

  it('corta trecho em palavra inteira', () => {
    const text = 'palavra '.repeat(100);
    const excerpt = markdownExcerpt(text, 50);
    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(51);
    expect(excerpt).not.toMatch(/palavr…$/);
  });

  it('conta palavras e detecta spoiler', () => {
    expect(countWords('**um** dois _três_')).toBe(3);
    expect(hasSpoilerMarkup('nada aqui')).toBe(false);
    expect(hasSpoilerMarkup('olha ||isso||')).toBe(true);
  });

  it('safeHref', () => {
    expect(safeHref(' https://a.com ')).toBe('https://a.com');
    expect(safeHref('mailto:a@b.com')).toBe('mailto:a@b.com');
    expect(safeHref('data:text/html,oi')).toBeNull();
  });
});

describe('applyMarkdownAction', () => {
  it('envolve a seleção e desfaz no segundo clique', () => {
    const first = applyMarkdownAction('um dois', { start: 3, end: 7 }, 'bold');
    expect(first.text).toBe('um **dois**');
    expect(first.selection).toEqual({ start: 5, end: 9 });
    const second = applyMarkdownAction(first.text, first.selection, 'bold');
    expect(second.text).toBe('um dois');
  });

  it('sem seleção insere texto de exemplo selecionado', () => {
    const r = applyMarkdownAction('', { start: 0, end: 0 }, 'spoiler');
    expect(r.text).toBe('||spoiler||');
    expect(r.text.slice(r.selection.start, r.selection.end)).toBe('spoiler');
  });

  it('prefixo de linha alterna lista', () => {
    const on = applyMarkdownAction('a\nb', { start: 0, end: 3 }, 'list');
    expect(on.text).toBe('- a\n- b');
    const off = applyMarkdownAction(on.text, { start: 0, end: on.text.length }, 'list');
    expect(off.text).toBe('a\nb');
  });

  it('lista numerada renumera', () => {
    const r = applyMarkdownAction('x\ny\nz', { start: 0, end: 5 }, 'ordered');
    expect(r.text).toBe('1. x\n2. y\n3. z');
  });

  it('link seleciona a URL para trocar', () => {
    const r = applyMarkdownAction('veja', { start: 0, end: 4 }, 'link');
    expect(r.text).toBe('[veja](https://)');
    expect(r.text.slice(r.selection.start, r.selection.end)).toBe('https://');
  });
});
