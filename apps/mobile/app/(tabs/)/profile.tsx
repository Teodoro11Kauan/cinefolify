import { View, Text, StyleSheet, SafeAreaView, ScrollView, Image } from 'react-native';
import { useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#1A1816' : '#FAF8F5' }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrapper}>
            <View style={[styles.avatar, { backgroundColor: isDark ? '#D49A6A' : '#C47A4A' }]}>
              <Text style={styles.avatarText}>U</Text>
            </View>
          </View>
          <Text style={[styles.username, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Usuario
          </Text>
          <Text style={[styles.bio, { color: isDark ? '#9A938A' : '#6B6560' }]}>
            Cinéfilo apaixonado
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Reviews</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Teorias</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Seguidores</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>0</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#9A938A' : '#6B6560' }]}>Seguindo</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Configurações
          </Text>
          <View style={styles.settingsList}>
            <View style={styles.settingItem}>
              <Ionicons name="person-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
              <Text style={[styles.settingText, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>Editar Perfil</Text>
              <Ionicons name="chevron-forward-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
            </View>
            <View style={styles.settingItem}>
              <Ionicons name="lock-closed-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
              <Text style={[styles.settingText, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>Privacidade</Text>
              <Ionicons name="chevron-forward-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
            </View>
            <View style={styles.settingItem}>
              <Ionicons name="moon-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
              <Text style={[styles.settingText, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>Tema</Text>
              <Ionicons name="chevron-forward-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
            </View>
            <View style={styles.settingItem}>
              <Ionicons name="download-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
              <Text style={[styles.settingText, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>Exportar Dados</Text>
              <Ionicons name="chevron-forward-outline" size={24} color={isDark ? '#9A938A' : '#6B6560'} />
            </View>
            <View style={styles.settingItem}>
              <Ionicons name="log-out-outline" size={24} color={isDark ? '#C05A4A' : '#C05A4A'} />
              <Text style={[styles.settingText, { color: isDark ? '#C05A4A' : '#C05A4A' }]}>Sair</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 100 },
  profileHeader: { alignItems: 'center', paddingTop: 32, paddingBottom: 24, gap: 12 },
  avatarWrapper: { width: 100, height: 100, borderRadius: 50 },
  avatar: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontFamily: 'Syne_700Bold', fontSize: 36, color: '#FAF8F5' },
  username: { fontFamily: 'Syne_700Bold', fontSize: 24 },
  bio: { fontFamily: 'DM_Sans_400Regular', fontSize: 14 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 24, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#E8E2DC', marginHorizontal: 24 },
  stat: { alignItems: 'center' },
  statValue: { fontFamily: 'Syne_700Bold', fontSize: 24 },
  statLabel: { fontFamily: 'DM_Sans_400Regular', fontSize: 12, marginTop: 2 },
  section: { padding: 24, paddingBottom: 0 },
  sectionTitle: { fontFamily: 'Syne_600SemiBold', fontSize: 16, marginBottom: 16 },
  settingsList: { gap: 1 },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: isDark ? '#23201D' : '#FFFFFF',
  },
  settingText: { fontFamily: 'DM_Sans_400Regular', fontSize: 16, flex: 1, marginLeft: 16 },
});