import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Page } from '@/components/layout';
import { springs, useMotionPresets } from '@/lib/motion';

export default function NotFoundPage({ message = 'Essa página não existe ou mudou de lugar.' }: { message?: string }) {
  const { reduced } = useMotionPresets();
  return (
    <Page>
      <div className="max-w-xl pt-[6vh]">
        <motion.p
          className="font-display text-[clamp(5rem,14vw,9rem)] font-bold leading-none text-accent-text"
          initial={reduced ? false : { opacity: 0, y: 16, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={springs.gentle}
          aria-hidden
        >
          404
        </motion.p>
        <h1 className="mt-6 text-display-sm font-bold text-fg">Corta! Cena errada.</h1>
        <p className="mt-3 text-body-md text-fg-muted">{message}</p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link to="/" className="btn-primary h-10 px-4 text-body-sm">
            Ir para o feed
          </Link>
          <Link to="/search" className="btn-ghost h-10 px-4 text-body-sm">
            Buscar um título
          </Link>
        </div>
      </div>
    </Page>
  );
}
