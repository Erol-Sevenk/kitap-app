import { theme } from '../../theme';
import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput, FlatList, ActivityIndicator, Text, StyleSheet, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { searchBooks } from '../../api/googleBooks';
import { Book } from '../../types/book';
import { useDebounce } from '../../hooks/useDebounce';
import BookListItem from '../../components/BookListItem';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startIndex = useRef(0);

  const debouncedQuery = useDebounce(query, 500);
  const router = useRouter();

  // İlk arama tetikleyicisi
  useEffect(() => {
    const abortController = new AbortController();

    const fetchInitialBooks = async () => {
      if (debouncedQuery.trim().length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      setError(null);
      startIndex.current = 0; // Yeni kelime arandığında sayfayı sıfırla

      try {
        const data = await searchBooks(debouncedQuery, 0, abortController.signal);
        setResults(data);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setError('Kitaplar yüklenirken bir hata oluştu.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchInitialBooks();

    return () => {
      abortController.abort(); // Kullanıcı hızlı yazarsa eski isteği iptal et
    };
  }, [debouncedQuery]);

  // Liste aşağı kaydırıldıkça daha fazla kitap yükleme
  const loadMoreBooks = async () => {
    if (loading || loadingMore || results.length === 0) return;

    setLoadingMore(true);
    startIndex.current += 20;

    try {
      const newData = await searchBooks(debouncedQuery, startIndex.current);
      if (newData.length > 0) {
        // Eski sonuçların üzerine yeni gelenleri ekle
        setResults(prev => [...prev, ...newData]);
      }
    } catch (err) {
      console.log("Daha fazla yüklenirken hata", err);
    } finally {
      setLoadingMore(false);
    }
  };

  const renderEmpty = () => {
    if (loading) return null;
    if (error) return <Text style={styles.centerText}>{error}</Text>;
    if (debouncedQuery.trim().length > 1 && results.length === 0) {
      return <Text style={styles.centerText}>Sonuç bulunamadı.</Text>;
    }
    if (debouncedQuery.trim().length < 2) {
      return <Text style={styles.centerText}>Kitap, yazar veya ISBN ara...</Text>;
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Hangi kitabı arıyorsun?"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {loading ? (
        <ActivityIndicator size="large" color="#0000ff" style={styles.loader} />
      ) : (
        <FlatList
          data={results}
          // API'den bazen aynı id 2 kez gelebiliyor, çökmeyi önlemek için index ekliyoruz:
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={({ item }) => (
            <BookListItem
  book={item}
  onPress={() => {
    Keyboard.dismiss();
    
    // Sadece ID'yi değil, kitabın diğer bilgilerini de detay sayfasına taşıyoruz
    router.push({
      pathname: `/book/${item.id}`,
      params: {
        title: item.title,
        authors: item.authors ? item.authors.join(', ') : 'Bilinmeyen Yazar',
        thumbnail: item.thumbnail
      }
    }); 
  }}
/>
           
          )}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmpty}
          onEndReached={loadMoreBooks}
          onEndReachedThreshold={0.5} // Listenin sonuna %50 kala yeni veriyi çek
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color="#0000ff" style={{ marginVertical: 20 }} /> : null}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  searchInput: { 
    height: 50, backgroundColor: theme.colors.surface, margin: theme.spacing.l, 
    borderRadius: theme.borderRadius.s, paddingHorizontal: theme.spacing.l, 
    fontSize: theme.typography.body, color: theme.colors.text,
    borderWidth: 1, borderColor: theme.colors.border
  },
  loader: { marginTop: 40 },
  listContainer: { paddingBottom: 20 },
  centerText: { textAlign: 'center', marginTop: 40, color: theme.colors.textLight, fontSize: theme.typography.body }
});