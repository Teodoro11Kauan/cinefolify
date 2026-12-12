import { forwardRef, useState, useEffect, useImperativeHandle } from 'react';
import { View, StyleSheet, Text, ScrollView, Keyboard, Alert, TouchableOpacity } from 'react-native';
import { cn } from '@cinefolify/core/utils';
import { X, Loader2, Eye, EyeOff, HelpCircle, Layout, FileText } from 'lucide-react-native';
import { Box } from '../primitives/Box';
import { Text as UIText } from '../primitives/Text';
import { Button } from '../primitives/Button';
import { Modal } from './Modal';
import { MarkdownEditor } from '../forms/MarkdownEditor';
import { TldrawCanvas } from '../data-display/TldrawCanvas';
import { Input } from '../forms/Input';
import { Badge } from '../data-display/Badge';

export interface TheoryFormData {
  name: string;
  type: 'canvas' | 'markdown';
  content: string;
  canvas_json?: string;
  markdown_content?: string;
  is_private: boolean;
}

interface TheoryModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: TheoryFormData) => Promise<void>;
  title: any;
  isEditing?: boolean;
  initialData?: Partial<TheoryFormData>;
}

export const TheoryModal = forwardRef<HTMLDivElement, TheoryModalProps>(
  (
    {
      visible,
      onClose,
      onSubmit,
      title,
      isEditing = false,
      initialData = {},
    },
    ref
  ) => {
    const [formData, setFormData] = useState<TheoryFormData>({
      name: initialData.name || '',
      type: initialData.type || 'canvas',
      content: initialData.content || '',
      canvas_json: initialData.canvas_json,
      markdown_content: initialData.markdown_content,
      is_private: initialData.is_private || false,
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState<'canvas' | 'markdown'>(initialData.type || 'canvas');

    useImperativeHandle(ref, () => ({
      focus: () => {},
    }));

    useEffect(() => {
      setActiveTab(formData.type);
    }, [formData.type]);

    const handleSubmit = async () => {
      if (!formData.name.trim()) {
        Alert.alert('Atenção', 'Dê um nome para sua teoria.');
        return;
      }
      if (formData.type === 'markdown' && !formData.markdown_content?.trim()) {
        Alert.alert('Atenção', 'Escreva o conteúdo da teoria.');
        return;
      }
      if (formData.type === 'canvas' && !formData.canvas_json) {
        Alert.alert('Atenção', 'Crie algo no canvas antes de salvar.');
        return;
      }

      setIsSubmitting(true);
      try {
        await onSubmit({
          ...formData,
          content: formData.type === 'canvas' ? formData.canvas_json || '' : formData.markdown_content || '',
        });
      } catch (error) {
        console.error('Submit error:', error);
        Alert.alert('Erro', 'Não foi possível salvar a teoria. Tente novamente.');
      } finally {
        setIsSubmitting(false);
      }
    };

    const handleCanvasChange = (json: string) => {
      setFormData(prev => ({
        ...prev,
        canvas_json: json,
        content: json,
        type: 'canvas',
      }));
    };

    const handleMarkdownChange = (content: string) => {
      setFormData(prev => ({
        ...prev,
        markdown_content: content,
        content,
        type: 'markdown',
      }));
    };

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
              {isEditing ? 'Editar Teoria' : 'Nova Teoria'}
            </UIText>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <X className="w-6 h-6 text-fg-muted" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} keyboardShouldPersistTaps="handled">
            <View style={styles.section}>
              <UIText className="text-body-sm font-semibold text-fg mb-2">Nome da Teoria</UIText>
              <Input
                value={formData.name}
                onChangeText={name => setFormData(prev => ({ ...prev, name }))}
                placeholder="Ex: Minha teoria sobre o final..."
                className="mb-2"
              />
            </View>

            <View style={styles.section}>
              <UIText className="text-body-sm font-semibold text-fg mb-3">Tipo de Conteúdo</UIText>
              <View style={styles.typeTabs}>
                <TouchableOpacity
                  onPress={() => {
                    setActiveTab('canvas');
                    setFormData(prev => ({ ...prev, type: 'canvas' }));
                  }}
                  style={cn(styles.typeTab, activeTab === 'canvas' && styles.typeTabActive)}
                  activeOpacity={0.7}
                >
                  <Layout className={cn('w-5 h-5 mr-2', activeTab === 'canvas' ? 'text-white' : 'text-fg-muted')} />
                  <UIText className={cn('text-body-sm font-medium', activeTab === 'canvas' ? 'text-white' : 'text-fg')}>
                    Canvas Infinito
                  </UIText>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setActiveTab('markdown');
                    setFormData(prev => ({ ...prev, type: 'markdown' }));
                  }}
                  style={cn(styles.typeTab, activeTab === 'markdown' && styles.typeTabActive)}
                  activeOpacity={0.7}
                >
                  <FileText className={cn('w-5 h-5 mr-2', activeTab === 'markdown' ? 'text-white' : 'text-fg-muted')} />
                  <UIText className={cn('text-body-sm font-medium', activeTab === 'markdown' ? 'text-white' : 'text-fg')}>
                    Markdown
                  </UIText>
                </TouchableOpacity>
              </View>
            </View>

            {activeTab === 'canvas' && (
              <View style={styles.section}>
                <UIText className="text-body-sm font-semibold text-fg mb-2">Canvas</UIText>
                <TldrawCanvas
                  value={formData.canvas_json}
                  onChange={handleCanvasChange}
                  height={400}
                  showToolbar={true}
                  showMinimap={false}
                />
              </View>
            )}

            {activeTab === 'markdown' && (
              <View style={styles.section}>
                <UIText className="text-body-sm font-semibold text-fg mb-2">Conteúdo em Markdown</UIText>
                <MarkdownEditor
                  value={formData.markdown_content || ''}
                  onChange={handleMarkdownChange}
                  placeholder="Desenvolva sua teoria com formatação rica..."
                  minHeight={300}
                  showPreview
                  maxLength={15000}
                />
              </View>
            )}

            <View style={styles.section}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleItem}>
                  <UIText className="text-body-sm font-medium text-fg">Teoria Privada</UIText>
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
              {isEditing ? 'Salvar Alterações' : 'Publicar Teoria'}
            </Button>
          </View>
        </View>
      </Modal>
    );
  }
);

TheoryModal.displayName = 'TheoryModal';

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
  typeTabs: { flexDirection: 'row', gap: 8 },
  typeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E6DA',
    gap: 8,
  },
  typeTabActive: { backgroundColor: '#F4743B', borderColor: '#F4743B' },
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