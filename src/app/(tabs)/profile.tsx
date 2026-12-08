import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { Review } from '../../types/review';
import ReviewCard from '../../components/ReviewCard';
import { theme } from '../../theme';

type ProfileTab = 'reviews' | 'readingList';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState<string>('');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [activeTab, setActiveTab] = useState<ProfileTab>('reviews');

  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  // 1. Kullanıcı profil bilgisini çek
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) {
        setLoadingProfile(false);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setUsername(userDoc.data().username || 'Kullanıcı');
        } else {
          setUsername('Kullanıcı');
        }
      } catch (error) {
        console.error('Profil bilgisi çekilirken hata:', error);
        setUsername('Kullanıcı');
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchUserProfile();
  }, [user]);

  // 2. Sadece giriş yapan kullanıcının incelemelerini canlı dinle
  useEffect(() => {
    if (!user) {
      setMyReviews([]);
      setLoadingReviews(false);
      return;
    }

    const q = query(
      collection(db, 'reviews'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched: Review[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Review, 'id'>),
        }));

        // En yeniden eskiye sırala
        fetched.sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : Date.now();
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : Date.now();
          return timeB - timeA;
        });

        setMyReviews(fetched);
        setLoadingReviews(false);
      },
      (error) => {
        console.error('Kullanıcı incelemeleri çekilirken hata:', error);
        setLoadingReviews(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleDelete = (reviewId: string) => {
    const performDelete = async () => {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch (error) {
        console.error('Silme hatası:', error);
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

  const avatarLetter = username ? username.charAt(0).toUpperCase() : '?';

  return (
    <View style={styles.container}>
      {/* Profil Üst Bölümü (Header) */}
      <View style={styles.headerCard}>
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            {loadingProfile ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.avatarText}>{avatarLetter}</Text>
            )}
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.username} numberOfLines={1}>
              {loadingProfile ? 'Yükleniyor...' : username}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.logoutIconButton}
            onPress={logout}
            accessibilityLabel="Çıkış Yap"
          >
            <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Sekme Geçiş Çubuğu (Tab Bar) */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'reviews' && styles.activeTabItem]}
          onPress={() => setActiveTab('reviews')}
        >
          <Text
            style={[styles.tabText, activeTab === 'reviews' && styles.activeTabText]}
          >
            İncelemelerim ({myReviews.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'readingList' && styles.activeTabItem]}
          onPress={() => setActiveTab('readingList')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'readingList' && styles.activeTabText,
            ]}
          >
            Okuma Listem
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sekme İçerikleri */}
      <View style={styles.contentContainer}>
        {activeTab === 'reviews' ? (
          loadingReviews ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
          ) : (
            <FlatList
              data={myReviews}
              keyExtractor={(item) => item.id}
              contentContainerStyle={
                myReviews.length === 0 ? styles.emptyListContainer : styles.listContainer
              }
              renderItem={({ item }) => (
                <ReviewCard
                  review={item}
                  isOwner={true}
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
                <View style={styles.emptyState}>
                  <Ionicons
                    name="create-outline"
                    size={40}
                    color={theme.colors.textLight}
                  />
                  <Text style={styles.emptyTitle}>Henüz incelemen yok</Text>
                  <Text style={styles.emptySubtitle}>
                    Keşfet sekmesinden bir kitap seçip ilk incelemeni paylaşabilirsin.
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
          )
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="bookmark-outline" size={40} color={theme.colors.textLight} />
            <Text style={styles.emptyTitle}>Okuma Listem</Text>
            <Text style={styles.emptySubtitle}>
              Kaydettiğin kitaplar ileride bu sekmede listelenecek.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.l,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.l,
  },
  avatarText: {
    color: '#FFF',
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 2,
  },
  email: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
  },
  logoutIconButton: {
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tabItem: {
    flex: 1,
    paddingVertical: theme.spacing.l,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabItem: {
    borderBottomColor: theme.colors.primary,
  },
  tabText: {
    fontSize: theme.typography.body,
    fontWeight: '600',
    color: theme.colors.textLight,
  },
  activeTabText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  contentContainer: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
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
    lineHeight: 22,
    marginBottom: theme.spacing.xl,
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