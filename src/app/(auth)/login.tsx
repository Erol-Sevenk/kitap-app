import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import AuthForm, { Feedback } from '../../components/AuthForm';
import FormInput from '../../components/FormInput';
import PasswordInput from '../../components/PasswordInput';
import { getAuthErrorMessage } from '../../utils/authErrors';
import { theme } from '../../theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const { signIn, resetPassword } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setFeedback({ type: 'error', message: 'Lütfen e-posta ve şifre alanlarını doldurun.' });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);
    try {
      // Başarılı girişte ana sayfaya yönlendirmeyi app/_layout.tsx yapar
      await signIn(email.trim(), password);
    } catch (error: any) {
      setFeedback({ type: 'error', message: getAuthErrorMessage(error.code) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setFeedback({
        type: 'error',
        message: 'Şifre sıfırlama bağlantısı için önce e-posta adresinizi girin.',
      });
      return;
    }

    setFeedback(null);
    setIsResetting(true);
    try {
      await resetPassword(email.trim());
      setFeedback({
        type: 'success',
        message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.',
      });
    } catch (error: any) {
      setFeedback({ type: 'error', message: getAuthErrorMessage(error.code) });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <AuthForm
      title="Hoş Geldiniz"
      subtitle="Kitap incelemelerine devam etmek için giriş yapın"
      feedback={feedback}
      submitText="Giriş Yap"
      isSubmitting={isSubmitting}
      onSubmit={handleLogin}
      linkQuestion="Hesabınız yok mu?"
      linkText="Kayıt Ol"
      onLinkPress={() => router.push('/(auth)/register')}
    >
      <FormInput
        placeholder="E-posta"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <PasswordInput
        placeholder="Şifre"
        value={password}
        onChangeText={setPassword}
        onSubmit={handleLogin}
      />
      <TouchableOpacity
        style={styles.forgotButton}
        onPress={handleForgotPassword}
        disabled={isResetting || isSubmitting}
      >
        <Text style={styles.forgotText}>{isResetting ? 'Gönderiliyor...' : 'Şifremi Unuttum'}</Text>
      </TouchableOpacity>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  forgotButton: { alignSelf: 'flex-end', marginBottom: theme.spacing.l },
  forgotText: { fontSize: 13, fontWeight: '600', color: theme.colors.primary },
});
