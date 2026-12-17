import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useDeleteUserTitle, useRatingCriteria, useUpsertUserTitle, type UserTitleRow } from '@cinefolify/core/hooks';
import { parseCriteriaScores, sortCriteria, STATUS_LABEL, weightedScore, type CriterionScore, type ListStatus, type SeasonEpisodes } from '@cinefolify/core/utils';
import { useToast } from '@cinefolify/ui';
import { Dialog, ConfirmDialog } from '../Dialog';
import { CriteriaPicker, RatingInput } from '../Rating';
import { Button, Field, Segmented, Textarea } from '../ui';

const NOTES_MAX = 4000;

/**
 * Adicionar/editar o título na lista: status, nota (geral ou por critérios,
 * a média ponderada vira a nota) e notas privadas.
 * Monte com `key` novo a cada abertura para o formulário partir da entrada atual.
 */
export function ListDialog({
  open,
  onClose,
  userId,
  titleId,
  titleName,
  entry,
  airedEpisodes,
  defaultStatus = 'interested',
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  titleId: number;
  titleName: string;
  entry: UserTitleRow | null;
  /** Série: o que já saiu, para marcar tudo ao escolher Assistido */
  airedEpisodes?: SeasonEpisodes[];
  defaultStatus?: ListStatus;
}) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const upsert = useUpsertUserTitle();
  const remove = useDeleteUserTitle();
  const criteriaQ = useRatingCriteria(userId);
  const criteria = sortCriteria(criteriaQ.data ?? []);

  const initialScores = parseCriteriaScores(entry?.rating_criteria);
  const [status, setStatus] = useState<ListStatus>(entry?.status ?? defaultStatus);
  const [mode, setMode] = useState<'overall' | 'criteria'>(initialScores.length ? 'criteria' : 'overall');
  const [rating, setRating] = useState<number | null>(entry?.rating_overall ?? null);
  const [scores, setScores] = useState<CriterionScore[]>(initialScores);
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [confirmRemove, setConfirmRemove] = useState(false);

  const showRating = status !== 'interested';
  const finalRating = mode === 'criteria' ? weightedScore(scores) : rating;

  const save = () => {
    upsert.mutate(
      {
        userId,
        titleId,
        status,
        ...(showRating
          ? {
              rating_overall: finalRating,
              rating_criteria: mode === 'criteria' && scores.length ? (scores as unknown as UserTitleRow['rating_criteria']) : null,
            }
          : {}),
        notes: notes.trim() || null,
        airedEpisodes,
      },
      {
        onSuccess: () => {
          toast({ type: 'success', title: entry ? 'Lista atualizada' : `${titleName} entrou na lista`, description: STATUS_LABEL[status] });
          onClose();
        },
        onError: (e) => toast({ type: 'error', title: 'Não deu para salvar', description: e.message }),
      }
    );
  };

  const doRemove = () => {
    if (!entry) return;
    remove.mutate(entry.id, {
      onSuccess: () => {
        // O hook só invalida a lista geral; a entrada deste título fica no cache
        qc.setQueryData(['user-title', userId, titleId], null);
        toast({ type: 'success', title: 'Saiu da lista' });
        setConfirmRemove(false);
        onClose();
      },
      onError: (e) => toast({ type: 'error', title: 'Não deu para remover', description: e.message }),
    });
  };

  return (
    <>
      <Dialog
        open={open && !confirmRemove}
        onClose={onClose}
        title={entry ? 'Na sua lista' : 'Adicionar à lista'}
        description={titleName}
        size="lg"
        footer={
          <>
            {entry?.id && (
              <Button variant="quiet" className="mr-auto text-error hover:text-error" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmRemove(true)}>
                Remover
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={save} loading={upsert.isPending}>
              Salvar
            </Button>
          </>
        }
      >
        <div className="space-y-7">
          <Field label="Status">
            <Segmented
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'interested', label: 'Quero ver' },
                { value: 'watching', label: 'Assistindo' },
                { value: 'watched', label: 'Assistido' },
              ]}
            />
            {status === 'watched' && entry?.status !== 'watched' && !!airedEpisodes?.length && (
              <p className="text-caption text-fg-muted">Todos os episódios que já saíram ficam marcados como vistos.</p>
            )}
          </Field>

          {showRating && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-body-sm font-medium text-fg">Nota</span>
                <Segmented
                  size="sm"
                  label="Como dar a nota"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: 'overall', label: 'Nota geral' },
                    { value: 'criteria', label: 'Por critérios' },
                  ]}
                />
              </div>
              {mode === 'overall' ? (
                <div className="space-y-2">
                  <RatingInput value={rating} onChange={setRating} label="Nota geral (0 a 10)" />
                  {rating != null && (
                    <button type="button" onClick={() => setRating(null)} className="text-caption text-fg-muted underline-offset-4 hover:text-fg hover:underline">
                      Tirar a nota
                    </button>
                  )}
                </div>
              ) : (
                <CriteriaPicker criteria={criteria} value={scores} onChange={setScores} />
              )}
            </div>
          )}

          <Field label="Notas privadas" htmlFor="list-notes" hint={`Só você vê. ${notes.length}/${NOTES_MAX}`}>
            <Textarea
              id="list-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, NOTES_MAX))}
              placeholder="Onde parou, quem indicou, o que achou…"
              rows={3}
            />
          </Field>
        </div>
      </Dialog>

      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={doRemove}
        loading={remove.isPending}
        destructive
        title="Tirar da lista?"
        description="Status, nota, notas e episódios marcados deste título somem. Reviews e teorias continuam."
        confirmLabel="Remover"
      />
    </>
  );
}
