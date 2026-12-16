import { useEffect, useRef } from 'react';
import { tmdb } from '@cinefolify/api/tmdb-client';
import { formatRelativeTime } from '@cinefolify/core/utils';

export { cn } from '@cinefolify/core/utils';

/** "8,5" — nota com vírgula e no máximo uma casa. */
export function formatScore(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
}

export function yearOf(date: string | null | undefined): string {
  return date ? date.slice(0, 4) : '';
}

export function relative(date: string | null | undefined): string {
  return date ? formatRelativeTime(date) : '';
}

export function runtimeLabel(minutes: number | null | undefined): string {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const poster = (path: string | null | undefined, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' = 'w342') =>
  tmdb.getImageUrl(path ?? null, size);

export const backdrop = (path: string | null | undefined, size: 'w780' | 'w1280' | 'original' = 'w1280') =>
  tmdb.getBackdropUrl(path ?? null, size);

export const profileImage = (path: string | null | undefined) => tmdb.getProfileUrl(path ?? null, 'w185');

/** Baixa um arquivo gerado no navegador (export de listas/teorias). */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadText(text: string, fileName: string, type = 'application/json') {
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), fileName);
}

/** Nome de arquivo seguro a partir de um título. */
export function fileSlug(text: string) {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'cinefolify'
  );
}

/** true quando o foco está num campo de texto (atalhos de teclado não disparam). */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['checkbox', 'radio', 'range', 'button', 'submit'].includes(type);
  }
  return !!el.closest?.('.tl-container');
}

/** Chama `onVisible` quando o elemento entra na tela (scroll infinito). */
export function useInView<T extends Element>(onVisible: () => void, enabled = true, rootMargin = '600px') {
  const ref = useRef<T | null>(null);
  const cb = useRef(onVisible);
  cb.current = onVisible;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) cb.current();
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, rootMargin]);
  return ref;
}

/** Copia texto; usa o compartilhamento nativo do sistema quando existe. */
export async function shareOrCopy(data: { title: string; message: string; url: string }): Promise<'shared' | 'copied' | 'failed'> {
  try {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share && !('__TAURI_INTERNALS__' in window)) {
      await nav.share({ title: data.title, text: data.message });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'failed';
  }
  try {
    await navigator.clipboard.writeText(data.message);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export const VISIBILITY_LABEL = {
  public: 'Pública',
  followers: 'Seguidores',
  private: 'Só eu',
} as const;

export type Visibility = keyof typeof VISIBILITY_LABEL;
