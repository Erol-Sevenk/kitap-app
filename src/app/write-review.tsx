import { theme } from '../theme';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';

export default function WriteReviewScreen() {
  const router = useRouter();
  const { id, title, authors, thumbnail } = useLocalSearchParams();
  const { user } = useAuth(); // Giriş yapmış kullanıcıyı alıyoruz

  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!id) {
    Alert.alert('Uyarı', 'Lütfen önce incelemek istediğiniz kitabı seçin.');
    router.replace('/(tabs)/search');
    return null;
  }

  const handleSubmit = async () => {
    if (rating === 0) return Alert.alert('Eksik Bilgi', 'Lütfen kitaba bir yıldız puanı verin.');
    if (!user) return Alert.alert('Hata', 'Oturumunuz düşmüş. Lütfen tekrar giriş yapın.');

    setIsSubmitting(true);
    try {
      // 1. Önce kullanıcının kendi dokümanından (users/{uid}) kullanıcı adını çekiyoruz
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const username = userDoc.exists() ? userDoc.data().username : 'Anonim';

      // 2. İncelemeyi (Review) Firestore'a gönderiyoruz (Denormalizasyon yapısı)
      await addDoc(collection(db, 'reviews'), {
        userId: user.uid,
        username: username,
        bookId: id,
        bookTitle: title,
        bookAuthors: authors,
        bookThumbnail: thumbnail || null,
        rating: rating,
        text: reviewText.trim(),
        createdAt: serverTimestamp()
      });

      Alert.alert('Başarılı', 'İncelemeniz başarıyla yayınlandı!');
      // Başarılı olunca Ana Sayfaya (Keşfet'e veya Feed'e) döndür
      router.replace('/(tabs)'); 
    } catch (error) {
      console.error(error);
      Alert.alert('Hata', 'İnceleme gönderilirken bir sorun oluştu. Bağlantınızı kontrol edin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.headerTitle}>İnceleme Yaz</Text>
        
        {/* Kitap Kartı */}
        <View style={styles.bookCard}>
          {thumbnail ? (
            <Image source={{ uri: thumbnail as string }} style={styles.thumbnail} />
          ) : (
            <View style={styles.placeholder}><Text style={styles.placeholderText}>Görsel Yok</Text></View>
          )}
          <View style={styles.bookInfo}>
            <Text style={styles.bookTitle} numberOfLines={2}>{title}</Text>
            <Text style={styles.bookAuthors} numberOfLines={1}>{authors}</Text>
          </View>
        </View>

        {/* Yıldız Puanlama */}
        <Text style={styles.label}>Puanın (Zorunlu):</Text>
        <StarRating rating={rating} onRatingChange={setRating} />

        {/* İnceleme Metni */}
        <Text style={styles.label}>İncelemen (İsteğe Bağlı):</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Bu kitap hakkında ne düşünüyorsun?"
          multiline
          numberOfLines={6}
          maxLength={500}
          value={reviewText}
          onChangeText={setReviewText}
          textAlignVertical="top"
        />
        <Text style={styles.charCount}>{reviewText.length} / 500</Text>

        {/* Gönder Butonu */}
        <TouchableOpacity 
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]} 
          onPress={handleSubmit} 
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>İncelemeyi Yayınla</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()} disabled={isSubmitting}>
          <Text style={styles.cancelButtonText}>İptal</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: theme.spacing.xl, backgroundColor: theme.colors.background },
  headerTitle: { fontSize: theme.typography.h1, fontWeight: 'bold', marginBottom: theme.spacing.xl, color: theme.colors.text },
  bookCard: { flexDirection: 'row', backgroundColor: theme.colors.surface, padding: theme.spacing.m, borderRadius: theme.borderRadius.m, borderWidth: 1, borderColor: theme.colors.border, marginBottom: theme.spacing.xl },
  thumbnail: { width: 60, height: 90, borderRadius: theme.borderRadius.s, backgroundColor: theme.colors.border },
  placeholder: { width: 60, height: 90, borderRadius: theme.borderRadius.s, backgroundColor: theme.colors.border, justifyContent: 'center', alignItems: 'center' },
  placeholderText: { fontSize: theme.typography.caption, color: theme.colors.textLight },
  bookInfo: { flex: 1, marginLeft: theme.spacing.m, justifyContent: 'center' },
  bookTitle: { fontSize: theme.typography.body, fontWeight: 'bold', color: theme.colors.text, marginBottom: theme.spacing.s },
  bookAuthors: { fontSize: theme.typography.caption, color: theme.colors.textLight },
  label: { fontSize: theme.typography.body, fontWeight: '600', color: theme.colors.text, marginTop: theme.spacing.m },
  textArea: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.borderRadius.s, padding: theme.spacing.l, marginTop: theme.spacing.m, minHeight: 120, fontSize: theme.typography.body, color: theme.colors.text },
  charCount: { textAlign: 'right', fontSize: theme.typography.caption, color: theme.colors.textLight, marginTop: theme.spacing.s, marginBottom: theme.spacing.xl },
  submitButton: { backgroundColor: theme.colors.primary, padding: theme.spacing.l, borderRadius: theme.borderRadius.s, alignItems: 'center', marginBottom: theme.spacing.m },
  submitButtonDisabled: { backgroundColor: theme.colors.textLight },
  submitButtonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
  cancelButton: { padding: theme.spacing.l, alignItems: 'center' },
  cancelButtonText: { color: theme.colors.error, fontSize: theme.typography.body, fontWeight: 'bold' }
});