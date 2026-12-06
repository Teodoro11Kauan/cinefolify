import { View, Text, StyleSheet, SafeAreaView, TextInput } from 'react-native';
import { useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#1A1816' : '#FAF8F5' }]}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
        <TextInput
          placeholder="Buscar filmes, séries, pessoas..."
          placeholderTextColor={isDark ? '#9A938A' : '#6B6560'}
          style={[styles.searchInput, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}
        />
      </View>

      <View style={styles.content}>
        <Text style={[styles.emptyText, { color: isDark ? '#9A938A' : '#6B6560' }]}>
          Busca TMDB será implementada após configurar API Key
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    backgroundColor: '#FAF8F5',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E2DC',
  },
  searchInput: { flex: 1, fontFamily: 'DM_Sans_400Regular', fontSize: 16 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { fontFamily: 'DM_Sans_400Regular', fontSize: 16, textAlign: 'center' },
});