import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { limit, orderBy } from 'firebase/firestore';
import { listenReviews } from '../../api/reviews';
import { Review } from '../../types/review';
import ReviewCard from '../../components/ReviewCard';
import StateMessage from '../../components/StateMessage';
import { theme } from '../../theme';

const PAGE_SIZE = 10;

export default function HomeScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [reviewLimit, setReviewLimit] = useState(PAGE_SIZE);

  const router = useRouter();

  useEffect(() => {
    const stopLoading = (failed: boolean) => {
      setHasError(failed);
      setLoading(false);
      setRefreshing(false);
    };

    return listenReviews(
      [orderBy('createdAt', 'desc'), limit(reviewLimit)],
      (data) => {
        setReviews(data);
        stopLoading(false);
      },
      () => stopLoading(true),
    );
  }, [retryCount, reviewLimit]);

  // Liste sonuna gelince sınır artırılır. Sınırdan az inceleme geldiyse hepsi yüklenmiştir.
  const loadMore = () => {
    if (reviews.length === reviewLimit) setReviewLimit((current) => current + PAGE_SIZE);
  };

  const handleRetry = () => {
    setLoading(true);
    setRetryCount((c) => c + 1);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setRetryCount((c) => c + 1);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (hasError) {
    return (
      <View style={styles.container}>
        <StateMessage
          isError
          icon="cloud-offline-outline"
          title="Bağlantı Sorunu"
          message="Akış yüklenemedi. İnternet bağlantını kontrol edip tekrar dene."
          buttonText="Tekrar Dene"
          onButtonPress={handleRetry}
        />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={reviews}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ReviewCard review={item} />}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
      ListEmptyComponent={
        <StateMessage
          icon="book-outline"
          title="Henüz hiç inceleme yok"
          message="Keşfet sekmesinden bir kitap seçip ilk incelemeyi sen paylaşabilirsin."
          buttonText="Kitap Keşfet"
          onButtonPress={() => router.push('/(tabs)/search')}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  list: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: theme.spacing.l,
  },
});
