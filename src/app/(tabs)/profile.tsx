import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  ScrollView,
  Image,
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
import { ReadingListItem, ReadingStatus } from '../../types/readingList';
import ReviewCard from '../../components/ReviewCard';
import { theme } from '../../theme';

type ProfileTab = 'reviews' | 'readingList';
type RatingFilter = 'all' | '5' | '4' | '3_or_less';
type SortOption = 'newest' | 'highest';
type ReadingStatusFilter = 'all' | ReadingStatus;

const RATING_FILTERS: { key: RatingFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: '5', label: '5 ★' },
  { key: '4', label: '4 ★' },
  { key: '3_or_less', label: '3 ★ ve altı' },
];

const READING_FILTERS: { key: ReadingStatusFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'want_to_read', label: 'Okunacak' },
  { key: 'reading', label: 'Okunuyor' },
  { key: 'completed', label: 'Okundu' },
];

const STATUS_LABELS: Record<ReadingStatus, string> = {
  want_to_read: 'Okunacak',
  reading: 'Okunuyor',
  completed: 'Okundu',
};

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState<string>('');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [activeTab, setActiveTab] = useState<ProfileTab>('reviews');

  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const [readingList, setReadingList] = useState<ReadingListItem[]>([]);
  const [loadingReadingList, setLoadingReadingList] = useState(true);
  const [readingListError, setReadingListError] = useState<string | null>(null);

  const [retryCount, setRetryCount] = useState(0);

  // Sekme Filtre State'leri
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [readingFilter, setReadingFilter] = useState<ReadingStatusFilter>('all');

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
  }, [user, retryCount]);

  // 2. Kullanıcının incelemelerini canlı dinle
  useEffect(() => {
    if (!user) {
      setMyReviews([]);
      setLoadingReviews(false);
      return;
    }

    setReviewsError(null);
    const q = query(collection(db, 'reviews'), where('userId', '==', user.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched: Review[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Review, 'id'>),
        }));
        setMyReviews(fetched);
        setLoadingReviews(false);
      },
      (error) => {
        console.error('Kullanıcı incelemeleri çekilirken hata:', error);
        setReviewsError('İncelemelerin yüklenemedi. Bağlantını kontrol edip tekrar dene.');
        setLoadingReviews(false);
      }
    );

    return () => unsubscribe();
  }, [user, retryCount]);

  // 3. Kullanıcının okuma listesini canlı dinle
  useEffect(() => {
    if (!user) {
      setReadingList([]);
      setLoadingReadingList(false);
      return;
    }

    setReadingListError(null);
    const listRef = collection(db, 'users', user.uid, 'readingList');

    const unsubscribe = onSnapshot(
      listRef,
      (snapshot) => {
        const fetched: ReadingListItem[] = snapshot.docs.map((docSnap) => ({
          bookId: docSnap.id,
          ...(docSnap.data() as Omit<ReadingListItem, 'bookId'>),
        }));

        fetched.sort((a, b) => {
          const timeA = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : Date.now();
          const timeB = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : Date.now();
          return timeB - timeA;
        });

        setReadingList(fetched);
        setLoadingReadingList(false);
      },
      (error) => {
        console.error('Okuma listesi çekilirken hata:', error);
        setReadingListError('Okuma listen yüklenemedi. Bağlantını kontrol edip tekrar dene.');
        setLoadingReadingList(false);
      }
    );

    return () => unsubscribe();
  }, [user, retryCount]);

  // Profil özet istatistikleri
  const stats = useMemo(() => {
    const completedCount = readingList.filter((i) => i.status === 'completed').length;
    const readingCount = readingList.filter((i) => i.status === 'reading').length;
    return {
      totalReviews: myReviews.length,
      completedCount,
      readingCount,
    };
  }, [myReviews, readingList]);

  // İncelemeleri puan filtresi ve sıralamaya göre anlık süz
  const filteredReviews = useMemo(() => {
    const filtered = myReviews.filter((item) => {
      if (ratingFilter === '5') return item.rating === 5;
      if (ratingFilter === '4') return item.rating === 4;
      if (ratingFilter === '3_or_less') return item.rating <= 3;
      return true;
    });

    return [...filtered].sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : Date.now();
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : Date.now();

      if (sortBy === 'highest') {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return timeB - timeA;
      }
      return timeB - timeA;
    });
  }, [myReviews, ratingFilter, sortBy]);

  // Okuma listesini seçili duruma göre anlık süz
  const filteredReadingList = useMemo(() => {
    if (readingFilter === 'all') return readingList;
    return readingList.filter((item) => item.status === readingFilter);
  }, [readingList, readingFilter]);

  const handleLogoutPress = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Hesabından çıkış yapmak istediğine emin misin?')) {
        logout();
      }
    } else {
      Alert.alert(
        'Çıkış Yap',
        'Hesabından çıkış yapmak istediğine emin misin?',
        [
          { text: 'İptal', style: 'cancel' },
          { text: 'Çıkış Yap', style: 'destructive', onPress: logout },
        ]
      );
    }
  };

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

  const handleRetry = () => {
    setLoadingReviews(true);
    setLoadingReadingList(true);
    setRetryCount((c) => c + 1);
  };

  const resetReviewFilters = () => {
    setRatingFilter('all');
    setSortBy('newest');
  };

  const avatarLetter = username ? username.charAt(0).toUpperCase() : '?';

  return (
    <View style={styles.container}>
      {/* Profil Üst Bölümü (Header) */}
      <View style={styles.headerCard}>
        <View style={styles.headerInner}>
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
              onPress={handleLogoutPress}
              accessibilityLabel="Çıkış Yap"
            >
              <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
            </TouchableOpacity>
          </View>

          {/* Özet İstatistik Çubuğu */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalReviews}</Text>
              <Text style={styles.statLabel}>İnceleme</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.completedCount}</Text>
              <Text style={styles.statLabel}>Okundu</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.readingCount}</Text>
              <Text style={styles.statLabel}>Okunuyor</Text>
            </View>
          </View>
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
            Okuma Listem ({readingList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Aktif Sekmeye Özel Filtre Şeridi */}
      {activeTab === 'reviews' ? (
        <View style={styles.filterBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBarContent}
          >
            <TouchableOpacity
              style={styles.sortChip}
              onPress={() =>
                setSortBy((prev) => (prev === 'newest' ? 'highest' : 'newest'))
              }
            >
              <Ionicons
                name="swap-vertical-outline"
                size={14}
                color={theme.colors.primary}
                style={{ marginRight: 4 }}
              />
              <Text style={styles.sortChipText}>
                {sortBy === 'newest' ? 'En Yeni' : 'En Yüksek Puan'}
              </Text>
            </TouchableOpacity>

            <View style={styles.filterDivider} />

            {RATING_FILTERS.map((filter) => {
              const isSelected = ratingFilter === filter.key;
              return (
                <TouchableOpacity
                  key={filter.key}
                  style={[styles.filterChip, isSelected && styles.filterChipActive]}
                  onPress={() => setRatingFilter(filter.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View style={styles.filterBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBarContent}
          >
            {READING_FILTERS.map((filter) => {
              const isSelected = readingFilter === filter.key;
              return (
                <TouchableOpacity
                  key={filter.key}
                  style={[styles.filterChip, isSelected && styles.filterChipActive]}
                  onPress={() => setReadingFilter(filter.key)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Sekme İçerikleri */}
      <View style={styles.contentContainer}>
        {activeTab === 'reviews' ? (
          loadingReviews ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
          ) : reviewsError ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="cloud-offline-outline"
                size={44}
                color={theme.colors.error}
              />
              <Text style={styles.emptyTitle}>Bağlantı Sorunu</Text>
              <Text style={styles.emptySubtitle}>{reviewsError}</Text>
              <TouchableOpacity style={styles.discoverButton} onPress={handleRetry}>
                <Text style={styles.discoverButtonText}>Tekrar Dene</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={filteredReviews}
              keyExtractor={(item) => item.id}
              contentContainerStyle={
                filteredReviews.length === 0
                  ? styles.emptyListContainer
                  : styles.listContainer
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
                myReviews.length > 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons
                      name="filter-outline"
                      size={40}
                      color={theme.colors.textLight}
                    />
                    <Text style={styles.emptyTitle}>Sonuç bulunamadı</Text>
                    <Text style={styles.emptySubtitle}>
                      Seçili puan filtresine uygun bir incelemen yok.
                    </Text>
                    <TouchableOpacity
                      style={styles.discoverButton}
                      onPress={resetReviewFilters}
                    >
                      <Text style={styles.discoverButtonText}>Filtreyi Sıfırla</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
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
                )
              }
            />
          )
        ) : loadingReadingList ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : readingListError ? (
          <View style={styles.emptyState}>
            <Ionicons
              name="cloud-offline-outline"
              size={44}
              color={theme.colors.error}
            />
            <Text style={styles.emptyTitle}>Bağlantı Sorunu</Text>
            <Text style={styles.emptySubtitle}>{readingListError}</Text>
            <TouchableOpacity style={styles.discoverButton} onPress={handleRetry}>
              <Text style={styles.discoverButtonText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredReadingList}
            keyExtractor={(item) => item.bookId}
            contentContainerStyle={
              filteredReadingList.length === 0
                ? styles.emptyListContainer
                : styles.listContainer
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.readingCard}
                activeOpacity={0.75}
                onPress={() =>
                  router.push({
                    pathname: `/book/${item.bookId}`,
                    params: {
                      title: item.title,
                      authors: item.authors,
                      thumbnail: item.thumbnail || '',
                    },
                  })
                }
              >
                {item.thumbnail ? (
                  <Image
                    source={{ uri: item.thumbnail }}
                    style={styles.readingThumbnail}
                  />
                ) : (
                  <View style={styles.readingPlaceholder}>
                    <Ionicons name="book" size={20} color={theme.colors.textLight} />
                  </View>
                )}

                <View style={styles.readingInfo}>
                  <Text style={styles.readingTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.readingAuthors} numberOfLines={1}>
                    {item.authors}
                  </Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>
                      {STATUS_LABELS[item.status]}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={theme.colors.textLight}
                />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              readingList.length > 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons
                    name="filter-outline"
                    size={40}
                    color={theme.colors.textLight}
                  />
                  <Text style={styles.emptyTitle}>Bu kategoride kitap yok</Text>
                  <Text style={styles.emptySubtitle}>
                    Seçili okuma durumuna ait bir kitabın bulunmuyor.
                  </Text>
                  <TouchableOpacity
                    style={styles.discoverButton}
                    onPress={() => setReadingFilter('all')}
                  >
                    <Text style={styles.discoverButtonText}>Tümünü Göster</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Ionicons
                    name="bookmark-outline"
                    size={40}
                    color={theme.colors.textLight}
                  />
                  <Text style={styles.emptyTitle}>Okuma listen boş</Text>
                  <Text style={styles.emptySubtitle}>
                    Kitap detay ekranından kitapları Okunacak, Okunuyor veya Okundu olarak
                    kaydedebilirsin.
                  </Text>
                  <TouchableOpacity
                    style={styles.discoverButton}
                    onPress={() => router.push('/(tabs)/search')}
                  >
                    <Text style={styles.discoverButtonText}>Kitap Keşfet</Text>
                  </TouchableOpacity>
                </View>
              )
            }
          />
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
  headerInner: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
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
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.l,
    paddingTop: theme.spacing.m,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: theme.colors.border,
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
  filterBarWrapper: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterBarContent: {
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.m,
    alignItems: 'center',
    gap: theme.spacing.m,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  sortChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  filterDivider: {
    width: 1,
    height: 20,
    backgroundColor: theme.colors.border,
  },
  filterChip: {
    paddingHorizontal: theme.spacing.l,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textLight,
  },
  filterChipTextActive: {
    color: '#FFF',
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
  readingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.m,
  },
  readingThumbnail: {
    width: 50,
    height: 75,
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.border,
  },
  readingPlaceholder: {
    width: 50,
    height: 75,
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  readingInfo: {
    flex: 1,
    marginLeft: theme.spacing.m,
    marginRight: theme.spacing.s,
  },
  readingTitle: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 2,
  },
  readingAuthors: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.s,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.round,
  },
  statusBadgeText: {
    fontSize: theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.primary,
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