import { useState } from 'react';
import { Film, Tv } from 'lucide-react';
import { getInitials } from '@cinefolify/core/utils';
import { cn, poster as posterUrl } from '@/lib/utils';
import logotype from '@/assets/brand/logotype.svg?raw';
import submark from '@/assets/brand/submark.svg?raw';

/** Pôster do TMDB com carregamento preguiçoso, fade e fallback. */
export function Poster({
  path,
  title,
  type,
  size = 'w342',
  className,
  rounded = 'rounded-xl',
  priority,
}: {
  path: string | null | undefined;
  title: string;
  type?: 'movie' | 'tv';
  size?: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780';
  className?: string;
  rounded?: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = posterUrl(path, size);
  const Icon = type === 'tv' ? Tv : Film;
  return (
    <div className={cn('relative aspect-[2/3] overflow-hidden bg-subtle', rounded, className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={`Pôster de ${title}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-2 text-center text-fg-subtle">
          <Icon className="h-6 w-6" aria-hidden />
          <span className="line-clamp-3 text-caption text-fg-muted">{title}</span>
        </div>
      )}
    </div>
  );
}

export function UserAvatar({
  src,
  name,
  size = 40,
  className,
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-light', className)}
      style={{ width: size, height: size }}
    >
      {src && !failed ? (
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} referrerPolicy="no-referrer" />
      ) : (
        <span className="font-display font-bold text-accent-text" style={{ fontSize: Math.max(11, size * 0.38) }} aria-hidden>
          {getInitials(name || '?') || '?'}
        </span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}

/** Logotipo em linha (fill=currentColor): segue o tema. */
export function Logotype({ className }: { className?: string }) {
  return <span className={cn('block [&>svg]:h-auto [&>svg]:w-full', className)} dangerouslySetInnerHTML={{ __html: logotype }} />;
}

export function Submark({ className }: { className?: string }) {
  return <span className={cn('block [&>svg]:h-full [&>svg]:w-auto', className)} dangerouslySetInnerHTML={{ __html: submark }} />;
}
