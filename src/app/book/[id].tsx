import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { BookDetail, getBookById } from '../../api/googleBooks';
import { listenReviews, toMillis } from '../../api/reviews';
import { useAuth } from '../../context/AuthContext';
import { ReadingStatus } from '../../types/readingList';
import { Review } from '../../types/review';
import BookCover from '../../components/BookCover';
import ReviewCard from '../../components/ReviewCard';
import StateMessage from '../../components/StateMessage';
import { showMessage } from '../../utils/dialogs';
import { theme } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;

const STATUS_OPTIONS: { key: ReadingStatus; label: string; icon: IconName }[] = [
  { key: 'want_to_read', label: 'Okunacak', icon: 'bookmark-outline' },
  { key: 'reading', label: 'Okunuyor', icon: 'book-outline' },
  { key: 'completed', label: 'Okundu', icon: 'checkmark-circle-outline' },
];

const SHORT_DESCRIPTION_LENGTH = 220;

export default function BookDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  // Başlık, yazar ve kapak önceki ekrandan gelir; Google Books yanıtı beklenirken gösterilir
  const params = useLocalSearchParams<{
    id: string;
    title?: string;
    authors?: string;
    thumbnail?: string;
  }>();
  const bookId = params.id;

  const [bookDetail, setBookDetail] = useState<BookDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [expandDescription, setExpandDescription] = useState(false);

  const [currentStatus, setCurrentStatus] = useState<ReadingStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // 1. Google Books'tan kitap bilgisini çek
  useEffect(() => {
    const controller = new AbortController();

    getBookById(bookId, controller.signal)
      .then(setBookDetail)
      .catch((error) => {
        if (!controller.signal.aborted) console.error('Kitap detayı çekilirken hata:', error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false);
      });

    return () => controller.abort();
  }, [bookId]);

  // 2. Kitabın kullanıcının okuma listesindeki durumunu çek
  useEffect(() => {
    if (!user) return;

    getDoc(doc(db, 'users', user.uid, 'readingList', bookId))
      .then((docSnap) => setCurrentStatus(docSnap.data()?.status ?? null))
      .catch((error) => console.error('Okuma durumu çekilirken hata:', error))
      .finally(() => setLoadingStatus(false));
  }, [user, bookId]);

  // 3. Kitabın incelemelerini canlı dinle
  useEffect(
    () =>
      listenReviews(
        [where('bookId', '==', bookId)],
        (data) => {
          // Sıralama burada yapılır, böylece Firestore'da bileşik indeks gerekmez
          data.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
          setReviews(data);
          setReviewsError(false);
          setLoadingReviews(false);
        },
        () => {
          setReviewsError(true);
          setLoadingReviews(false);
        },
      ),
    [bookId, retryCount],
  );

  const title = bookDetail?.title || params.title || 'İsimsiz Kitap';
  const authors = bookDetail?.authors.join(', ') || params.authors || 'Yazar Bilinmiyor';
  const thumbnail = bookDetail?.thumbnail || params.thumbnail;

  const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
  const averageRating = reviews.length > 0 ? (totalRating / reviews.length).toFixed(1) : null;
  const myReview = reviews.find((review) => review.userId === user?.uid);

  const description = bookDetail?.description ?? '';
  const isLongDescription = description.length > SHORT_DESCRIPTION_LENGTH;

  const metaItems: { icon: IconName; text?: string }[] = [
    { icon: 'calendar-outline', text: bookDetail?.publishedDate },
    {
      icon: 'document-text-outline',
      text: bookDetail?.pageCount ? `${bookDetail.pageCount} sayfa` : undefined,
    },
    { icon: 'business-outline', text: bookDetail?.publisher },
  ];

  const handleStatusPress = async (status: ReadingStatus) => {
    if (!user) return;

    setSavingStatus(true);
    const docRef = doc(db, 'users', user.uid, 'readingList', bookId);
    try {
      if (currentStatus === status) {
        // Seçili duruma tekrar basmak kitabı listeden çıkarır
        await deleteDoc(docRef);
        setCurrentStatus(null);
      } else {
        await setDoc(docRef, {
          bookId,
          title,
          authors,
          thumbnail: thumbnail || null,
          status,
          updatedAt: serverTimestamp(),
        });
        setCurrentStatus(status);
      }
    } catch (error) {
      console.error('Okuma listesi güncellenirken hata:', error);
      showMessage('Hata', 'Okuma listesi güncellenemedi.');
    } finally {
      setSavingStatus(false);
    }
  };

  const openReviewForm = () =>
    router.push({
      pathname: '/write-review',
      params: {
        id: bookId,
        title,
        authors,
        thumbnail: thumbnail ?? '',
        reviewId: myReview?.id,
      },
    });

  const handleRetry = () => {
    setLoadingReviews(true);
    setRetryCount((c) => c + 1);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Üst başlıktaki geri oku yalnızca geçmiş varken çıkar; sayfa doğrudan açıldıysa bu gösterilir */}
      {!router.canGoBack() && (
        <TouchableOpacity style={styles.homeButton} onPress={() => router.replace('/(tabs)')}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
          <Text style={styles.homeButtonText}>Ana Sayfa</Text>
        </TouchableOpacity>
      )}

      {/* Kapak, başlık, puan ve künye */}
      <View style={styles.hero}>
        <BookCover uri={thumbnail} width={130} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.author}>{authors}</Text>

        <View style={styles.rating}>
          <Ionicons
            name="star"
            size={18}
            color={averageRating ? theme.colors.star : theme.colors.border}
          />
          <Text style={styles.ratingText}>
            {averageRating
              ? `${averageRating} / 5 • ${reviews.length} inceleme`
              : 'Henüz puanlanmamış'}
          </Text>
        </View>

        <View style={styles.metaRow}>
          {metaItems.map(({ icon, text }) =>
            text ? (
              <View key={icon} style={styles.metaChip}>
                <Ionicons name={icon} size={14} color={theme.colors.textLight} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {text}
                </Text>
              </View>
            ) : null,
          )}
        </View>
      </View>

      {/* Okuma listesi durumu */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Okuma Listem</Text>
        {loadingStatus ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map(({ key, label, icon }) => {
              const isSelected = currentStatus === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.statusChip, isSelected && styles.statusChipActive]}
                  onPress={() => handleStatusPress(key)}
                  disabled={savingStatus}
                >
                  <Ionicons name={icon} size={16} color={isSelected ? '#FFF' : theme.colors.text} />
                  <Text style={[styles.statusText, isSelected && styles.statusTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {currentStatus && (
          <Text style={styles.helperText}>
            Listeden çıkarmak için seçili duruma tekrar dokunabilirsin.
          </Text>
        )}
      </View>

      <TouchableOpacity style={styles.reviewButton} onPress={openReviewForm}>
        <Ionicons name="create-outline" size={18} color="#FFF" />
        <Text style={styles.reviewButtonText}>
          {myReview ? 'İncelemeni Düzenle' : 'Bu Kitabı İncele'}
        </Text>
      </TouchableOpacity>

      {/* Özet */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Kitap Hakkında</Text>
        {loadingDetail ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : !bookDetail ? (
          <Text style={styles.description}>
            Kitap özeti şu an yüklenemedi, ancak inceleme yazabilir ve listene ekleyebilirsin.
          </Text>
        ) : (
          <>
            <Text style={styles.description}>
              {isLongDescription && !expandDescription
                ? `${description.slice(0, SHORT_DESCRIPTION_LENGTH)}...`
                : description}
            </Text>
            {isLongDescription && (
              <TouchableOpacity onPress={() => setExpandDescription((prev) => !prev)}>
                <Text style={styles.expandText}>
                  {expandDescription ? 'Daha az göster' : 'Devamını oku'}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* Topluluk incelemeleri */}
      <Text style={styles.reviewsHeading}>Topluluk İncelemeleri ({reviews.length})</Text>
      {loadingReviews ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : reviewsError ? (
        <StateMessage
          isError
          icon="cloud-offline-outline"
          title="Bağlantı Sorunu"
          message="İncelemeler yüklenemedi."
          buttonText="Tekrar Dene"
          onButtonPress={handleRetry}
        />
      ) : reviews.length === 0 ? (
        <StateMessage
          icon="chatbubble-ellipses-outline"
          title="Henüz inceleme yok"
          message="Bu kitap için ilk incelemeyi sen yaz!"
        />
      ) : (
        reviews.map((review) => <ReviewCard key={review.id} review={review} linkToBook={false} />)
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background },
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: theme.spacing.l,
    paddingBottom: 40,
  },
  homeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.m,
    marginBottom: theme.spacing.m,
  },
  homeButtonText: {
    fontSize: theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  hero: { alignItems: 'center', gap: theme.spacing.m, marginBottom: theme.spacing.l },
  title: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: theme.spacing.m,
    color: theme.colors.text,
  },
  author: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.l,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  ratingText: { fontSize: 13, fontWeight: '600', color: theme.colors.text },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.m,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.s,
    maxWidth: 180,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.s,
    borderRadius: theme.borderRadius.s,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metaText: { fontSize: theme.typography.caption, color: theme.colors.textLight },
  card: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.l,
  },
  cardTitle: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.m,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statusChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  statusText: { fontSize: 13, fontWeight: '600', color: theme.colors.text },
  statusTextActive: { color: '#FFF' },
  helperText: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: theme.spacing.m,
    textAlign: 'center',
  },
  reviewButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.m,
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    marginBottom: theme.spacing.l,
  },
  reviewButtonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
  description: { fontSize: theme.typography.body, color: theme.colors.text, lineHeight: 22 },
  expandText: {
    marginTop: theme.spacing.m,
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  reviewsHeading: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
  },
});
