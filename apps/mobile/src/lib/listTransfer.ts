import { useState } from 'react';
import { Alert } from 'react-native';
import { useImportList, useUserTitles, type ImportMode } from '@cinefolify/core/hooks';
import { buildListExport, listExportFileName, parseListExport } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { pickJsonFile, shareJsonFile } from './native';

/**
 * Exportar a lista para um .json (folha de compartilhar do sistema) e
 * importar de volta. Usado nas Listas e nas Configurações.
 */
export function useListTransfer(userId: string | null) {
  const { toast } = useToast();
  const titles = useUserTitles(userId);
  const importer = useImportList();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [exporting, setExporting] = useState(false);

  const exportList = async () => {
    setExporting(true);
    try {
      const entries = titles.data ?? (await titles.refetch()).data ?? [];
      if (!entries.length) {
        toast({ type: 'info', title: 'Sua lista está vazia', description: 'Nada para exportar ainda.' });
        return;
      }
      const ok = await shareJsonFile(listExportFileName(), buildListExport(entries));
      if (!ok) toast({ type: 'error', title: 'Não deu para abrir o compartilhar', description: 'Este aparelho não aceita compartilhar arquivos.' });
    } catch (e) {
      toast({ type: 'error', title: 'Não deu para exportar', description: (e as Error).message });
    } finally {
      setExporting(false);
    }
  };

  const importList = async () => {
    if (!userId) return;
    const raw = await pickJsonFile();
    if (raw == null) return;
    const parsed = parseListExport(raw);
    if (!parsed.ok) {
      toast({ type: 'error', title: 'Esse arquivo não serve', description: parsed.error });
      return;
    }
    const n = parsed.data.items.length;
    const run = (mode: ImportMode) => {
      setProgress({ done: 0, total: n });
      importer.mutate(
        { userId, data: parsed.data, mode, onProgress: (done, total) => setProgress({ done, total }) },
        {
          onSuccess: (s) => {
            setProgress(null);
            toast({
              type: s.failed.length ? 'warning' : 'success',
              title: 'Importação concluída',
              description: `${s.imported} novos, ${s.updated} atualizados, ${s.skipped} mantidos${s.failed.length ? `, ${s.failed.length} com erro` : ''}.`,
              duration: 6000,
            });
          },
          onError: (e) => {
            setProgress(null);
            toast({ type: 'error', title: 'A importação parou', description: e.message });
          },
        }
      );
    };
    Alert.alert(`Importar ${n} ${n === 1 ? 'título' : 'títulos'}?`, 'Se um título já estiver na sua lista, o que vale?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'O que já tenho', onPress: () => run('skip') },
      { text: 'O do arquivo', onPress: () => run('overwrite') },
    ]);
  };

  return {
    exportList,
    importList,
    exporting,
    importing: importer.isPending,
    progress,
    failed: importer.data?.failed ?? [],
  };
}
