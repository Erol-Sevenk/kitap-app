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
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { Review } from '../../types/review';
import ReviewCard from '../../components/ReviewCard';
import { theme } from '../../theme';

export default function HomeScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    setError(null);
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
        setRefreshing(false);
      },
      (err) => {
        console.error('Akış yüklenirken hata:', err);
        setError('Akış yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.');
        setLoading(false);
        setRefreshing(false);
      }
    );

    return () => unsubscribe();
  }, [retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setRetryCount((c) => c + 1);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setRetryCount((c) => c + 1);
  };

  const handleDelete = (reviewId: string) => {
    const performDelete = async () => {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch (err) {
        console.error('Silme hatası:', err);
        Alert.alert('Hata', 'İnceleme silinirken bir sorun oluştu.');
      }
    };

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

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.emptyBox}>
          <Ionicons name="cloud-offline-outline" size={44} color={theme.colors.error} />
          <Text style={styles.emptyTitle}>Bağlantı Sorunu</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <TouchableOpacity style={styles.discoverButton} onPress={handleRetry}>
            <Text style={styles.discoverButtonText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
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
            <Ionicons name="book-outline" size={44} color={theme.colors.textLight} />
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
    padding: theme.spacing.xl,
  },
  listContainer: {
    padding: theme.spacing.l,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  emptyBox: {
    alignItems: 'center',
    maxWidth: 320,
  },
  emptyTitle: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: theme.spacing.m,
    marginBottom: theme.spacing.s,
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