import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PAGE_SIZE, searchBooks, SearchLanguage, SearchMode } from '../../api/googleBooks';
import { Book } from '../../types/book';
import { useDebounce } from '../../hooks/useDebounce';
import BookListItem from '../../components/BookListItem';
import FilterBar from '../../components/FilterBar';
import FilterChip from '../../components/FilterChip';
import StateMessage from '../../components/StateMessage';
import { theme } from '../../theme';

// Kategori (subject) araması çiplerle değil, hazır kategori kartlarıyla yapılır
type TextSearchMode = Exclude<SearchMode, 'subject'>;

const SEARCH_MODES: { key: TextSearchMode; label: string; placeholder: string }[] = [
  { key: 'all', label: 'Tümü', placeholder: 'Kitap, yazar veya ISBN ara...' },
  { key: 'title', label: 'Kitap Adı', placeholder: 'Kitap adı ara (örn: Suç ve Ceza)...' },
  { key: 'author', label: 'Yazar', placeholder: 'Yazar adı ara (örn: Sabahattin Ali)...' },
  { key: 'isbn', label: 'ISBN', placeholder: 'ISBN numarası gir...' },
];

const CATEGORIES: { label: string; subject: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Roman', subject: 'fiction', icon: 'book-outline' },
  { label: 'Klasikler', subject: 'classics', icon: 'library-outline' },
  { label: 'Bilim Kurgu', subject: 'science fiction', icon: 'planet-outline' },
  { label: 'Tarih', subject: 'history', icon: 'hourglass-outline' },
  { label: 'Psikoloji', subject: 'psychology', icon: 'bulb-outline' },
  { label: 'Felsefe', subject: 'philosophy', icon: 'compass-outline' },
];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [searchMode, setSearchMode] = useState<TextSearchMode>('all');
  const [language, setLanguage] = useState<SearchLanguage>('tr');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [results, setResults] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const startIndex = useRef(0);
  // Her yeni aramada artar; eski aramadan geç gelen sayfaların listeye karışmasını önler
  const searchId = useRef(0);
  const debouncedQuery = useDebounce(query, 450);
  const router = useRouter();

  const activeQuery = selectedCategory ?? debouncedQuery;
  const activeMode: SearchMode = selectedCategory ? 'subject' : searchMode;
  const hasQuery = activeQuery.trim().length >= 2;

  // Arama metni, mod, dil veya kategori değişince ilk sayfayı getir
  useEffect(() => {
    const controller = new AbortController();
    searchId.current += 1;
    startIndex.current = 0;
    setLoadingMore(false);
    setError(null);

    if (!hasQuery) {
      setResults([]);
      setLoading(false);
      return;
    }

    const fetchFirstPage = async () => {
      setLoading(true);
      try {
        const books = await searchBooks(activeQuery, {
          mode: activeMode,
          language,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setResults(books);
        setHasMore(books.length > 0);
      } catch (err: any) {
        if (controller.signal.aborted) return;
        setResults([]);
        setError(err.message);
      }
      setLoading(false);
    };

    fetchFirstPage();
    return () => controller.abort();
  }, [activeQuery, activeMode, language, hasQuery, retryCount]);

  // Liste sonuna gelince sonraki sayfayı ekle
  const loadMoreBooks = async () => {
    if (loading || loadingMore || !hasMore || results.length === 0) return;

    const requestId = searchId.current;
    const nextIndex = startIndex.current + PAGE_SIZE;
    setLoadingMore(true);
    try {
      const books = await searchBooks(activeQuery, {
        startIndex: nextIndex,
        mode: activeMode,
        language,
      });
      if (requestId !== searchId.current) return;

      startIndex.current = nextIndex;
      setHasMore(books.length > 0);
      setResults((prev) => {
        const existingIds = new Set(prev.map((b) => b.id));
        return [...prev, ...books.filter((b) => !existingIds.has(b.id))];
      });
    } catch (err) {
      // Mevcut liste korunur, kullanıcı tekrar kaydırınca yeniden denenir
      console.error('Sonraki sayfa yüklenemedi:', err);
    } finally {
      if (requestId === searchId.current) setLoadingMore(false);
    }
  };

  const handleQueryChange = (text: string) => {
    setSelectedCategory(null);
    setQuery(text);
  };

  const handleCategoryPress = (subject: string) => {
    Keyboard.dismiss();
    setQuery('');
    setSelectedCategory(subject);
  };

  const handleClear = () => {
    setQuery('');
    setSelectedCategory(null);
  };

  const openBook = (book: Book) => {
    Keyboard.dismiss();
    router.push({
      pathname: '/book/[id]',
      params: {
        id: book.id,
        title: book.title,
        authors: book.authors.join(', '),
        thumbnail: book.thumbnail ?? '',
      },
    });
  };

  const renderEmpty = () => {
    if (error) {
      return (
        <StateMessage
          isError
          icon="cloud-offline-outline"
          title="Bir sorun oluştu"
          message={error}
          buttonText="Tekrar Dene"
          onButtonPress={() => setRetryCount((c) => c + 1)}
        />
      );
    }

    if (hasQuery) {
      return (
        <StateMessage
          icon="search-outline"
          title="Sonuç bulunamadı"
          message="Farklı bir anahtar kelime deneyebilirsin."
          buttonText={language === 'tr' ? 'Tüm Dillerde Ara' : undefined}
          onButtonPress={() => setLanguage('all')}
        />
      );
    }

    return (
      <View style={styles.discover}>
        <Text style={styles.discoverTitle}>Kategorilere Göre Keşfet</Text>
        <Text style={styles.discoverSubtitle}>
          Kitap adı, yazar veya ISBN arayabilir ya da bir kategori seçebilirsin.
        </Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((category) => (
            <TouchableOpacity
              key={category.subject}
              style={styles.categoryCard}
              onPress={() => handleCategoryPress(category.subject)}
            >
              <Ionicons name={category.icon} size={24} color={theme.colors.primary} />
              <Text style={styles.categoryLabel}>{category.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const placeholder = SEARCH_MODES.find((mode) => mode.key === searchMode)?.placeholder;
  const categoryLabel = CATEGORIES.find((c) => c.subject === selectedCategory)?.label;

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <View style={styles.searchInputWrapper}>
          <Ionicons name="search" size={20} color={theme.colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder={placeholder}
            placeholderTextColor={theme.colors.textLight}
            value={query}
            onChangeText={handleQueryChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              hitSlop={8}
              accessibilityLabel="Aramayı temizle"
            >
              <Ionicons name="close-circle" size={20} color={theme.colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FilterBar>
        <FilterChip
          icon="globe-outline"
          label={language === 'tr' ? 'Türkçe' : 'Tüm Diller'}
          onPress={() => setLanguage((prev) => (prev === 'tr' ? 'all' : 'tr'))}
        />
        {SEARCH_MODES.map(({ key, label }) => (
          <FilterChip
            key={key}
            label={label}
            selected={!selectedCategory && searchMode === key}
            onPress={() => {
              setSelectedCategory(null);
              setSearchMode(key);
            }}
          />
        ))}
      </FilterBar>

      {categoryLabel && (
        <View style={styles.categoryBanner}>
          <Text style={styles.categoryLabel}>Kategori: {categoryLabel}</Text>
          <TouchableOpacity onPress={handleClear}>
            <Text style={styles.clearText}>Temizle</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color={theme.colors.primary} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <BookListItem book={item} onPress={() => openBook(item)} />}
          contentContainerStyle={styles.list}
          ListEmptyComponent={renderEmpty}
          onEndReached={loadMoreBooks}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footerLoader} color={theme.colors.primary} />
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  searchBar: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.l,
    paddingTop: theme.spacing.m,
  },
  searchInputWrapper: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    height: 48,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.s,
    paddingHorizontal: theme.spacing.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchInput: { flex: 1, fontSize: theme.typography.body, color: theme.colors.text },
  categoryBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.m,
  },
  clearText: { fontSize: 13, fontWeight: 'bold', color: theme.colors.primary },
  loader: { flex: 1 },
  footerLoader: { marginVertical: theme.spacing.l },
  list: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingBottom: theme.spacing.xl,
  },
  discover: { padding: theme.spacing.l },
  discoverTitle: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.s,
  },
  discoverSubtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.xl,
    lineHeight: 21,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.m },
  categoryCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.m,
    padding: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  categoryLabel: { fontSize: theme.typography.body, fontWeight: '600', color: theme.colors.text },
});
