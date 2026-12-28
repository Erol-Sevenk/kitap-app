import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import AuthForm, { Feedback } from '../../components/AuthForm';
import FormInput from '../../components/FormInput';
import PasswordInput from '../../components/PasswordInput';
import { MAX_USERNAME_LENGTH } from '../../types/user';
import { getAuthErrorMessage } from '../../utils/authErrors';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const { signUp } = useAuth();
  const router = useRouter();

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password) {
      setFeedback({ type: 'error', message: 'Lütfen tüm alanları doldurun.' });
      return;
    }

    setFeedback(null);
    setIsSubmitting(true);
    try {
      // Başarılı kayıtta ana sayfaya yönlendirmeyi app/_layout.tsx yapar
      await signUp(username.trim(), email.trim(), password);
    } catch (error: any) {
      setFeedback({ type: 'error', message: getAuthErrorMessage(error.code) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthForm
      title="Hesap Oluştur"
      subtitle="Kitap incelemelerini paylaşmak için kayıt olun"
      feedback={feedback}
      submitText="Kayıt Ol"
      isSubmitting={isSubmitting}
      onSubmit={handleRegister}
      linkQuestion="Zaten hesabınız var mı?"
      linkText="Giriş Yap"
      onLinkPress={() => router.replace('/(auth)/login')}
    >
      <FormInput
        placeholder="Kullanıcı Adı"
        value={username}
        onChangeText={setUsername}
        maxLength={MAX_USERNAME_LENGTH}
      />
      <FormInput
        placeholder="E-posta"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <PasswordInput
        placeholder="Şifre (En az 6 karakter)"
        value={password}
        onChangeText={setPassword}
        onSubmit={handleRegister}
      />
    </AuthForm>
  );
}
