import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ReadingListItem, ReadingStatus } from '../types/readingList';
import BookCover from './BookCover';
import { theme } from '../theme';

const STATUS_LABELS: Record<ReadingStatus, string> = {
  want_to_read: 'Okunacak',
  reading: 'Okunuyor',
  completed: 'Okundu',
};

export default function ReadingListCard({ item }: { item: ReadingListItem }) {
  const router = useRouter();

  const openBook = () =>
    router.push({
      pathname: '/book/[id]',
      params: {
        id: item.bookId,
        title: item.title,
        authors: item.authors,
        thumbnail: item.thumbnail ?? '',
      },
    });

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.75} onPress={openBook}>
      <BookCover uri={item.thumbnail} />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.authors} numberOfLines={1}>
          {item.authors}
        </Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{STATUS_LABELS[item.status]}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.textLight} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.m,
  },
  info: { flex: 1, marginHorizontal: theme.spacing.m },
  title: { fontSize: theme.typography.body, fontWeight: 'bold', color: theme.colors.text },
  authors: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginVertical: theme.spacing.s,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.round,
  },
  badgeText: {
    fontSize: theme.typography.caption,
    fontWeight: '600',
    color: theme.colors.primary,
  },
});
