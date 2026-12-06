import { View, Text, StyleSheet, SafeAreaView, ScrollView, SegmentedControlIOS } from 'react-native';
import { useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ListsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#1A1816' : '#FAF8F5' }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
          Minhas Listas
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.emptyState}>
          <Ionicons name="film-outline" size={64} color={isDark ? '#9A938A' : '#6B6560'} />
          <Text style={[styles.emptyTitle, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Nenhum título adicionado
          </Text>
          <Text style={[styles.emptyText, { color: isDark ? '#9A938A' : '#6B6560' }]}>
            Busque filmes/séries e adicione às suas listas
          </Text>
        </View>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Assistidos</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#8AB86C' : '#6B8E5C' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Assistindo</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#D4A54A' : '#D4A54A' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Interesse</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 24, paddingBottom: 8 },
  title: { fontFamily: 'Syne_700Bold', fontSize: 32, letterSpacing: -0.5 },
  content: { padding: 0, paddingBottom: 100 },
  emptyState: { alignItems: 'center', padding: 48, gap: 12 },
  emptyTitle: { fontFamily: 'Syne_600SemiBold', fontSize: 20 },
  emptyText: { fontFamily: 'DM_Sans_400Regular', fontSize: 14, textAlign: 'center' },
  stats: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 24, marginTop: 24 },
  stat: { alignItems: 'center' },
  statValue: { fontFamily: 'Syne_700Bold', fontSize: 36 },
  statLabel: { fontFamily: 'DM_Sans_400Regular', fontSize: 12, marginTop: 4 },
});