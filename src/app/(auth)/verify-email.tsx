import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import AuthForm, { Feedback } from '../../components/AuthForm';
import { getAuthErrorMessage } from '../../utils/authErrors';
import { theme } from '../../theme';

export default function VerifyEmailScreen() {
  const [isChecking, setIsChecking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const { user, checkVerification, resendVerification, logout } = useAuth();

  const handleCheck = async () => {
    setFeedback(null);
    setIsChecking(true);
    try {
      // Doğrulandıysa ana sayfaya yönlendirmeyi app/_layout.tsx yapar
      const verified = await checkVerification();
      if (!verified) {
        setFeedback({
          type: 'error',
          message: 'E-posta adresiniz henüz doğrulanmadı. Önce e-postadaki bağlantıya tıklayın.',
        });
      }
    } catch (error: any) {
      setFeedback({ type: 'error', message: getAuthErrorMessage(error.code) });
    } finally {
      setIsChecking(false);
    }
  };

  const handleResend = async () => {
    setFeedback(null);
    setIsSending(true);
    try {
      await resendVerification();
      setFeedback({ type: 'success', message: 'Doğrulama bağlantısı gönderildi.' });
    } catch (error: any) {
      setFeedback({ type: 'error', message: getAuthErrorMessage(error.code) });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AuthForm
      title="E-postanızı Doğrulayın"
      subtitle={`Devam etmek için ${user?.email ?? ''} adresine gelen bağlantıya tıklayın. E-postayı göremiyorsanız spam klasörüne bakın veya yeniden gönderin.`}
      feedback={feedback}
      submitText="Doğruladım, Devam Et"
      isSubmitting={isChecking}
      onSubmit={handleCheck}
      linkQuestion="Bu hesap sizin değil mi?"
      linkText="Çıkış Yap"
      onLinkPress={logout}
    >
      <TouchableOpacity
        style={styles.resendButton}
        onPress={handleResend}
        disabled={isSending || isChecking}
      >
        <Text style={styles.resendText}>
          {isSending ? 'Gönderiliyor...' : 'Bağlantıyı Yeniden Gönder'}
        </Text>
      </TouchableOpacity>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  resendButton: { alignSelf: 'center', marginBottom: theme.spacing.l },
  resendText: { fontSize: 13, fontWeight: '600', color: theme.colors.primary },
});
