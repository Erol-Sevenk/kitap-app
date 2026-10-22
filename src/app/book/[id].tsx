import { View, Text, StyleSheet, Button } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function BookDetailScreen() {
  // Önceki sayfadan gönderilen id parametresini yakalıyoruz
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Kitap Detay Sayfası</Text>
      <Text style={styles.idText}>Seçilen Kitap ID: {id}</Text>
      
      <View style={styles.buttonContainer}>
        <Button title="Geri Dön" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  idText: { fontSize: 16, color: '#666', marginBottom: 30 },
  buttonContainer: { marginTop: 20 }
});