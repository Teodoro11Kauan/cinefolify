import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { springs, useMotionPresets } from '@/lib/motion';
import mascot from '@/assets/brand/mascot.svg?raw';
import { Logotype } from './media';

/**
 * Moldura das telas de conta: painel editorial à esquerda (mascote vazando
 * do bloco laranja) e o formulário à direita, alinhado ao topo.
 */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const { reduced, headline } = useMotionPresets();
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-subtle lg:block" aria-hidden>
        <div className="absolute left-10 top-10 w-40 text-fg">
          <Logotype />
        </div>
        <motion.div
          className="absolute -bottom-40 -left-24 h-[560px] w-[560px] rounded-full bg-accent"
          initial={reduced ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springs.soft}
        />
        <div className="absolute -right-10 bottom-24 h-40 w-40 rounded-full border-[14px] border-secondary/70" />
        <motion.div
          className="absolute bottom-6 left-10 w-[78%] max-w-[460px] [&>svg]:h-auto [&>svg]:w-full"
          initial={reduced ? false : { y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ ...springs.gentle, delay: 0.1 }}
          dangerouslySetInnerHTML={{ __html: mascot }}
        />
        <p className="absolute left-10 top-36 max-w-[18ch] font-display text-display-md font-bold leading-tight text-fg">
          Tudo que você viu, num lugar só.
        </p>
      </aside>

      <main className="flex flex-col px-6 py-10 sm:px-12 lg:px-20 lg:py-16">
        <Link to="/login" className="mb-12 block w-32 text-fg lg:hidden" aria-label="Cinefolify">
          <Logotype />
        </Link>
        <div className="w-full max-w-[420px] lg:mt-[8vh]">
          <motion.div {...headline}>
            <h1 className="text-display-md font-bold text-fg">{title}</h1>
            {subtitle && <p className="mt-3 text-body-md text-fg-muted">{subtitle}</p>}
          </motion.div>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-body-sm text-fg-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

/** Ícone do Google (marca oficial em cores; não é texto, então dispensa contraste). */
export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.05l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.19-2.03H12z" />
      <path fill="#34A853" d="M5.84 14.1l-.74.57-2.63 2.05C4.14 20.04 7.8 22.4 12 22.4c2.81 0 5.17-.93 6.89-2.52l-3.3-2.56c-.92.62-2.09.98-3.59.98-2.75 0-5.09-1.86-5.92-4.36z" />
      <path fill="#4A90E2" d="M2.47 7.28A10.36 10.36 0 0 0 1.6 12c0 1.69.4 3.29 1.11 4.72l3.38-2.62A6.2 6.2 0 0 1 5.76 12c0-.73.13-1.43.33-2.1z" />
      <path fill="#FBBC05" d="M12 5.54c1.53 0 2.9.53 3.98 1.56l2.98-2.98C17.16 2.44 14.8 1.6 12 1.6 7.8 1.6 4.14 3.96 2.47 7.28l3.62 2.62C6.91 7.4 9.25 5.54 12 5.54z" />
    </svg>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="my-6 flex items-center gap-3 text-caption text-fg-muted">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Barrinha de força da senha (0–4). */
export function PasswordStrength({ score }: { score: 0 | 1 | 2 | 3 | 4 }) {
  const labels = ['Muito curta', 'Fraca', 'Razoável', 'Boa', 'Forte'];
  const colors = ['bg-border-strong', 'bg-error', 'bg-warning', 'bg-secondary', 'bg-success'];
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${score >= i ? colors[score] : 'bg-subtle'}`} />
        ))}
      </div>
      <p className="text-caption text-fg-muted">Força da senha: {labels[score]}</p>
    </div>
  );
}
