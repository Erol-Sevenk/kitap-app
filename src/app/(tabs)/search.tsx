import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  FlatList,
  ActivityIndicator,
  Text,
  StyleSheet,
  Keyboard,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  searchBooks,
  SearchMode,
  SearchLanguage,
} from '../../api/googleBooks';
import { Book } from '../../types/book';
import { useDebounce } from '../../hooks/useDebounce';
import BookListItem from '../../components/BookListItem';
import { theme } from '../../theme';

const SEARCH_MODES: { key: Exclude<SearchMode, 'subject'>; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'title', label: 'Kitap Adı' },
  { key: 'author', label: 'Yazar' },
  { key: 'isbn', label: 'ISBN' },
];

const QUICK_CATEGORIES: { label: string; subject: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Roman', subject: 'fiction', icon: 'book-outline' },
  { label: 'Klasikler', subject: 'classics', icon: 'library-outline' },
  { label: 'Bilim Kurgu', subject: 'science fiction', icon: 'planet-outline' },
  { label: 'Tarih', subject: 'history', icon: 'hourglass-outline' },
  { label: 'Psikoloji', subject: 'psychology', icon: 'bulb-outline' },
  { label: 'Felsefe', subject: 'philosophy', icon: 'compass-outline' },
];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [searchMode, setSearchMode] = useState<Exclude<SearchMode, 'subject'>>('all');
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

  const activeQuery = selectedCategory ? selectedCategory : debouncedQuery;
  const activeMode: SearchMode = selectedCategory ? 'subject' : searchMode;

  // Arama veya kategori seçimi tetikleyicisi
  useEffect(() => {
    const abortController = new AbortController();
    searchId.current += 1;
    setLoadingMore(false);

    const fetchInitialBooks = async () => {
      if (activeQuery.trim().length < 2) {
        setResults([]);
        setError(null);
        setHasMore(true);
        return;
      }

      setLoading(true);
      setError(null);
      startIndex.current = 0;

      try {
        const data = await searchBooks(activeQuery, {
          startIndex: 0,
          mode: activeMode,
          language,
          signal: abortController.signal,
        });
        if (!abortController.signal.aborted) {
          setResults(data);
          setHasMore(data.length >= 15);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Kitaplar yüklenirken bir hata oluştu.');
          setResults([]);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchInitialBooks();

    return () => {
      abortController.abort();
    };
  }, [activeQuery, activeMode, language, retryCount]);

  // Sayfalama (daha fazla yükle)
  const loadMoreBooks = async () => {
    if (loading || loadingMore || !hasMore || results.length === 0) return;

    setLoadingMore(true);
    const nextIndex = startIndex.current + 20;
    const requestId = searchId.current;

    try {
      const newData = await searchBooks(activeQuery, {
        startIndex: nextIndex,
        mode: activeMode,
        language,
      });

      if (requestId !== searchId.current) return;

      startIndex.current = nextIndex;
      if (newData.length === 0) {
        setHasMore(false);
      } else {
        setResults((prev) => {
          const existingIds = new Set(prev.map((b) => b.id));
          const uniqueNew = newData.filter((b) => !existingIds.has(b.id));
          return [...prev, ...uniqueNew];
        });
        if (newData.length < 15) setHasMore(false);
      }
    } catch {
      // Sayfalama hatasında mevcut listeyi koru
    } finally {
      if (requestId === searchId.current) setLoadingMore(false);
    }
  };

  const handleQueryChange = (text: string) => {
    if (selectedCategory) setSelectedCategory(null);
    setQuery(text);
  };

  const handleCategoryPress = (subject: string) => {
    Keyboard.dismiss();
    setQuery('');
    setSelectedCategory((prev) => (prev === subject ? null : subject));
  };

  const handleClearSearch = () => {
    setQuery('');
    setSelectedCategory(null);
    setResults([]);
    setError(null);
  };

  const renderEmpty = () => {
    if (loading) return null;

    if (error) {
      return (
        <View style={styles.stateBox}>
          <Ionicons name="cloud-offline-outline" size={44} color={theme.colors.error} />
          <Text style={styles.stateTitle}>Bir sorun oluştu</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setRetryCount((c) => c + 1)}
          >
            <Text style={styles.retryButtonText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (activeQuery.trim().length >= 2 && results.length === 0) {
      return (
        <View style={styles.stateBox}>
          <Ionicons name="search-outline" size={44} color={theme.colors.textLight} />
          <Text style={styles.stateTitle}>Sonuç bulunamadı</Text>
          <Text style={styles.stateSubtitle}>
            Farklı bir anahtar kelime dene veya "Tüm Diller" seçeneğine geç.
          </Text>
          {language === 'tr' && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => setLanguage('all')}
            >
              <Text style={styles.retryButtonText}>Tüm Dillerde Ara</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    // Arama boşken hızlı kategorileri göster
    return (
      <View style={styles.discoverContainer}>
        <Text style={styles.sectionTitle}>Kategorilere Göre Keşfet</Text>
        <Text style={styles.sectionSubtitle}>
          Kitap adı, yazar veya ISBN arayabilir ya da bir kategori seçebilirsin.
        </Text>

        <View style={styles.categoryGrid}>
          {QUICK_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.subject}
              style={styles.categoryCard}
              onPress={() => handleCategoryPress(cat.subject)}
            >
              <Ionicons name={cat.icon} size={24} color={theme.colors.primary} />
              <Text style={styles.categoryLabel}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const activeCategoryLabel = QUICK_CATEGORIES.find(
    (c) => c.subject === selectedCategory
  )?.label;

  return (
    <View style={styles.container}>
      {/* Arama Kutusu */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchInputWrapper}>
          <Ionicons
            name="search"
            size={20}
            color={theme.colors.textLight}
            style={{ marginRight: theme.spacing.m }}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={
              searchMode === 'title'
                ? 'Kitap adı ara (örn: Suç ve Ceza)...'
                : searchMode === 'author'
                ? 'Yazar adı ara (örn: Sabahattin Ali)...'
                : searchMode === 'isbn'
                ? 'ISBN numarası gir...'
                : 'Kitap, yazar veya ISBN ara...'
            }
            placeholderTextColor={theme.colors.textLight}
            value={query}
            onChangeText={handleQueryChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {(query.length > 0 || selectedCategory) && (
            <TouchableOpacity onPress={handleClearSearch} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={theme.colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Arama Modu ve Dil Filtre Şeridi */}
      <View style={styles.filterBarWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
          contentContainerStyle={styles.filterBarContent}
        >
          {/* Dil Toggle Çipi */}
          <TouchableOpacity
            style={styles.langChip}
            onPress={() => setLanguage((prev) => (prev === 'tr' ? 'all' : 'tr'))}
          >
            <Ionicons
              name="globe-outline"
              size={14}
              color={theme.colors.primary}
              style={{ marginRight: 4 }}
            />
            <Text style={styles.langChipText}>
              {language === 'tr' ? 'Türkçe' : 'Tüm Diller'}
            </Text>
          </TouchableOpacity>

          <View style={styles.filterDivider} />

          {/* Arama Modu Çipleri */}
          {SEARCH_MODES.map((mode) => {
            const isSelected = !selectedCategory && searchMode === mode.key;
            return (
              <TouchableOpacity
                key={mode.key}
                style={[styles.filterChip, isSelected && styles.filterChipActive]}
                onPress={() => {
                  setSelectedCategory(null);
                  setSearchMode(mode.key);
                }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isSelected && styles.filterChipTextActive,
                  ]}
                >
                  {mode.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Seçili Kategori Bandı */}
      {activeCategoryLabel && (
        <View style={styles.activeCategoryBanner}>
          <Text style={styles.activeCategoryText}>
            Kategori: <Text style={{ fontWeight: 'bold' }}>{activeCategoryLabel}</Text>
          </Text>
          <TouchableOpacity onPress={handleClearSearch}>
            <Text style={styles.clearCategoryText}>Temizle</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Sonuç Listesi */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={({ item }) => (
            <BookListItem
              book={item}
              onPress={() => {
                Keyboard.dismiss();
                router.push({
                  pathname: `/book/${item.id}`,
                  params: {
                    title: item.title,
                    authors: item.authors
                      ? item.authors.join(', ')
                      : 'Bilinmeyen Yazar',
                    thumbnail: item.thumbnail || '',
                  },
                });
              }}
            />
          )}
          contentContainerStyle={
            results.length === 0 ? styles.emptyListContainer : styles.listContainer
          }
          ListEmptyComponent={renderEmpty}
          onEndReached={loadMoreBooks}
          onEndReachedThreshold={0.5}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={theme.colors.primary}
                style={{ marginVertical: 20 }}
              />
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  searchBarContainer: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.l,
    paddingTop: theme.spacing.m,
    paddingBottom: theme.spacing.m,
  },
  searchInputWrapper: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.s,
    paddingHorizontal: theme.spacing.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.typography.body,
    color: theme.colors.text,
  },
  filterBarWrapper: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  filterBar: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  filterBarContent: {
    paddingHorizontal: theme.spacing.l,
    paddingBottom: theme.spacing.m,
    alignItems: 'center',
    gap: theme.spacing.m,
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.m,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  langChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  filterDivider: {
    width: 1,
    height: 20,
    backgroundColor: theme.colors.border,
  },
  filterChip: {
    paddingHorizontal: theme.spacing.l,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textLight,
  },
  filterChipTextActive: {
    color: '#FFF',
  },
  activeCategoryBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.m,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  activeCategoryText: {
    fontSize: theme.typography.body,
    color: theme.colors.text,
  },
  clearCategoryText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  loader: {
    marginTop: 48,
  },
  listContainer: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingBottom: 24,
  },
  emptyListContainer: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  discoverContainer: {
    padding: theme.spacing.l,
  },
  sectionTitle: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.s,
  },
  sectionSubtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.xl,
    lineHeight: 21,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.m,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.m,
    padding: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
  },
  categoryLabel: {
    fontSize: theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
  },
  stateBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  stateTitle: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: theme.spacing.m,
    marginBottom: theme.spacing.s,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: theme.spacing.xl,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.s,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
});