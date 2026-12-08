import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Review } from '../types/review';
import { theme } from '../theme';

interface ReviewCardProps {
  review: Review;
  isOwner: boolean;
  onBookPress: () => void;
  onDeletePress?: () => void;
}

export default function ReviewCard({
  review,
  isOwner,
  onBookPress,
  onDeletePress,
}: ReviewCardProps) {
  // Firestore Timestamp'ini okunabilir Türkçe tarihe çevirir
  const formattedDate = review.createdAt?.toDate
    ? review.createdAt.toDate().toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Az önce';

  const avatarLetter = review.username ? review.username.charAt(0).toUpperCase() : '?';

  return (
    <View style={styles.card}>
      {/* Üst Kısım: Kullanıcı Adı, Tarih ve (Varsa) Silme Butonu */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{avatarLetter}</Text>
          </View>
          <View>
            <Text style={styles.username}>{review.username || 'Anonim'}</Text>
            <Text style={styles.date}>{formattedDate}</Text>
          </View>
        </View>

        {isOwner && onDeletePress && (
          <TouchableOpacity onPress={onDeletePress} hitSlop={8}>
            <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
          </TouchableOpacity>
        )}
      </View>

      {/* Orta Kısım: Kitap Bilgisi ve Yıldızlar (Tıklanabilir) */}
      <TouchableOpacity style={styles.bookContainer} onPress={onBookPress} activeOpacity={0.7}>
        {review.bookThumbnail ? (
          <Image source={{ uri: review.bookThumbnail }} style={styles.thumbnail} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Görsel Yok</Text>
          </View>
        )}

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
                color={star <= review.rating ? '#FFD700' : theme.colors.border}
                style={{ marginRight: 2 }}
              />
            ))}
          </View>
        </View>
      </TouchableOpacity>

      {/* Alt Kısım: Yorum Metni (Sadece yazılmışsa görünür) */}
      {review.text ? <Text style={styles.reviewText}>{review.text}</Text> : null}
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
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.m,
  },
  avatarText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: theme.typography.body,
  },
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
  thumbnail: {
    width: 50,
    height: 75,
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.border,
  },
  placeholder: {
    width: 50,
    height: 75,
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 9,
    color: theme.colors.textLight,
    textAlign: 'center',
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
});