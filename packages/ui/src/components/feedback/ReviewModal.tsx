import { forwardRef, useState, useEffect, useImperativeHandle } from 'react';
import { View, StyleSheet, Text, ScrollView, Keyboard, Alert, TouchableOpacity } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { X, Star, Eye, EyeOff, HelpCircle, Loader2 } from 'lucide-react-native';
import { Box } from '../primitives/Box';
import { Text as UIText } from '../primitives/Text';
import { Button } from '../primitives/Button';
import { Modal } from './Modal';
import { Select } from '../forms/Select';
import { MarkdownEditor } from '../forms/MarkdownEditor';
import { RatingStars } from '../data-display/RatingStars';
import { Input } from '../forms/Input';
import { Badge } from '../data-display/Badge';

export interface RatingCriterion {
  name: string;
  value: number;
  max?: number;
}

export interface ReviewFormData {
  type: 'title' | 'episode';
  season?: number;
  episode?: number;
  rating_overall: number;
  rating_criteria: RatingCriterion[];
  content: string;
  spoilers: boolean;
  is_private: boolean;
}

interface ReviewModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: ReviewFormData) => Promise<void>;
  title: any;
  userTitle?: any;
  reviewType?: 'title' | 'episode';
  setReviewType?: (type: 'title' | 'episode') => void;
  selectedSeason?: number | null;
  setSelectedSeason?: (season: number | null) => void;
  selectedEpisode?: number | null;
  setSelectedEpisode?: (episode: number | null) => void;
  seasons?: any[];
  defaultCriteria?: RatingCriterion[];
  isEditing?: boolean;
  initialData?: Partial<ReviewFormData>;
}

const GLOBAL_CRITERIA = [
  { name: 'Roteiro', key: 'script' },
  { name: 'Atuação', key: 'acting' },
  { name: 'Direção', key: 'direction' },
  { name: 'Cinematografia', key: 'cinematography' },
  { name: 'Trilha Sonora', key: 'soundtrack' },
  { name: 'Edição', key: 'editing' },
  { name: 'Produção', key: 'production' },
  { name: 'Originalidade', key: 'originality' },
];

