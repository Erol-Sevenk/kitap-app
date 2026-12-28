import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { theme } from '../../theme';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { signUp } = useAuth();
  const router = useRouter();

  const getFirebaseErrorMessage = (errorCode: string) => {
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'Bu e-posta adresi başka bir hesaba bağlı.';
      case 'auth/weak-password':
        return 'Şifreniz çok zayıf. En az 6 karakter olmalı.';
      case 'auth/invalid-email':
        return 'Geçersiz bir e-posta adresi formatı.';
      case 'auth/network-request-failed':
        return 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edin.';
      default:
        return 'Kayıt olurken bir hata oluştu.';
    }
  };

  const handleRegister = async () => {
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    if (!trimmedUsername || !trimmedEmail || !password) {
      setErrorMessage('Lütfen tüm alanları doldurun.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await signUp(trimmedEmail, password);

      // signUp başarılı olursa kullanıcı auth objesine düşer. ID'sini alıp Firestore'a yazıyoruz.
      const user = auth.currentUser;
      if (user) {
        await setDoc(doc(db, 'users', user.uid), {
          username: trimmedUsername,
          createdAt: serverTimestamp(),
        });
      }

      router.replace('/(tabs)');
    } catch (error: any) {
      setErrorMessage(getFirebaseErrorMessage(error.code));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (setter: (text: string) => void) => (text: string) => {
    setter(text);
    setErrorMessage(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.formCard}>
        <Text style={styles.title}>Hesap Oluştur</Text>
        <Text style={styles.subtitle}>Kitap incelemelerini paylaşmak için kayıt olun</Text>

        {errorMessage && (
          <View style={[styles.feedbackBox, styles.errorBox]}>
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={theme.colors.error}
              style={{ marginRight: 8 }}
            />
            <Text style={[styles.feedbackText, styles.errorText]}>{errorMessage}</Text>
          </View>
        )}

        <TextInput
          style={styles.input}
          placeholder="Kullanıcı Adı"
          placeholderTextColor={theme.colors.textLight}
          autoCapitalize="none"
          autoCorrect={false}
          value={username}
          onChangeText={handleChange(setUsername)}
        />
        <TextInput
          style={styles.input}
          placeholder="E-posta"
          placeholderTextColor={theme.colors.textLight}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={email}
          onChangeText={handleChange(setEmail)}
        />

        <View style={styles.passwordWrapper}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Şifre (En az 6 karakter)"
            placeholderTextColor={theme.colors.textLight}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={handleChange(setPassword)}
            onSubmitEditing={handleRegister}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={styles.eyeButton}
            onPress={() => setShowPassword((prev) => !prev)}
            accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={theme.colors.textLight}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.button, isSubmitting && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Kayıt Ol</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.replace('/(auth)/login')}
          style={styles.linkContainer}
        >
          <Text style={styles.linkText}>
            Zaten hesabınız var mı? <Text style={styles.linkBold}>Giriş Yap</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  formCard: {
    width: '100%',
    maxWidth: 420,
  },
  title: {
    fontSize: theme.typography.h1,
    fontWeight: 'bold',
    marginBottom: theme.spacing.s,
    textAlign: 'center',
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.s,
    marginBottom: theme.spacing.l,
    borderWidth: 1,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: theme.colors.error,
  },
  input: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    marginBottom: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
    fontSize: theme.typography.body,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.s,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.l,
  },
  passwordInput: {
    flex: 1,
    padding: theme.spacing.l,
    color: theme.colors.text,
    fontSize: theme.typography.body,
  },
  eyeButton: {
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.m,
  },
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    alignItems: 'center',
    marginTop: theme.spacing.s,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFF',
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
  linkContainer: {
    marginTop: theme.spacing.xl,
    alignItems: 'center',
  },
  linkText: {
    color: theme.colors.textLight,
    fontSize: theme.typography.body,
  },
  linkBold: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
});