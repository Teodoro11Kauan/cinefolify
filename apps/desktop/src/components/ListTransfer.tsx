import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useImportList, useUserTitles, type ImportMode, type ImportSummary } from '@cinefolify/core/hooks';
import { buildListExport, listExportFileName, parseListExport, STATUS_LABEL, type ListEntry, type ListExport } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { downloadText } from '@/lib/utils';
import { useMe } from '@/lib/session';
import { Dialog } from './Dialog';
import { Button, ProgressBar } from './ui';

export function ExportListButton({ variant = 'secondary' }: { variant?: 'secondary' | 'ghost' | 'outline' }) {
  const { userId } = useMe();
  const { data, isLoading } = useUserTitles(userId);
  const { toast } = useToast();
  const onExport = () => {
    const entries = (data ?? []) as unknown as ListEntry[];
    if (!entries.length) {
      toast({ type: 'info', title: 'Sua lista está vazia', description: 'Adicione títulos antes de exportar.' });
      return;
    }
    const payload = buildListExport(entries);
    downloadText(JSON.stringify(payload, null, 2), listExportFileName());
    toast({ type: 'success', title: 'Lista exportada', description: `${payload.items.length} títulos no arquivo.` });
  };
  return (
    <Button variant={variant} icon={<Download className="h-4 w-4" />} onClick={onExport} disabled={isLoading}>
      Exportar JSON
    </Button>
  );
}

type Stage =
  | { kind: 'idle' }
  | { kind: 'preview'; data: ListExport; fileName: string }
  | { kind: 'running'; done: number; total: number }
  | { kind: 'done'; summary: ImportSummary };

/** Importa o JSON exportado pelo Cinefolify (aqui ou no celular). */
export function ImportListButton({ variant = 'secondary' }: { variant?: 'secondary' | 'ghost' | 'outline' }) {
  const { userId } = useMe();
  const input = useRef<HTMLInputElement>(null);
  const importList = useImportList();
  const { toast } = useToast();
  const [stage, setStage] = useState<Stage>({ kind: 'idle' });
  const [mode, setMode] = useState<ImportMode>('skip');

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast({ type: 'error', title: 'Arquivo grande demais', description: 'O limite é 10 MB.' });
      return;
    }
    const text = await file.text();
    const parsed = parseListExport(text);
    if (!parsed.ok) {
      toast({ type: 'error', title: 'Não deu para ler o arquivo', description: parsed.error });
      return;
    }
    if (!parsed.data.items.length) {
      toast({ type: 'info', title: 'O arquivo não tem títulos' });
      return;
    }
    setStage({ kind: 'preview', data: parsed.data, fileName: file.name });
  };

  const run = () => {
    if (stage.kind !== 'preview' || !userId) return;
    const total = stage.data.items.length;
    setStage({ kind: 'running', done: 0, total });
    importList.mutate(
      { userId, data: stage.data, mode, onProgress: (done, t) => setStage({ kind: 'running', done, total: t }) },
      {
        onSuccess: (summary) => setStage({ kind: 'done', summary }),
        onError: (e) => {
          setStage({ kind: 'idle' });
          toast({ type: 'error', title: 'A importação parou', description: e.message });
        },
      }
    );
  };

  const close = () => {
    if (stage.kind === 'running') return;
    setStage({ kind: 'idle' });
    if (input.current) input.current.value = '';
  };

  const counts =
    stage.kind === 'preview'
      ? stage.data.items.reduce<Record<string, number>>((acc, it) => ({ ...acc, [it.status]: (acc[it.status] ?? 0) + 1 }), {})
      : {};

  return (
    <>
      <input ref={input} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <Button variant={variant} icon={<Upload className="h-4 w-4" />} onClick={() => input.current?.click()}>
        Importar JSON
      </Button>

      <Dialog
        open={stage.kind !== 'idle'}
        onClose={close}
        dismissable={stage.kind !== 'running'}
        title={stage.kind === 'done' ? 'Importação concluída' : 'Importar lista'}
        description={stage.kind === 'preview' ? stage.fileName : undefined}
        footer={
          stage.kind === 'preview' ? (
            <>
              <Button variant="ghost" onClick={close}>
                Cancelar
              </Button>
              <Button onClick={run}>Importar {stage.data.items.length} títulos</Button>
            </>
          ) : stage.kind === 'done' ? (
            <Button onClick={close}>Fechar</Button>
          ) : null
        }
      >
        {stage.kind === 'preview' && (
          <div className="space-y-5">
            <p className="text-body-sm text-fg-muted">
              {Object.entries(counts)
                .map(([status, n]) => `${n} ${STATUS_LABEL[status as keyof typeof STATUS_LABEL].toLowerCase()}`)
                .join(' · ')}
            </p>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-body-sm font-medium text-fg">Se o título já estiver na sua lista</legend>
              {(
                [
                  ['skip', 'Manter o que já tenho', 'Só entra o que é novo.'],
                  ['overwrite', 'Usar o que veio no arquivo', 'Status, nota, notas e progresso são substituídos.'],
                ] as const
              ).map(([value, label, hint]) => (
                <label key={value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 has-[:checked]:border-accent has-[:checked]:bg-accent-light">
                  <input type="radio" name="import-mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-1 accent-[rgb(var(--accent-rgb))]" />
                  <span>
                    <span className="block text-body-sm font-medium text-fg">{label}</span>
                    <span className="block text-caption text-fg-muted">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </div>
        )}
        {stage.kind === 'running' && (
          <div className="space-y-3" aria-live="polite">
            <p className="text-body-sm text-fg">
              Importando… <span className="tabular-nums">{stage.done}</span> de <span className="tabular-nums">{stage.total}</span>
            </p>
            <ProgressBar value={stage.total ? stage.done / stage.total : 0} label="Progresso da importação" />
            <p className="text-caption text-fg-muted">Pode levar um minuto: cada título novo é buscado no TMDB.</p>
          </div>
        )}
        {stage.kind === 'done' && (
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-3">
              {(
                [
                  ['Novos', stage.summary.imported],
                  ['Atualizados', stage.summary.updated],
                  ['Mantidos', stage.summary.skipped],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="rounded-xl bg-subtle p-3">
                  <dt className="text-caption text-fg-muted">{label}</dt>
                  <dd className="font-display text-heading-lg font-bold tabular-nums text-fg">{n}</dd>
                </div>
              ))}
            </dl>
            {stage.summary.failed.length > 0 && (
              <div>
                <p className="text-body-sm font-medium text-error">
                  {stage.summary.failed.length} {stage.summary.failed.length === 1 ? 'título falhou' : 'títulos falharam'}
                </p>
                <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-caption text-fg-muted">
                  {stage.summary.failed.map((f, i) => (
                    <li key={i}>
                      <span className="text-fg">{f.title}</span>: {f.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
