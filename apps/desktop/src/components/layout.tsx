import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useMotionPresets } from '@/lib/motion';

/** Área de conteúdo de uma página (margens editoriais, alinhada à esquerda). */
export function Page({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <div className={cn('px-6 pb-24 pt-10 lg:px-12', wide ? 'max-w-[1360px]' : 'max-w-[1180px]', className)}>{children}</div>;
}

/** Cabeçalho de página: sobrescrito pequeno + manchete em Comfortaa. */
export function PageHeader({
  overline,
  title,
  description,
  actions,
  className,
}: {
  overline?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const { headline } = useMotionPresets();
  return (
    <header className={cn('mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4', className)}>
      <motion.div {...headline} className="min-w-0 max-w-2xl">
        {overline && <p className="overline mb-3">{overline}</p>}
        <h1 className="text-display-md font-bold text-fg">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-body-md text-fg-muted">{description}</p>}
      </motion.div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Título de seção com régua laranja curta. */
export function SectionTitle({ children, aside, className, id }: { children: ReactNode; aside?: ReactNode; className?: string; id?: string }) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <h2 id={id} className="flex items-center gap-3 text-heading-sm text-fg">
        <span className="h-[3px] w-5 rounded-full bg-accent" aria-hidden />
        {children}
      </h2>
      {aside}
    </div>
  );
}
