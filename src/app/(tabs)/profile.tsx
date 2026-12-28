import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { collection, doc, onSnapshot, where } from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { listenReviews, toMillis } from '../../api/reviews';
import { useAuth } from '../../context/AuthContext';
import { Review } from '../../types/review';
import { ReadingListItem, ReadingStatus } from '../../types/readingList';
import { UserProfile } from '../../types/user';
import Avatar from '../../components/Avatar';
import FilterBar from '../../components/FilterBar';
import FilterChip from '../../components/FilterChip';
import ReadingListCard from '../../components/ReadingListCard';
import ReviewCard from '../../components/ReviewCard';
import StateMessage from '../../components/StateMessage';
import { confirmAction } from '../../utils/dialogs';
import { theme } from '../../theme';

type ProfileTab = 'reviews' | 'readingList';
type RatingFilter = 'all' | '5' | '4' | '3_or_less';
type SortOption = 'newest' | 'highest';
type ReadingFilter = 'all' | ReadingStatus;

const RATING_FILTERS: { key: RatingFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: '5', label: '5 ★' },
  { key: '4', label: '4 ★' },
  { key: '3_or_less', label: '3 ★ ve altı' },
];

const READING_FILTERS: { key: ReadingFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'want_to_read', label: 'Okunacak' },
  { key: 'reading', label: 'Okunuyor' },
  { key: 'completed', label: 'Okundu' },
];

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('reviews');

  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState(false);

  const [readingList, setReadingList] = useState<ReadingListItem[]>([]);
  const [loadingReadingList, setLoadingReadingList] = useState(true);
  const [readingListError, setReadingListError] = useState(false);

  const [retryCount, setRetryCount] = useState(0);

  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [readingFilter, setReadingFilter] = useState<ReadingFilter>('all');

  // 1. Kullanıcı adını ve avatarı canlı dinle
  useEffect(() => {
    if (!user) return;

    return onSnapshot(
      doc(db, 'users', user.uid),
      (userDoc) => setProfile((userDoc.data() as UserProfile) ?? { username: 'Kullanıcı' }),
      (error) => {
        console.error('Profil bilgisi çekilirken hata:', error);
        setProfile({ username: 'Kullanıcı' });
      },
    );
  }, [user, retryCount]);

  // 2. Kullanıcının incelemelerini canlı dinle
  useEffect(() => {
    if (!user) return;

    return listenReviews(
      [where('userId', '==', user.uid)],
      (data) => {
        setMyReviews(data);
        setReviewsError(false);
        setLoadingReviews(false);
      },
      () => {
        setReviewsError(true);
        setLoadingReviews(false);
      },
    );
  }, [user, retryCount]);

  // 3. Kullanıcının okuma listesini canlı dinle
  useEffect(() => {
    if (!user) return;

    return onSnapshot(
      collection(db, 'users', user.uid, 'readingList'),
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) => docSnap.data() as ReadingListItem);
        items.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
        setReadingList(items);
        setReadingListError(false);
        setLoadingReadingList(false);
      },
      (error) => {
        console.error('Okuma listesi çekilirken hata:', error);
        setReadingListError(true);
        setLoadingReadingList(false);
      },
    );
  }, [user, retryCount]);

  const stats = useMemo(
    () => [
      { label: 'İnceleme', value: myReviews.length },
      { label: 'Okundu', value: readingList.filter((i) => i.status === 'completed').length },
      { label: 'Okunuyor', value: readingList.filter((i) => i.status === 'reading').length },
    ],
    [myReviews, readingList],
  );

  // Filtreler eldeki veriye uygulanır, Firestore'a yeni sorgu gönderilmez
  const filteredReviews = useMemo(() => {
    const filtered = myReviews.filter((item) => {
      if (ratingFilter === '5') return item.rating === 5;
      if (ratingFilter === '4') return item.rating === 4;
      if (ratingFilter === '3_or_less') return item.rating <= 3;
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'highest' && b.rating !== a.rating) return b.rating - a.rating;
      return toMillis(b.createdAt) - toMillis(a.createdAt);
    });
  }, [myReviews, ratingFilter, sortBy]);

  const filteredReadingList = useMemo(
    () => readingList.filter((item) => readingFilter === 'all' || item.status === readingFilter),
    [readingList, readingFilter],
  );

  const handleLogoutPress = () =>
    confirmAction({
      title: 'Çıkış Yap',
      message: 'Hesabından çıkış yapmak istediğine emin misin?',
      confirmText: 'Çıkış Yap',
      onConfirm: logout,
    });

  const handleRetry = () => {
    setLoadingReviews(true);
    setLoadingReadingList(true);
    setRetryCount((c) => c + 1);
  };

  const openEditProfile = () =>
    router.push({
      pathname: '/edit-profile',
      params: { username: profile?.username, avatar: profile?.avatar ?? '' },
    });

  const openSearch = () => router.push('/(tabs)/search');

  const tabs: { key: ProfileTab; label: string }[] = [
    { key: 'reviews', label: `İncelemelerim (${myReviews.length})` },
    { key: 'readingList', label: `Okuma Listem (${readingList.length})` },
  ];
  const isLoading = activeTab === 'reviews' ? loadingReviews : loadingReadingList;
  const hasError = activeTab === 'reviews' ? reviewsError : readingListError;

  return (
    <View style={styles.container}>
      {/* Kullanıcı bilgisi ve istatistikler */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <View style={styles.userRow}>
            <Avatar avatar={profile?.avatar} username={profile?.username ?? ''} size={56} />
            <View style={styles.userInfo}>
              <Text style={styles.username} numberOfLines={1}>
                {profile?.username ?? 'Yükleniyor...'}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={openEditProfile}
              disabled={!profile}
              accessibilityLabel="Profili düzenle"
            >
              <Ionicons name="create-outline" size={22} color={theme.colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={handleLogoutPress}
              accessibilityLabel="Çıkış Yap"
            >
              <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            {stats.map((stat) => (
              <View key={stat.label} style={styles.statItem}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Sekmeler */}
      <View style={styles.tabBar}>
        {tabs.map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[styles.tabItem, activeTab === key && styles.activeTabItem]}
            onPress={() => setActiveTab(key)}
          >
            <Text style={[styles.tabText, activeTab === key && styles.activeTabText]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Aktif sekmenin filtreleri */}
      {activeTab === 'reviews' ? (
        <FilterBar>
          <FilterChip
            icon="swap-vertical-outline"
            label={sortBy === 'newest' ? 'En Yeni' : 'En Yüksek Puan'}
            onPress={() => setSortBy((prev) => (prev === 'newest' ? 'highest' : 'newest'))}
          />
          {RATING_FILTERS.map(({ key, label }) => (
            <FilterChip
              key={key}
              label={label}
              selected={ratingFilter === key}
              onPress={() => setRatingFilter(key)}
            />
          ))}
        </FilterBar>
      ) : (
        <FilterBar>
          {READING_FILTERS.map(({ key, label }) => (
            <FilterChip
              key={key}
              label={label}
              selected={readingFilter === key}
              onPress={() => setReadingFilter(key)}
            />
          ))}
        </FilterBar>
      )}

      {/* Aktif sekmenin içeriği */}
      {isLoading ? (
        <ActivityIndicator style={styles.loader} size="large" color={theme.colors.primary} />
      ) : hasError ? (
        <StateMessage
          isError
          icon="cloud-offline-outline"
          title="Bağlantı Sorunu"
          message="Bilgilerin yüklenemedi. İnternet bağlantını kontrol edip tekrar dene."
          buttonText="Tekrar Dene"
          onButtonPress={handleRetry}
        />
      ) : activeTab === 'reviews' ? (
        <FlatList
          key="reviews"
          data={filteredReviews}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <ReviewCard review={item} />}
          ListEmptyComponent={
            myReviews.length > 0 ? (
              <StateMessage
                icon="filter-outline"
                title="Sonuç bulunamadı"
                message="Seçili puan filtresine uygun bir incelemen yok."
                buttonText="Filtreyi Sıfırla"
                onButtonPress={() => setRatingFilter('all')}
              />
            ) : (
              <StateMessage
                icon="create-outline"
                title="Henüz incelemen yok"
                message="Keşfet sekmesinden bir kitap seçip ilk incelemeni paylaşabilirsin."
                buttonText="Kitap Keşfet"
                onButtonPress={openSearch}
              />
            )
          }
        />
      ) : (
        <FlatList
          key="readingList"
          data={filteredReadingList}
          keyExtractor={(item) => item.bookId}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <ReadingListCard item={item} />}
          ListEmptyComponent={
            readingList.length > 0 ? (
              <StateMessage
                icon="filter-outline"
                title="Bu kategoride kitap yok"
                message="Seçili okuma durumuna ait bir kitabın bulunmuyor."
                buttonText="Tümünü Göster"
                onButtonPress={() => setReadingFilter('all')}
              />
            ) : (
              <StateMessage
                icon="bookmark-outline"
                title="Okuma listen boş"
                message="Kitap detay ekranından kitapları Okunacak, Okunuyor veya Okundu olarak kaydedebilirsin."
                buttonText="Kitap Keşfet"
                onButtonPress={openSearch}
              />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.l,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerInner: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.m },
  userInfo: { flex: 1 },
  username: { fontSize: theme.typography.h2, fontWeight: 'bold', color: theme.colors.text },
  email: { fontSize: theme.typography.body, color: theme.colors.textLight },
  iconButton: {
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: theme.spacing.l,
    paddingTop: theme.spacing.m,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: theme.typography.h2, fontWeight: 'bold', color: theme.colors.primary },
  statLabel: { fontSize: theme.typography.caption, color: theme.colors.textLight },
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
  activeTabItem: { borderBottomColor: theme.colors.primary },
  tabText: { fontSize: theme.typography.body, fontWeight: '600', color: theme.colors.textLight },
  activeTabText: { color: theme.colors.primary, fontWeight: 'bold' },
  loader: { flex: 1 },
  list: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: theme.spacing.l,
  },
});
