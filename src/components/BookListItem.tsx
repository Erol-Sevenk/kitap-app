import { theme } from '../theme';
import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Book } from '../types/book';

type Props = {
  book: Book;
  onPress?: () => void;
};

export default function BookListItem({ book, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      {book.thumbnail ? (
        <Image source={{ uri: book.thumbnail }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.placeholder]}>
          <Text style={styles.placeholderText}>Görsel Yok</Text>
        </View>
      )}
      
      <View style={styles.infoContainer}>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {book.authors.join(', ')}
        </Text>
        {book.year && <Text style={styles.year}>{book.year}</Text>}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { 
    flexDirection: 'row', padding: theme.spacing.m, 
    backgroundColor: theme.colors.surface, 
    borderBottomWidth: 1, borderBottomColor: theme.colors.border 
  },
  thumbnail: { width: 50, height: 75, marginRight: theme.spacing.m, borderRadius: theme.borderRadius.s, backgroundColor: theme.colors.border },
  infoContainer: { flex: 1, justifyContent: 'center' },
  title: { fontSize: theme.typography.body, fontWeight: 'bold', color: theme.colors.text, marginBottom: theme.spacing.s },
  authors: { fontSize: theme.typography.caption, color: theme.colors.textLight }
});