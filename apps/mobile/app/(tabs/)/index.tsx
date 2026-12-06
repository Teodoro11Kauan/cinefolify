import { View, Text, StyleSheet, SafeAreaView, ScrollView, RefreshControl } from 'react-native';
import { useColorScheme } from 'react-native';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#1A1816' : '#FAF8F5' }]}>
      <ScrollView
        refreshControl={
          <RefreshControl
            colors={[isDark ? '#D49A6A' : '#C47A4A']}
            onRefresh={() => {}}
          />
        }
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Cinefolify
          </Text>
          <Text style={[styles.subtitle, { color: isDark ? '#9A938A' : '#6B6560' }]}>
            Seu segundo cérebro cinematográfico
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Feed Social
          </Text>
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: isDark ? '#9A938A' : '#6B6560' }]}>
              Configure o Supabase e autenticação para ver o feed
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Próximos passos
          </Text>
          <View style={styles.steps}>
            <Text style={[styles.step, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>1. Adicione TMDB API Key no .env</Text>
            <Text style={[styles.step, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>2. Configure Google OAuth no Supabase</Text>
            <Text style={[styles.step, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>3. Rode pnpm install na raiz</Text>
            <Text style={[styles.step, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>4. Inicie dev: pnpm dev:mobile</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, paddingBottom: 100 },
  header: { marginBottom: 32 },
  title: { fontFamily: 'Syne_700Bold', fontSize: 36, letterSpacing: -0.5 },
  subtitle: { fontFamily: 'DM_Sans_400Regular', fontSize: 16, marginTop: 4 },
  section: { marginBottom: 28 },
  sectionTitle: { fontFamily: 'Syne_600SemiBold', fontSize: 20, marginBottom: 12 },
  emptyState: { padding: 24, borderRadius: 16, borderWidth: 1, borderColor: '#E8E2DC' },
  emptyText: { fontFamily: 'DM_Sans_400Regular', fontSize: 14, textAlign: 'center' },
  steps: { gap: 8 },
  step: { fontFamily: 'DM_Sans_400Regular', fontSize: 14 },
});