export const ReviewModal = forwardRef<HTMLDivElement, ReviewModalProps>(
  (
    {
      visible,
      onClose,
      onSubmit,
      title,
      userTitle,
      reviewType = 'title',
      setReviewType,
      selectedSeason,
      setSelectedSeason,
      selectedEpisode,
      setSelectedEpisode,
      seasons = [],
      defaultCriteria = [],
      isEditing = false,
      initialData = {},
    },
    ref
  ) => {
    const [formData, setFormData] = useState<ReviewFormData>({
      type: reviewType,
      season: selectedSeason || undefined,
      episode: selectedEpisode || undefined,
      rating_overall: initialData.rating_overall || 0,
      rating_criteria: initialData.rating_criteria || defaultCriteria.length
        ? defaultCriteria
        : GLOBAL_CRITERIA.map(c => ({ name: c.name, value: 0 })),
      content: initialData.content || '',
      spoilers: initialData.spoilers || false,
      is_private: initialData.is_private || false,
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showCriteriaHelp, setShowCriteriaHelp] = useState(false);
    const [customCriteria, setCustomCriteria] = useState<string>('');

    useEffect(() => {
      setFormData(prev => ({
        ...prev,
        type: reviewType,
        season: selectedSeason || undefined,
        episode: selectedEpisode || undefined,
      }));
    }, [reviewType, selectedSeason, selectedEpisode]);

    useImperativeHandle(ref, () => ({
      focus: () => {},
    }));

    const handleCriteriaChange = (index: number, value: number) => {
      setFormData(prev => ({
        ...prev,
        rating_criteria: prev.rating_criteria.map((c, i) =>
          i === index ? { ...c, value } : c
        ),
      }));
    };

    const handleAddCustomCriterion = () => {
      if (customCriteria.trim()) {
        setFormData(prev => ({
          ...prev,
          rating_criteria: [...prev.rating_criteria, { name: customCriteria.trim(), value: 0 }],
        }));
        setCustomCriteria('');
      }
    };

    const handleRemoveCriterion = (index: number) => {
      if (formData.rating_criteria.length > 1) {
        setFormData(prev => ({
          ...prev,
          rating_criteria: prev.rating_criteria.filter((_, i) => i !== index),
        }));
      }
    };

    const handleSubmit = async () => {
      if (formData.rating_overall === 0) {
        Alert.alert('Atenção', 'Por favor, dê uma nota geral.');
        return;
      }
      if (!formData.content.trim()) {
        Alert.alert('Atenção', 'Escreva sua review.');
        return;
      }

      setIsSubmitting(true);
      try {
        await onSubmit(formData);
      } catch (error) {
        console.error('Submit error:', error);
        Alert.alert('Erro', 'Não foi possível salvar a review. Tente novamente.');
      } finally {
        setIsSubmitting(false);
      }
    };

    const isSeries = title?.type === 'tv';
    const seasonOptions = seasons.map(s => ({ value: s.season_number.toString(), label: `Temporada ${s.season_number}` }));
    const episodeOptions = selectedSeason
      ? Array.from({ length: seasons.find(s => s.season_number === selectedSeason)?.episode_count || 10 }, (_, i) => ({
          value: (i + 1).toString(),
          label: `Episódio ${i + 1}`,
        }))
      : [];

    if (!visible) return null;

    return (
      <Modal
        visible={visible}
        onClose={onClose}
        transparent
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <TouchableOpacity onPress={onClose} style={styles.overlay} activeOpacity={0.7} />
        <View style={styles.modal}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <UIText className="text-heading-sm font-bold text-fg">
              {isEditing ? 'Editar Review' : 'Nova Review'}
            </UIText>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <X className="w-6 h-6 text-fg-muted" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} keyboardShouldPersistTaps="handled">
            <View style={styles.section}>
              <UIText className="text-body-sm font-semibold text-fg mb-3">Tipo de Review</UIText>
              <View style={styles.typeButtons}>
                <TouchableOpacity
                  onPress={() => setReviewType?.('title')}
                  style={cn(styles.typeBtn, formData.type === 'title' && styles.typeBtnActive)}
                  activeOpacity={0.7}
                >
                  <UIText className={cn('text-body-sm font-medium', formData.type === 'title' ? 'text-white' : 'text-fg')}>
                    {title?.type === 'movie' ? 'Filme' : 'Série Completa'}
                  </UIText>
                </TouchableOpacity>
                {isSeries && (
                  <TouchableOpacity
                    onPress={() => setReviewType?.('episode')}
                    style={cn(styles.typeBtn, formData.type === 'episode' && styles.typeBtnActive)}
                    activeOpacity={0.7}
                  >
                    <UIText className={cn('text-body-sm font-medium', formData.type === 'episode' ? 'text-white' : 'text-fg')}>
                      Episódio Específico
                    </UIText>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {formData.type === 'episode' && isSeries && (
              <View style={styles.section}>
                <View style={styles.episodeSelectors}>
                  <Select
                    value={formData.season?.toString() || ''}
                    onChange={value => {
                      setFormData(prev => ({ ...prev, season: value ? parseInt(value) : undefined, episode: undefined }));
                      setSelectedSeason?.(value ? parseInt(value) : null);
                      setSelectedEpisode?.(null);
                    }}
                    options={[{ value: '', label: 'Selecione a temporada' }, ...seasonOptions]}
                    placeholder="Temporada"
                    className="flex-1"
                  />
                  <Select
                    value={formData.episode?.toString() || ''}
                    onChange={value => {
                      setFormData(prev => ({ ...prev, episode: value ? parseInt(value) : undefined }));
                      setSelectedEpisode?.(value ? parseInt(value) : null);
                    }}
                    options={[{ value: '', label: 'Selecione o episódio' }, ...episodeOptions]}
                    placeholder="Episódio"
                    className="flex-1"
                    disabled={!formData.season}
                  />
                </View>
              </View>
            )}

            <View style={styles.section}>
              <UIText className="text-body-sm font-semibold text-fg mb-3">Nota Geral</UIText>
              <RatingStars
                rating={formData.rating_overall}
                maxRating={10}
                size="lg"
                interactive
                onChange={rating => setFormData(prev => ({ ...prev, rating_overall: rating }))}
                showValue
                halfStars
              />
            </View>

            <View style={styles.section}>
              <View style={styles.criteriaHeader}>
                <UIText className="text-body-sm font-semibold text-fg">Critérios de Avaliação</UIText>
                <TouchableOpacity onPress={() => setShowCriteriaHelp(!showCriteriaHelp)} style={styles.helpBtn} activeOpacity={0.7}>
                  <HelpCircle className="w-4 h-4 text-fg-muted" />
                </TouchableOpacity>
              </View>
              {showCriteriaHelp && (
                <UIText className="text-body-xs text-fg-muted mb-3">
                  Adicione critérios personalizados além dos 8 globais. Cada critério vai de 0 a 10.
                </UIText>
              )}
              <View style={styles.criteriaList}>
                {formData.rating_criteria.map((criterion, index) => (
                  <View key={index} style={styles.criterionItem}>
                    <View style={styles.criterionInfo}>
                      <UIText className="text-body-sm font-medium text-fg">{criterion.name}</UIText>
                      <UIText className="text-body-xs text-fg-muted">0 a 10</UIText>
                    </View>
                    <RatingStars
                      rating={criterion.value}
                      maxRating={10}
                      size="sm"
                      interactive
                      onChange={rating => handleCriteriaChange(index, rating)}
                      showValue
                      halfStars
                    />
                    {formData.rating_criteria.length > 1 && (
                      <TouchableOpacity onPress={() => handleRemoveCriterion(index)} style={styles.removeBtn} activeOpacity={0.7}>
                        <X className="w-4 h-4 text-error" />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
                <View style={styles.addCriterion}>
                  <Input
                    value={customCriteria}
                    onChangeText={setCustomCriteria}
                    placeholder="Novo critério personalizado..."
                    style={styles.customInput}
                    onSubmitEditing={handleAddCustomCriterion}
                  />
                  <Button variant="secondary" size="sm" onPress={handleAddCustomCriterion} disabled={!customCriteria.trim()}>
                    Adicionar
                  </Button>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <UIText className="text-body-sm font-semibold text-fg mb-2">Conteúdo da Review</UIText>
              <MarkdownEditor
                value={formData.content}
                onChange={content => setFormData(prev => ({ ...prev, content }))}
                placeholder="Escreva sua review em Markdown..."
                minHeight={200}
                showPreview
                maxLength={10000}
              />
            </View>

            <View style={styles.section}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleItem}>
                  <UIText className="text-body-sm font-medium text-fg">Contém Spoilers</UIText>
                  <UIText className="text-body-xs text-fg-muted">Avisar outros usuários</UIText>
                </View>
                <TouchableOpacity
                  onPress={() => setFormData(prev => ({ ...prev, spoilers: !prev.spoilers }))}
                  style={cn(styles.toggle, formData.spoilers && styles.toggleActive)}
                  activeOpacity={0.7}
                >
                  <View style={cn(styles.toggleThumb, formData.spoilers && styles.toggleThumbActive)} />
                </TouchableOpacity>
              </View>
              <View style={styles.toggleRow}>
                <View style={styles.toggleItem}>
                  <UIText className="text-body-sm font-medium text-fg">Privada</UIText>
                  <UIText className="text-body-xs text-fg-muted">Só você pode ver</UIText>
                </View>
                <TouchableOpacity
                  onPress={() => setFormData(prev => ({ ...prev, is_private: !prev.is_private }))}
                  style={cn(styles.toggle, formData.is_private && styles.toggleActive)}
                  activeOpacity={0.7}
                >
                  <View style={cn(styles.toggleThumb, formData.is_private && styles.toggleThumbActive)} />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Button variant="secondary" onPress={onClose} disabled={isSubmitting} style={{ flex: 1 }}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onPress={handleSubmit}
              disabled={isSubmitting}
              loading={isSubmitting}
              style={{ flex: 1 }}
            >
              {isEditing ? 'Salvar Alterações' : 'Publicar Review'}
            </Button>
          </View>
        </View>
      </Modal>
    );
  }
);

ReviewModal.displayName = 'ReviewModal';

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(28, 26, 24, 0.6)' },
  modal: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F9FBF2',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E3E6DA',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E3E6DA',
  },
  closeBtn: { padding: 4 },
  content: { maxHeight: '70%' },
  contentInner: { paddingHorizontal: 20, paddingBottom: 20, gap: 20 },
  section: { gap: 12 },
  typeButtons: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E6DA',
    alignItems: 'center',
  },
  typeBtnActive: { backgroundColor: '#F4743B', borderColor: '#F4743B' },
  episodeSelectors: { flexDirection: 'row', gap: 8 },
  criteriaHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  helpBtn: { padding: 4 },
  criteriaList: { gap: 12 },
  criterionItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#E3E6DA' },
  criterionInfo: { flex: 1, minWidth: 0 },
  removeBtn: { padding: 4 },
  addCriterion: { flexDirection: 'row', gap: 8, marginTop: 8 },
  customInput: { flex: 1 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  toggleItem: { flex: 1 },
  toggle: { width: 52, height: 28, borderRadius: 14, backgroundColor: '#E3E6DA', padding: 2, justifyContent: 'center' },
  toggleActive: { backgroundColor: '#F4743B' },
  toggleThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  toggleThumbActive: { marginLeft: 24 },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E3E6DA',
    backgroundColor: '#F9FBF2',
  },
});