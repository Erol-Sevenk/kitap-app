import { theme } from '../../theme';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../../context/AuthContext';


export default function ProfileScreen() {
  const { logout, user } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profil Ekranı</Text>
      <Text style={styles.emailText}>Giriş yapan: {user?.email}</Text>
      
      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({ 
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background, padding: theme.spacing.xl },
  title: { fontSize: theme.typography.h1, fontWeight: 'bold', marginBottom: theme.spacing.m, color: theme.colors.text },
  emailText: { fontSize: theme.typography.body, marginBottom: theme.spacing.xl, color: theme.colors.textLight },
  logoutButton: { backgroundColor: theme.colors.error, paddingVertical: theme.spacing.l, paddingHorizontal: theme.spacing.xl, borderRadius: theme.borderRadius.s, width: '100%', alignItems: 'center' },
  logoutButtonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' }
});