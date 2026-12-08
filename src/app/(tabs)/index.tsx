import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { Review } from '../../types/review';
import ReviewCard from '../../components/ReviewCard';
import { theme } from '../../theme';

export default function HomeScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // İncelemeleri en yeniden eskiye doğru canlı olarak dinle
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedReviews: Review[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Review, 'id'>),
        }));
        setReviews(fetchedReviews);
        setLoading(false);
      },
      (error) => {
        console.error('Akış yüklenirken hata:', error);
        setLoading(false);
      }
    );

    // Sayfadan çıkılınca dinleyiciyi kapat (bellek sızıntısını önler)
    return () => unsubscribe();
  }, []);

  const handleDelete = (reviewId: string) => {
    const performDelete = async () => {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch (error) {
        console.error('Silme hatası:', error);
        Alert.alert('Hata', 'İnceleme silinirken bir sorun oluştu.');
      }
    };

    // Web tarayıcıda window.confirm, mobilde Alert.alert kullan
    if (Platform.OS === 'web') {
      if (window.confirm('Bu incelemeyi silmek istediğine emin misin?')) {
        performDelete();
      }
    } else {
      Alert.alert(
        'İncelemeyi Sil',
        'Bu incelemeyi silmek istediğine emin misin?',
        [
          { text: 'İptal', style: 'cancel' },
          { text: 'Sil', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          reviews.length === 0 ? styles.emptyListContainer : styles.listContainer
        }
        renderItem={({ item }) => (
          <ReviewCard
            review={item}
            isOwner={user?.uid === item.userId}
            onBookPress={() =>
              router.push({
                pathname: `/book/${item.bookId}`,
                params: {
                  title: item.bookTitle,
                  authors: item.bookAuthors,
                  thumbnail: item.bookThumbnail || '',
                },
              })
            }
            onDeletePress={() => handleDelete(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Henüz hiç inceleme yok</Text>
            <Text style={styles.emptySubtitle}>
              Keşfet sekmesinden bir kitap seçip ilk incelemeyi sen paylaşabilirsin.
            </Text>
            <TouchableOpacity
              style={styles.discoverButton}
              onPress={() => router.push('/(tabs)/search')}
            >
              <Text style={styles.discoverButtonText}>Kitap Keşfet</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  listContainer: {
    padding: theme.spacing.l,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  emptyBox: {
    alignItems: 'center',
    maxWidth: 300,
  },
  emptyTitle: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
    lineHeight: 22,
  },
  discoverButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.l,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.s,
  },
  discoverButtonText: {
    color: '#FFF',
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
});