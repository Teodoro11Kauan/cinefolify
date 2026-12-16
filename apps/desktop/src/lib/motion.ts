import { useReducedMotion, type Transition, type Variants } from 'motion/react';

/**
 * Presets de movimento do desktop. Springs entre 200 e 400 de rigidez,
 * deslocamentos curtos (8–24 px) e stagger curto. Cada tipo de conteúdo tem
 * a sua entrada, para nada parecer o mesmo fade-up repetido.
 * Com "reduzir movimento" ligado, tudo vira só opacidade (ou nada).
 */

export const springs = {
  snappy: { type: 'spring', stiffness: 400, damping: 32 } as Transition,
  gentle: { type: 'spring', stiffness: 260, damping: 28 } as Transition,
  soft: { type: 'spring', stiffness: 200, damping: 26 } as Transition,
};

export function useMotionPresets() {
  const reduced = !!useReducedMotion();

  const fade = (delay = 0): Transition => (reduced ? { duration: 0 } : { duration: 0.2, delay });

  /** Lista com cascata: itens sobem 12px. */
  const list: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduced ? 0 : 0.06 } },
  };
  const listItem: Variants = reduced
    ? { hidden: { opacity: 1 }, show: { opacity: 1 } }
    : {
        hidden: { opacity: 0, y: 12 },
        show: { opacity: 1, y: 0, transition: springs.gentle },
      };

  /** Cabeçalho de página: entra da esquerda, como uma manchete. */
  const headline = reduced
    ? {}
    : { initial: { opacity: 0, x: -16 }, animate: { opacity: 1, x: 0 }, transition: springs.gentle };

  /** Pôster/hero: assenta de leve (escala 1.03 → 1). */
  const settle = reduced
    ? {}
    : { initial: { opacity: 0, scale: 1.03 }, animate: { opacity: 1, scale: 1 }, transition: springs.soft };

  /** Painel lateral: vem da direita. */
  const aside = reduced
    ? {}
    : { initial: { opacity: 0, x: 20 }, animate: { opacity: 1, x: 0 }, transition: { ...springs.soft, delay: 0.08 } };

  /** Grade de resultados: cresce um pouco. */
  const pop: Variants = reduced
    ? { hidden: { opacity: 1 }, show: { opacity: 1 } }
    : {
        hidden: { opacity: 0, scale: 0.96 },
        show: { opacity: 1, scale: 1, transition: springs.snappy },
      };

  return { reduced, fade, list, listItem, headline, settle, aside, pop };
}
