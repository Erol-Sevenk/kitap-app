import { theme } from '../theme';
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Book } from '../types/book';
import BookCover from './BookCover';

type Props = {
  book: Book;
  onPress?: () => void;
};

export default function BookListItem({ book, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <BookCover uri={book.thumbnail} />

      <View style={styles.infoContainer}>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {book.authors.join(', ')}
        </Text>
        {book.year ? <Text style={styles.meta}>{book.year}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: theme.spacing.m,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoContainer: { flex: 1, justifyContent: 'center', marginLeft: theme.spacing.m },
  title: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.s,
  },
  meta: { fontSize: theme.typography.caption, color: theme.colors.textLight },
});
