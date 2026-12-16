import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { useUploadAvatar } from '@cinefolify/core/hooks';
import { useToast } from '@cinefolify/ui';
import { cn } from '@/lib/utils';
import { UserAvatar } from './media';

const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

/** Foto de perfil: escolhe o arquivo e já sobe para o bucket `avatars`. */
export function AvatarPicker({ userId, src, name, size = 96 }: { userId: string; src: string | null | undefined; name: string; size?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadAvatar();
  const { toast } = useToast();
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) {
      toast({ type: 'error', title: 'Formato não aceito', description: 'Use PNG, JPG ou WebP.' });
      return;
    }
    if (file.size > MAX_BYTES) {
      toast({ type: 'error', title: 'Foto grande demais', description: 'O limite é 5 MB.' });
      return;
    }
    setPreview(URL.createObjectURL(file));
    upload.mutate(
      { userId, file, contentType: file.type },
      {
        onSuccess: () => toast({ type: 'success', title: 'Foto atualizada' }),
        onError: (e) => {
          setPreview(null);
          toast({ type: 'error', title: 'Não deu para enviar a foto', description: e.message });
        },
      }
    );
    if (input.current) input.current.value = '';
  };

  return (
    <div className="inline-flex items-center gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={upload.isPending}
        aria-label="Trocar foto de perfil"
        className="group relative rounded-full"
        style={{ width: size, height: size }}
      >
        <UserAvatar src={preview ?? src} name={name} size={size} />
        <span
          className={cn(
            'absolute inset-0 flex items-center justify-center rounded-full bg-brand-carbon/50 text-brand-ivory transition-opacity',
            upload.isPending ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          )}
        >
          {upload.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
        </span>
      </button>
      <div className="text-caption text-fg-muted">
        <button type="button" onClick={() => input.current?.click()} className="font-medium text-fg underline underline-offset-4">
          {src || preview ? 'Trocar foto' : 'Escolher foto'}
        </button>
        <p className="mt-0.5">PNG, JPG ou WebP até 5 MB.</p>
      </div>
      <input ref={input} type="file" accept={TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}
