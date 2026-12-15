import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '@cinefolify/ui';

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Início', icon: 'home-outline', active: 'home' },
  { name: 'search', title: 'Buscar', icon: 'search-outline', active: 'search' },
  { name: 'lists', title: 'Listas', icon: 'albums-outline', active: 'albums' },
  { name: 'profile', title: 'Perfil', icon: 'person-circle-outline', active: 'person-circle' },
];

export default function TabsLayout() {
  const colors = useThemeColors();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors['accent-text'],
        tabBarInactiveTintColor: colors['fg-subtle'],
        tabBarLabelStyle: { fontFamily: 'Poppins_500Medium', fontSize: 11, marginBottom: 2 },
        tabBarStyle: {
          backgroundColor: colors['bg-elevated'],
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
        },
      }}
      screenListeners={{ tabPress: () => Haptics.selectionAsync() }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? t.active : t.icon} size={size} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
