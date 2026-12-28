import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme'; // Temamızı içeri alıyoruz

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
      tabBarActiveTintColor: theme.colors.primary, // Seçili ikon rengi (Senin lacivert)
      tabBarInactiveTintColor: theme.colors.textLight, // Seçili olmayan ikon rengi
      tabBarStyle: { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }, // Alt bar arkaplanı
      headerStyle: { backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border }, // Üst başlık arkaplanı
      headerTintColor: theme.colors.text, // Üst başlık yazı rengi
    }}>
      <Tabs.Screen 
        name="index" 
        options={{ title: 'Ana Sayfa', tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color as string} /> }} 
      />
      <Tabs.Screen 
        name="search" 
        options={{ title: 'Keşfet', tabBarIcon: ({ color }) => <Ionicons name="search" size={24} color={color as string} /> }} 
      />
      <Tabs.Screen 
        name="profile" 
        options={{ title: 'Profil', tabBarIcon: ({ color }) => <Ionicons name="person" size={24} color={color as string} /> }} 
      />
    </Tabs>
  );
}