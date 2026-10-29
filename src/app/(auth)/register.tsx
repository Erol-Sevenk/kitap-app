import { theme } from '../../theme';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../../firebaseConfig';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();

  const getFirebaseErrorMessage = (errorCode: string) => {
    switch (errorCode) {
      case 'auth/email-already-in-use': return 'Bu e-posta adresi başka bir hesaba bağlı.';
      case 'auth/weak-password': return 'Şifreniz çok zayıf. En az 6 karakter olmalı.';
      case 'auth/invalid-email': return 'Geçersiz bir e-posta adresi formatı.';
      default: return 'Kayıt olurken bir hata oluştu.';
    }
  };

  const handleRegister = async () => {
    if (!email || !password || !username) return Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');

    setIsSubmitting(true);
    try {
      await signUp(email, password);
      
      // signUp başarılı olursa kullanıcı auth objesine düşer. ID'sini alıp Firestore'a yazıyoruz.
      const user = auth.currentUser;
      if (user) {
        await setDoc(doc(db, 'users', user.uid), {
          username: username,
          createdAt: serverTimestamp()
        });
      }
      
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Kayıt Başarısız', getFirebaseErrorMessage(error.code));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hesap Oluştur</Text>
      
      <TextInput style={styles.input} placeholder="Kullanıcı Adı" autoCapitalize="none" value={username} onChangeText={setUsername} />
      <TextInput style={styles.input} placeholder="E-posta" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Şifre (En az 6 karakter)" secureTextEntry value={password} onChangeText={setPassword} />

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={isSubmitting}>
        {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Kayıt Ol</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.back()} style={styles.linkContainer}>
        <Text style={styles.linkText}>Zaten hesabınız var mı? <Text style={styles.linkBold}>Giriş Yap</Text></Text>
      </TouchableOpacity>
    </View>
  );
}

// Login ekranı ile aynı stilleri kullanıyoruz
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: theme.spacing.xl, backgroundColor: theme.colors.background },
  title: { fontSize: theme.typography.h1, fontWeight: 'bold', marginBottom: theme.spacing.xl, textAlign: 'center', color: theme.colors.text },
  input: { backgroundColor: theme.colors.surface, padding: theme.spacing.l, borderRadius: theme.borderRadius.s, marginBottom: theme.spacing.l, borderWidth: 1, borderColor: theme.colors.border, fontSize: theme.typography.body, color: theme.colors.text },
  button: { backgroundColor: theme.colors.primary, padding: theme.spacing.l, borderRadius: theme.borderRadius.s, alignItems: 'center', marginTop: theme.spacing.s },
  buttonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
  linkContainer: { marginTop: theme.spacing.xl, alignItems: 'center' },
  linkText: { color: theme.colors.textLight, fontSize: theme.typography.body },
  linkBold: { color: theme.colors.primary, fontWeight: 'bold' }
});