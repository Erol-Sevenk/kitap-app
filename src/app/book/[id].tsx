import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { getBookById, BookDetail } from '../../api/googleBooks';
import { ReadingStatus } from '../../types/readingList';
import { Review } from '../../types/review';
import ReviewCard from '../../components/ReviewCard';
import BookCover from '../../components/BookCover';
import { confirmAction, showMessage } from '../../utils/dialogs';
import { theme } from '../../theme';

const STATUS_OPTIONS: {
  key: ReadingStatus;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'want_to_read', label: 'Okunacak', icon: 'bookmark-outline' },
  { key: 'reading', label: 'Okunuyor', icon: 'book-outline' },
  { key: 'completed', label: 'Okundu', icon: 'checkmark-circle-outline' },
];

export default function BookDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id, title, authors, thumbnail } = useLocalSearchParams();

  const bookId = Array.isArray(id) ? id[0] : id;
  const paramTitle = (Array.isArray(title) ? title[0] : title) || 'İsimsiz Kitap';
  const paramAuthors =
    (Array.isArray(authors) ? authors[0] : authors) || 'Bilinmeyen Yazar';
  const paramThumbnail = Array.isArray(thumbnail) ? thumbnail[0] : thumbnail;

  // Kitap detay state'leri
  const [bookDetail, setBookDetail] = useState<BookDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [detailError, setDetailError] = useState(false);
  const [expandDescription, setExpandDescription] = useState(false);

  // Okuma listesi state'leri
  const [currentStatus, setCurrentStatus] = useState<ReadingStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);

  // Kitaba ait topluluk incelemeleri
  const [bookReviews, setBookReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState(false);
  const [reviewsRetry, setReviewsRetry] = useState(0);

  const displayTitle = bookDetail?.title || paramTitle;
  const displayAuthors = bookDetail?.authors?.join(', ') || paramAuthors;
  const displayThumbnail = bookDetail?.thumbnail || paramThumbnail;

  // 1. Google Books'tan tam kitap bilgisini çek
  useEffect(() => {
    if (!bookId) return;
    const controller = new AbortController();

    const fetchDetail = async () => {
      setLoadingDetail(true);
      setDetailError(false);
      try {
        const data = await getBookById(bookId, controller.signal);
        if (!controller.signal.aborted) {
          setBookDetail(data);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setDetailError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDetail(false);
        }
      }
    };

    fetchDetail();
    return () => controller.abort();
  }, [bookId]);

  // 2. Kullanıcının bu kitap için okuma durumunu çek
  useEffect(() => {
    const fetchReadingStatus = async () => {
      if (!user || !bookId) {
        setLoadingStatus(false);
        return;
      }

      try {
        const docRef = doc(db, 'users', user.uid, 'readingList', bookId);
        const docSnap = await getDoc(docRef);
        setCurrentStatus(
          docSnap.exists() ? (docSnap.data().status as ReadingStatus) : null
        );
      } catch (error) {
        console.error('Okuma durumu çekilirken hata:', error);
      } finally {
        setLoadingStatus(false);
      }
    };

    fetchReadingStatus();
  }, [user, bookId]);

  // 3. Bu kitaba yazılan tüm incelemeleri Firestore'dan canlı dinle
  useEffect(() => {
    if (!bookId) {
      setLoadingReviews(false);
      return;
    }

    setReviewsError(false);
    const q = query(collection(db, 'reviews'), where('bookId', '==', bookId));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched: Review[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Review, 'id'>),
        }));

        // En yeniden eskiye sırala (composite index gerektirmeden)
        fetched.sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : Date.now();
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : Date.now();
          return timeB - timeA;
        });

        setBookReviews(fetched);
        setLoadingReviews(false);
      },
      (error) => {
        console.error('Kitap incelemeleri çekilirken hata:', error);
        setReviewsError(true);
        setLoadingReviews(false);
      }
    );

    return () => unsubscribe();
  }, [bookId, reviewsRetry]);

  // Ortalama yıldız puanını hesapla
  const averageRating = useMemo(() => {
    if (bookReviews.length === 0) return null;
    const sum = bookReviews.reduce((acc, item) => acc + (item.rating || 0), 0);
    return (sum / bookReviews.length).toFixed(1);
  }, [bookReviews]);

  const handleStatusPress = async (status: ReadingStatus) => {
    if (!user || !bookId || savingStatus) return;

    setSavingStatus(true);
    const docRef = doc(db, 'users', user.uid, 'readingList', bookId);

    try {
      if (currentStatus === status) {
        await deleteDoc(docRef);
        setCurrentStatus(null);
      } else {
        await setDoc(docRef, {
          bookId,
          title: displayTitle,
          authors: displayAuthors,
          thumbnail: displayThumbnail || null,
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

  const handleDeleteReview = (reviewId: string) => {
    const performDelete = async () => {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch (error) {
        console.error('Silme hatası:', error);
        showMessage('Hata', 'İnceleme silinirken bir sorun oluştu.');
      }
    };

    confirmAction({
      title: 'İncelemeyi Sil',
      message: 'Bu incelemeyi silmek istediğine emin misin?',
      confirmText: 'Sil',
      onConfirm: performDelete,
    });
  };

  const descriptionText = bookDetail?.description || '';
  const isLongDescription = descriptionText.length > 220;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Başlıktaki geri oku yalnızca geçmiş varken çıkar; sayfa doğrudan açıldıysa bu gösterilir */}
      {!router.canGoBack() && (
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backIconBtn}
            onPress={() => router.replace('/(tabs)')}
          >
            <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
            <Text style={styles.backIconText}>Ana Sayfa</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Kapak, Başlık ve Meta Bilgiler */}
      <View style={styles.heroSection}>
        <View style={styles.coverWrapper}>
          <BookCover uri={displayThumbnail} width={130} />
        </View>

        <Text style={styles.title}>{displayTitle}</Text>
        <Text style={styles.author}>{displayAuthors}</Text>

        {/* Ortalama Puan Özeti */}
        <View style={styles.ratingSummary}>
          <Ionicons
            name="star"
            size={18}
            color={averageRating ? '#FFD700' : theme.colors.border}
          />
          <Text style={styles.ratingSummaryText}>
            {averageRating
              ? `${averageRating} / 5 • ${bookReviews.length} inceleme`
              : 'Henüz puanlanmamış'}
          </Text>
        </View>

        {/* Sayfa Sayısı / Yıl / Yayınevi Rozetleri */}
        {(bookDetail?.publishedDate ||
          bookDetail?.pageCount ||
          bookDetail?.publisher) && (
          <View style={styles.metaRow}>
            {bookDetail.publishedDate && (
              <View style={styles.metaChip}>
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={theme.colors.textLight}
                />
                <Text style={styles.metaChipText}>{bookDetail.publishedDate}</Text>
              </View>
            )}
            {bookDetail.pageCount ? (
              <View style={styles.metaChip}>
                <Ionicons
                  name="document-text-outline"
                  size={14}
                  color={theme.colors.textLight}
                />
                <Text style={styles.metaChipText}>{bookDetail.pageCount} sayfa</Text>
              </View>
            ) : null}
            {bookDetail.publisher && (
              <View style={styles.metaChip}>
                <Ionicons
                  name="business-outline"
                  size={14}
                  color={theme.colors.textLight}
                />
                <Text style={styles.metaChipText} numberOfLines={1}>
                  {bookDetail.publisher}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Okuma Listesi Durum Seçici */}
      <View style={styles.cardSection}>
        <Text style={styles.sectionLabel}>Okuma Listem</Text>
        {loadingStatus ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((option) => {
              const isSelected = currentStatus === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.statusChip,
                    isSelected && styles.statusChipActive,
                  ]}
                  onPress={() => handleStatusPress(option.key)}
                  disabled={savingStatus}
                >
                  <Ionicons
                    name={option.icon}
                    size={16}
                    color={isSelected ? '#FFF' : theme.colors.text}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.statusChipText,
                      isSelected && styles.statusChipTextActive,
                    ]}
                  >
                    {option.label}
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

      {/* İnceleme Yaz Butonu */}
      <TouchableOpacity
        style={styles.reviewButton}
        onPress={() =>
          router.push({
            pathname: '/write-review',
            params: {
              id: bookId,
              title: displayTitle,
              authors: displayAuthors,
              thumbnail: displayThumbnail || '',
            },
          })
        }
      >
        <Ionicons
          name="create-outline"
          size={18}
          color="#FFF"
          style={{ marginRight: 8 }}
        />
        <Text style={styles.reviewButtonText}>Bu Kitabı İncele</Text>
      </TouchableOpacity>

      {/* Kitap Hakkında / Özet */}
      <View style={styles.cardSection}>
        <Text style={styles.sectionLabel}>Kitap Hakkında</Text>
        {loadingDetail ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : detailError ? (
          <Text style={styles.mutedText}>
            Kitap özeti şu an yüklenemedi, ancak inceleme yazabilir ve listene
            ekleyebilirsin.
          </Text>
        ) : (
          <>
            <Text style={styles.descriptionText}>
              {isLongDescription && !expandDescription
                ? `${descriptionText.slice(0, 220)}...`
                : descriptionText}
            </Text>
            {isLongDescription && (
              <TouchableOpacity
                style={styles.expandButton}
                onPress={() => setExpandDescription((prev) => !prev)}
              >
                <Text style={styles.expandButtonText}>
                  {expandDescription ? 'Daha az göster' : 'Devamını oku'}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* Topluluk İncelemeleri */}
      <View style={styles.reviewsSection}>
        <Text style={styles.reviewsHeading}>
          Topluluk İncelemeleri ({bookReviews.length})
        </Text>

        {loadingReviews ? (
          <ActivityIndicator
            size="small"
            color={theme.colors.primary}
            style={{ marginVertical: theme.spacing.l }}
          />
        ) : reviewsError ? (
          <View style={styles.emptyReviewsBox}>
            <Ionicons name="cloud-offline-outline" size={30} color={theme.colors.error} />
            <Text style={styles.emptyReviewsText}>İncelemeler yüklenemedi.</Text>
            <TouchableOpacity
              style={styles.expandButtonCentered}
              onPress={() => {
                setLoadingReviews(true);
                setReviewsRetry((c) => c + 1);
              }}
            >
              <Text style={styles.expandButtonText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        ) : bookReviews.length === 0 ? (
          <View style={styles.emptyReviewsBox}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={30}
              color={theme.colors.textLight}
            />
            <Text style={styles.emptyReviewsText}>
              Bu kitap için henüz inceleme yapılmamış. İlk incelemeyi sen yaz!
            </Text>
          </View>
        ) : (
          bookReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              isOwner={user?.uid === review.userId}
              onBookPress={() => {}}
              onDeletePress={() => handleDeleteReview(review.id)}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: theme.colors.background,
  },
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: theme.spacing.l,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.m,
  },
  backIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.s,
    paddingRight: theme.spacing.m,
  },
  backIconText: {
    marginLeft: 6,
    fontSize: theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: theme.spacing.l,
  },
  coverWrapper: {
    marginBottom: theme.spacing.l,
  },
  title: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: theme.spacing.s,
    color: theme.colors.text,
  },
  author: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginBottom: theme.spacing.m,
  },
  ratingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.l,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.m,
  },
  ratingSummaryText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.m,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.s,
    borderWidth: 1,
    borderColor: theme.colors.border,
    maxWidth: 180,
  },
  metaChipText: {
    marginLeft: 4,
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
  },
  cardSection: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.l,
  },
  sectionLabel: {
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
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.m,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statusChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  statusChipTextActive: {
    color: '#FFF',
  },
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
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    width: '100%',
    marginBottom: theme.spacing.l,
  },
  reviewButtonText: {
    color: '#FFF',
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
  descriptionText: {
    fontSize: theme.typography.body,
    color: theme.colors.text,
    lineHeight: 22,
  },
  mutedText: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    lineHeight: 20,
  },
  expandButton: {
    marginTop: theme.spacing.m,
    alignSelf: 'flex-start',
  },
  expandButtonCentered: {
    marginTop: theme.spacing.m,
  },
  expandButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  reviewsSection: {
    width: '100%',
    marginTop: theme.spacing.s,
  },
  reviewsHeading: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
  },
  emptyReviewsBox: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xl,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  emptyReviewsText: {
    marginTop: theme.spacing.m,
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
  },
});