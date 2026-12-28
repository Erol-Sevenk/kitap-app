import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { confirmDeleteReview, toggleLike } from '../api/reviews';
import { useAuth } from '../context/AuthContext';
import { Review } from '../types/review';
import Avatar from './Avatar';
import BookCover from './BookCover';
import { theme } from '../theme';

interface ReviewCardProps {
  review: Review;
  linkToBook?: boolean; // Kitap detay ekranında kendi sayfasına link vermemek için kapatılır
}

export default function ReviewCard({ review, linkToBook = true }: ReviewCardProps) {
  const { user } = useAuth();
  const router = useRouter();
  const isOwner = user?.uid === review.userId;
  const likedBy = review.likedBy ?? [];
  const isLiked = !!user && likedBy.includes(user.uid);

  const bookParams = {
    id: review.bookId,
    title: review.bookTitle,
    authors: review.bookAuthors,
    thumbnail: review.bookThumbnail ?? '',
  };

  // Firestore Timestamp'ini okunabilir Türkçe tarihe çevirir
  const formattedDate = review.createdAt?.toDate
    ? review.createdAt.toDate().toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Az önce';

  return (
    <View style={styles.card}>
      {/* Üst Kısım: Kullanıcı Adı, Tarih ve sahibiyse düzenle/sil butonları */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Avatar avatar={review.userAvatar} username={review.username} size={36} />
          <View style={styles.userText}>
            <Text style={styles.username} numberOfLines={1}>
              {review.username}
            </Text>
            <Text style={styles.date}>{formattedDate}</Text>
          </View>
        </View>

        {isOwner && (
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: '/write-review',
                  params: { ...bookParams, reviewId: review.id },
                })
              }
              hitSlop={8}
              accessibilityLabel="İncelemeyi düzenle"
            >
              <Ionicons name="create-outline" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => confirmDeleteReview(review.id)}
              hitSlop={8}
              accessibilityLabel="İncelemeyi sil"
            >
              <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Orta Kısım: Kitap Bilgisi ve Yıldızlar (Tıklanabilir) */}
      <TouchableOpacity
        style={styles.bookContainer}
        onPress={() => router.push({ pathname: '/book/[id]', params: bookParams })}
        disabled={!linkToBook}
        activeOpacity={0.7}
      >
        <BookCover uri={review.bookThumbnail} />

        <View style={styles.bookInfo}>
          <Text style={styles.bookTitle} numberOfLines={2}>
            {review.bookTitle}
          </Text>
          <Text style={styles.bookAuthors} numberOfLines={1}>
            {review.bookAuthors}
          </Text>

          {/* 5 Yıldız Gösterimi */}
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name={star <= review.rating ? 'star' : 'star-outline'}
                size={16}
                color={star <= review.rating ? theme.colors.star : theme.colors.border}
                style={{ marginRight: 2 }}
              />
            ))}
          </View>
        </View>
      </TouchableOpacity>

      {/* Alt Kısım: Yorum Metni (Sadece yazılmışsa görünür) */}
      {review.text ? <Text style={styles.reviewText}>{review.text}</Text> : null}

      <TouchableOpacity
        style={styles.likeButton}
        onPress={() => user && toggleLike(review, user.uid)}
        hitSlop={8}
        accessibilityLabel={isLiked ? 'Beğeniyi geri al' : 'Beğen'}
      >
        <Ionicons
          name={isLiked ? 'heart' : 'heart-outline'}
          size={20}
          color={isLiked ? theme.colors.error : theme.colors.textLight}
        />
        <Text style={styles.likeCount}>{likedBy.length}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.m,
    padding: theme.spacing.l,
    marginBottom: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.m,
  },
  actions: { flexDirection: 'row', gap: theme.spacing.l },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
  },
  userText: { flex: 1 },
  username: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  date: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
  },
  bookContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.s,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  bookInfo: {
    flex: 1,
    marginLeft: theme.spacing.m,
    justifyContent: 'center',
  },
  bookTitle: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 2,
  },
  bookAuthors: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.s,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewText: {
    marginTop: theme.spacing.m,
    fontSize: theme.typography.body,
    color: theme.colors.text,
    lineHeight: 22,
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.s,
    marginTop: theme.spacing.m,
  },
  likeCount: { fontSize: 13, fontWeight: '600', color: theme.colors.textLight },
});
