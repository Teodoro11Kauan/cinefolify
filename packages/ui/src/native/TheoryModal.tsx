import { useState } from 'react';
import { View } from 'react-native';
import { Button } from './Button';
import { Input } from './Input';
import { Modal } from './Modal';
import { Segmented } from './Segmented';
import { Text } from './Text';

/** Colunas de `theories`. O canvas (Tldraw) ainda não existe no app: só texto. */
export interface TheoryFormData {
  name: string;
  type: 'markdown';
  markdown_content: string;
  is_private: boolean;
}

export interface TheoryModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: TheoryFormData) => Promise<void>;
  titleName: string;
}

export function TheoryModal({ visible, onClose, onSubmit, titleName }: TheoryModalProps) {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) return setError('Dê um nome para a teoria.');
    if (!content.trim()) return setError('Escreva a teoria.');
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ name: name.trim(), type: 'markdown', markdown_content: content.trim(), is_private: isPrivate });
    } catch (e: any) {
      setError(e?.message ?? 'Não deu para salvar. Tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title="Nova teoria"
      description={titleName}
      footer={
        <>
          <Button variant="outline" onPress={onClose} style={{ flex: 1 }}>
            Cancelar
          </Button>
          <Button onPress={submit} loading={saving} style={{ flex: 1 }}>
            Salvar
          </Button>
        </>
      }
    >
      <View className="gap-5">
        <Input label="Nome" placeholder="Ex.: o narrador mente desde o início" value={name} onChangeText={setName} maxLength={120} />
        <Input
          label="Teoria"
          placeholder="Junte as pistas. Aceita markdown: **negrito**, - listas, > citações."
          value={content}
          onChangeText={setContent}
          multiline
          inputClassName="min-h-[180px]"
        />
        <View className="gap-2">
          <Text className="text-body-sm font-medium">Quem pode ver</Text>
          <Segmented
            value={isPrivate ? 'private' : 'public'}
            onChange={(v) => setIsPrivate(v === 'private')}
            options={[
              { value: 'public', label: 'Todos' },
              { value: 'private', label: 'Só eu' },
            ]}
          />
        </View>
        {error && <Text className="text-body-sm text-error">{error}</Text>}
      </View>
    </Modal>
  );
}
