import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { ReadingStatus } from '../../types/readingList';
import { theme } from '../../theme';

const STATUS_OPTIONS: {
  key: ReadingStatus;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'want_to_read', label: 'Okunacak', icon: 'bookmark-outline' },
  { key: 'reading', label: 'Okunuyor', icon: 'book-outline' },
  { key: 'completed', label: 'Okundu', icon: 'checkmark-circle-outline' },
];

export default function BookDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id, title, authors, thumbnail } = useLocalSearchParams();

  const bookId = Array.isArray(id) ? id[0] : id;
  const bookTitle = (Array.isArray(title) ? title[0] : title) || 'İsimsiz Kitap';
  const bookAuthors = (Array.isArray(authors) ? authors[0] : authors) || 'Bilinmeyen Yazar';
  const bookThumbnail = Array.isArray(thumbnail) ? thumbnail[0] : thumbnail;

  const [currentStatus, setCurrentStatus] = useState<ReadingStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);

  // Kitap kullanıcının okuma listesinde var mı kontrol et
  useEffect(() => {
    const fetchReadingStatus = async () => {
      if (!user || !bookId) {
        setLoadingStatus(false);
        return;
      }

      try {
        const docRef = doc(db, 'users', user.uid, 'readingList', bookId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setCurrentStatus(docSnap.data().status as ReadingStatus);
        } else {
          setCurrentStatus(null);
        }
      } catch (error) {
        console.error('Okuma durumu çekilirken hata:', error);
      } finally {
        setLoadingStatus(false);
      }
    };

    fetchReadingStatus();
  }, [user, bookId]);

  const handleStatusPress = async (status: ReadingStatus) => {
    if (!user || !bookId || savingStatus) return;

    setSavingStatus(true);
    const docRef = doc(db, 'users', user.uid, 'readingList', bookId);

    try {
      // Aynı duruma tekrar basılırsa listeden çıkar
      if (currentStatus === status) {
        await deleteDoc(docRef);
        setCurrentStatus(null);
      } else {
        await setDoc(docRef, {
          bookId,
          title: bookTitle,
          authors: bookAuthors,
          thumbnail: bookThumbnail || null,
          status,
          updatedAt: serverTimestamp(),
        });
        setCurrentStatus(status);
      }
    } catch (error) {
      console.error('Okuma listesi güncellenirken hata:', error);
      Alert.alert('Hata', 'Okuma listesi güncellenemedi.');
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {bookThumbnail ? (
        <Image source={{ uri: bookThumbnail }} style={styles.cover} />
      ) : (
        <View style={styles.coverPlaceholder}>
          <Ionicons name="book" size={40} color={theme.colors.textLight} />
        </View>
      )}

      <Text style={styles.title}>{bookTitle}</Text>
      <Text style={styles.author}>{bookAuthors}</Text>

      {/* Okuma Listesi Durum Seçici */}
      <View style={styles.statusSection}>
        <Text style={styles.sectionLabel}>Okuma Listem</Text>
        {loadingStatus ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((option) => {
              const isSelected = currentStatus === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.statusChip,
                    isSelected && styles.statusChipActive,
                  ]}
                  onPress={() => handleStatusPress(option.key)}
                  disabled={savingStatus}
                >
                  <Ionicons
                    name={option.icon}
                    size={16}
                    color={isSelected ? '#FFF' : theme.colors.text}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.statusChipText,
                      isSelected && styles.statusChipTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {currentStatus && (
          <Text style={styles.helperText}>
            Listeden çıkarmak için seçili duruma tekrar dokunabilirsin.
          </Text>
        )}
      </View>

      {/* İnceleme Yaz Butonu */}
      <TouchableOpacity
        style={styles.reviewButton}
        onPress={() =>
          router.push({
            pathname: '/write-review',
            params: {
              id: bookId,
              title: bookTitle,
              authors: bookAuthors,
              thumbnail: bookThumbnail || '',
            },
          })
        }
      >
        <Text style={styles.reviewButtonText}>Bu Kitabı İncele</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>Geri Dön</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  cover: {
    width: 120,
    height: 180,
    borderRadius: theme.borderRadius.m,
    marginBottom: theme.spacing.l,
    backgroundColor: theme.colors.border,
  },
  coverPlaceholder: {
    width: 120,
    height: 180,
    borderRadius: theme.borderRadius.m,
    marginBottom: theme.spacing.l,
    backgroundColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: theme.spacing.m,
    color: theme.colors.text,
  },
  author: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  statusSection: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.m,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.xl,
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: theme.typography.body,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.m,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.m,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statusChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  statusChipTextActive: {
    color: '#FFF',
  },
  helperText: {
    fontSize: theme.typography.caption,
    color: theme.colors.textLight,
    marginTop: theme.spacing.m,
    textAlign: 'center',
  },
  reviewButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 32,
    paddingVertical: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    width: '100%',
    alignItems: 'center',
    marginBottom: theme.spacing.m,
  },
  reviewButtonText: {
    color: '#FFF',
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
  backButton: {
    paddingHorizontal: 32,
    paddingVertical: theme.spacing.l,
    width: '100%',
    alignItems: 'center',
  },
  backButtonText: {
    color: theme.colors.textLight,
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
});