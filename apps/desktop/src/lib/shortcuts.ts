import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { isTypingTarget } from './utils';

export const FOCUS_SEARCH_EVENT = 'cinefolify:focus-search';

/** Sequências "g + tecla" (estilo GitHub/Gmail). */
export const GO_TO: Record<string, { path: string; label: string }> = {
  f: { path: '/', label: 'Feed' },
  b: { path: '/search', label: 'Buscar' },
  l: { path: '/lists', label: 'Listas' },
  p: { path: '/profile', label: 'Perfil' },
  a: { path: '/settings', label: 'Ajustes' },
};

/**
 * Atalhos globais. Não disparam com o foco num campo de texto, dentro do
 * quadro (tldraw) ou com um diálogo aberto.
 *   /      foca a busca
 *   g f/b/l/p/a  navega
 *   ?      abre a ajuda
 */
export function useGlobalShortcuts(onHelp: () => void) {
  const navigate = useNavigate();
  const helpRef = useRef(onHelp);
  helpRef.current = onHelp;

  useEffect(() => {
    let gAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;

      if (e.key === '/') {
        e.preventDefault();
        navigate('/search');
        // Se a busca já estiver aberta, só devolve o foco ao campo
        window.dispatchEvent(new CustomEvent(FOCUS_SEARCH_EVENT));
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        helpRef.current();
        return;
      }
      if (e.key === 'g') {
        gAt = Date.now();
        return;
      }
      if (gAt && Date.now() - gAt < 1200) {
        const target = GO_TO[e.key.toLowerCase()];
        gAt = 0;
        if (target) {
          e.preventDefault();
          navigate(target.path);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}
