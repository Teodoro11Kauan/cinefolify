import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LEGAL_TITLES, isLegalDoc, legalText } from '@cinefolify/core/utils';
import { Text } from '@cinefolify/ui';
import { EmptyState, ScreenHeader } from '../../src/components/bits';
import { Markdown } from '../../src/components/Markdown';

/** Política de privacidade e termos de uso. Abre com ou sem login. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const insets = useSafeAreaInsets();

  if (!isLegalDoc(doc)) {
    return (
      <View className="flex-1 bg-bg">
        <ScreenHeader />
        <EmptyState icon="document-text-outline" title="Página não encontrada" description="Esse documento não existe." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <ScreenHeader />
      <ScrollView contentContainerClassName="gap-4 px-5 pt-2" contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Text className="text-display-sm">{LEGAL_TITLES[doc]}</Text>
        <Markdown source={legalText(doc)} />
      </ScrollView>
    </View>
  );
}
