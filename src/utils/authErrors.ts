const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'E-posta adresiniz veya şifreniz hatalı.',
  'auth/wrong-password': 'E-posta adresiniz veya şifreniz hatalı.',
  'auth/user-not-found': 'E-posta adresiniz veya şifreniz hatalı.',
  'auth/invalid-email': 'Geçersiz bir e-posta adresi formatı girdiniz.',
  'auth/email-already-in-use': 'Bu e-posta adresi başka bir hesaba bağlı.',
  'auth/weak-password': 'Şifreniz çok zayıf. En az 6 karakter olmalı.',
  'auth/too-many-requests': 'Çok fazla başarısız deneme. Lütfen biraz bekleyin.',
  'auth/network-request-failed': 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edin.',
};

export const getAuthErrorMessage = (code: string) =>
  AUTH_ERRORS[code] ?? 'İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.';
