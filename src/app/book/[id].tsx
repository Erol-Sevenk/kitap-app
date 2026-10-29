import { theme } from '../../theme';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function BookDetailScreen() {
  const router = useRouter();
  // Tüm parametreleri yakalıyoruz
  const { id, title, authors, thumbnail } = useLocalSearchParams();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.author}>{authors}</Text>
      
      <TouchableOpacity 
        style={styles.reviewButton}
        onPress={() => router.push({
          pathname: '/write-review',
          params: { id, title, authors, thumbnail } // Verileri elden ele taşıyoruz
        })}
      >
        <Text style={styles.reviewButtonText}>Bu Kitabı İncele</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>Geri Dön</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl, backgroundColor: theme.colors.background },
  title: { fontSize: theme.typography.h2, fontWeight: 'bold', textAlign: 'center', marginBottom: theme.spacing.m, color: theme.colors.text },
  author: { fontSize: theme.typography.body, color: theme.colors.textLight, marginBottom: 32 },
  reviewButton: { backgroundColor: theme.colors.primary, paddingHorizontal: 32, paddingVertical: theme.spacing.l, borderRadius: theme.borderRadius.s, width: '100%', alignItems: 'center', marginBottom: theme.spacing.m },
  reviewButtonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
  backButton: { paddingHorizontal: 32, paddingVertical: theme.spacing.l, width: '100%', alignItems: 'center' },
  backButtonText: { color: theme.colors.textLight, fontSize: theme.typography.body, fontWeight: 'bold' }
});