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
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../../firebaseConfig';
import { useAuth } from '../../context/AuthContext';
import { theme } from '../../theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const { signIn } = useAuth();
  const router = useRouter();

  const getFirebaseErrorMessage = (errorCode: string) => {
    switch (errorCode) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'E-posta adresiniz veya şifreniz hatalı.';
      case 'auth/invalid-email':
        return 'Geçersiz bir e-posta adresi formatı girdiniz.';
      case 'auth/too-many-requests':
        return 'Çok fazla başarısız deneme. Lütfen biraz bekleyin.';
      case 'auth/network-request-failed':
        return 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edin.';
      default:
        return 'İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.';
    }
  };

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setFeedback({ type: 'error', message: 'Lütfen e-posta ve şifre alanlarını doldurun.' });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);
    try {
      await signIn(trimmedEmail, password);
      router.replace('/(tabs)');
    } catch (error: any) {
      setFeedback({
        type: 'error',
        message: getFirebaseErrorMessage(error.code),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFeedback({
        type: 'error',
        message: 'Şifre sıfırlama bağlantısı için önce e-posta adresinizi girin.',
      });
      return;
    }

    setFeedback(null);
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setFeedback({
        type: 'success',
        message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.',
      });
    } catch (error: any) {
      setFeedback({
        type: 'error',
        message: getFirebaseErrorMessage(error.code),
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.formCard}>
        <Text style={styles.title}>Hoş Geldiniz</Text>
        <Text style={styles.subtitle}>Kitap incelemelerine devam etmek için giriş yapın</Text>

        {feedback && (
          <View
            style={[
              styles.feedbackBox,
              feedback.type === 'error' ? styles.errorBox : styles.successBox,
            ]}
          >
            <Ionicons
              name={
                feedback.type === 'error'
                  ? 'alert-circle-outline'
                  : 'checkmark-circle-outline'
              }
              size={18}
              color={feedback.type === 'error' ? theme.colors.error : '#15803D'}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.feedbackText,
                feedback.type === 'error' ? styles.errorText : styles.successText,
              ]}
            >
              {feedback.message}
            </Text>
          </View>
        )}

        <TextInput
          style={styles.input}
          placeholder="E-posta"
          placeholderTextColor={theme.colors.textLight}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (feedback) setFeedback(null);
          }}
        />

        <View style={styles.passwordWrapper}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Şifre"
            placeholderTextColor={theme.colors.textLight}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (feedback) setFeedback(null);
            }}
            onSubmitEditing={handleLogin}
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
          style={styles.forgotButton}
          onPress={handleForgotPassword}
          disabled={isResetting || isSubmitting}
        >
          <Text style={styles.forgotText}>
            {isResetting ? 'Gönderiliyor...' : 'Şifremi Unuttum'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, isSubmitting && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Giriş Yap</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/(auth)/register')}
          style={styles.linkContainer}
        >
          <Text style={styles.linkText}>
            Hesabınız yok mu? <Text style={styles.linkBold}>Kayıt Ol</Text>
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
  successBox: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  errorText: {
    color: theme.colors.error,
  },
  successText: {
    color: '#15803D',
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
    marginBottom: theme.spacing.s,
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
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: theme.spacing.l,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primary,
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