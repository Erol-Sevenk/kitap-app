import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import BookCover from '../components/BookCover';
import StarRating from '../components/StarRating';
import StateMessage from '../components/StateMessage';
import { showMessage } from '../utils/dialogs';
import { theme } from '../theme';

export default function WriteReviewScreen() {
  const router = useRouter();
  const { user } = useAuth();
  // reviewId, mevcut bir inceleme düzenlenecekse doludur
  const { id, title, authors, thumbnail, reviewId } = useLocalSearchParams<{
    id: string;
    title: string;
    authors: string;
    thumbnail?: string;
    reviewId?: string;
  }>();

  // Doluysa ekran düzenleme modundadır
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Kullanıcı bu kitabı daha önce incelediyse formu eski incelemesiyle doldur.
  // Böylece aynı kitaba ikinci bir inceleme eklenmez, mevcut olan güncellenir.
  useEffect(() => {
    if (!user || !id) return;

    const loadExistingReview = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const snapshot = await getDocs(
          query(
            collection(db, 'reviews'),
            where('userId', '==', user.uid),
            where('bookId', '==', id),
          ),
        );
        const existing = snapshot.docs.find((d) => d.id === reviewId) ?? snapshot.docs[0];
        if (existing) {
          setEditingId(existing.id);
          setRating(existing.data().rating);
          setReviewText(existing.data().text ?? '');
        }
      } catch (error) {
        console.error('Mevcut inceleme alınırken hata:', error);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };

    loadExistingReview();
  }, [user, id, reviewId, retryCount]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  const handleSubmit = async () => {
    if (!user) return;
    if (rating === 0) {
      showMessage('Eksik Bilgi', 'Lütfen kitaba bir yıldız puanı verin.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'reviews', editingId), { rating, text: reviewText.trim() });
      } else {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        // Kitap ve kullanıcı adı da kaydedilir; akış her kart için ek sorgu yapmaz
        await addDoc(collection(db, 'reviews'), {
          userId: user.uid,
          username: userDoc.data()?.username ?? 'Anonim',
          userAvatar: userDoc.data()?.avatar ?? null,
          bookId: id,
          bookTitle: title,
          bookAuthors: authors,
          bookThumbnail: thumbnail || null,
          rating,
          text: reviewText.trim(),
          likedBy: [],
          createdAt: serverTimestamp(),
        });
      }
      showMessage('Başarılı', editingId ? 'İncelemeniz güncellendi.' : 'İncelemeniz yayınlandı.');
      goBack();
    } catch (error) {
      console.error('İnceleme kaydedilirken hata:', error);
      showMessage('Hata', 'İnceleme kaydedilemedi. Bağlantınızı kontrol edin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Kitap seçilmeden bu sayfa açılırsa Keşfet'e yönlendir
  if (!id) return <Redirect href="/(tabs)/search" />;

  if (loading) {
    return <ActivityIndicator style={styles.loader} size="large" color={theme.colors.primary} />;
  }

  if (loadError) {
    return (
      <StateMessage
        isError
        icon="cloud-offline-outline"
        title="Bağlantı Sorunu"
        message="İnceleme formu açılamadı. İnternet bağlantını kontrol edip tekrar dene."
        buttonText="Tekrar Dene"
        onButtonPress={() => setRetryCount((c) => c + 1)}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.screen}
    >
      <Stack.Screen options={{ title: editingId ? 'İncelemeyi Düzenle' : 'İnceleme Yaz' }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.bookCard}>
          <BookCover uri={thumbnail} width={60} />
          <View style={styles.bookInfo}>
            <Text style={styles.bookTitle} numberOfLines={2}>
              {title}
            </Text>
            <Text style={styles.bookAuthors} numberOfLines={1}>
              {authors}
            </Text>
          </View>
        </View>

        <Text style={styles.label}>Puanın (Zorunlu):</Text>
        <StarRating rating={rating} onRatingChange={setRating} />

        <Text style={styles.label}>İncelemen (İsteğe Bağlı):</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Bu kitap hakkında ne düşünüyorsun?"
          placeholderTextColor={theme.colors.textLight}
          multiline
          maxLength={500}
          value={reviewText}
          onChangeText={setReviewText}
          textAlignVertical="top"
        />
        <Text style={styles.charCount}>{reviewText.length} / 500</Text>

        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>
              {editingId ? 'Değişiklikleri Kaydet' : 'İncelemeyi Yayınla'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={goBack} disabled={isSubmitting}>
          <Text style={styles.cancelButtonText}>İptal</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  loader: { flex: 1 },
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: theme.spacing.xl,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xl,
  },
  bookInfo: { flex: 1, marginLeft: theme.spacing.m, justifyContent: 'center' },
  bookTitle: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.s,
  },
  bookAuthors: { fontSize: theme.typography.caption, color: theme.colors.textLight },
  label: {
    fontSize: theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: theme.spacing.m,
  },
  textArea: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.s,
    padding: theme.spacing.l,
    marginTop: theme.spacing.m,
    minHeight: 120,
    fontSize: theme.typography.body,
    color: theme.colors.text,
  },
  charCount: {
    textAlign: 'right',
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: theme.spacing.s,
    marginBottom: theme.spacing.xl,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    alignItems: 'center',
    marginBottom: theme.spacing.m,
  },
  submitButtonDisabled: { opacity: 0.7 },
  submitButtonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
  cancelButton: { padding: theme.spacing.l, alignItems: 'center' },
  cancelButtonText: {
    color: theme.colors.error,
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
});
