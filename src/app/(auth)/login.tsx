import { theme } from '../../theme';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  // Firebase hatalarını Türkçeleştirme
  const getFirebaseErrorMessage = (errorCode: string) => {
    switch (errorCode) {
      case 'auth/invalid-credential': return 'E-posta adresiniz veya şifreniz hatalı.';
      case 'auth/invalid-email': return 'Geçersiz bir e-posta adresi formatı girdiniz.';
      case 'auth/too-many-requests': return 'Çok fazla başarısız deneme. Lütfen biraz bekleyin.';
      default: return 'Giriş yaparken bir hata oluştu. Lütfen tekrar deneyin.';
    }
  };

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
    
    setIsSubmitting(true);
    try {
      await signIn(email, password);
      // Başarılı olursa (tabs) grubuna (Ana sayfa) yönlendiriyoruz
      router.replace('/(tabs)'); 
    } catch (error: any) {
      Alert.alert('Giriş Başarısız', getFirebaseErrorMessage(error.code));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hoş Geldiniz</Text>
      
      <TextInput 
        style={styles.input} 
        placeholder="E-posta" 
        autoCapitalize="none"
        keyboardType="email-address"
        value={email} 
        onChangeText={setEmail} 
      />
      <TextInput 
        style={styles.input} 
        placeholder="Şifre" 
        secureTextEntry 
        value={password} 
        onChangeText={setPassword} 
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={isSubmitting}>
        {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Giriş Yap</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/(auth)/register')} style={styles.linkContainer}>
        <Text style={styles.linkText}>Hesabınız yok mu? <Text style={styles.linkBold}>Kayıt Ol</Text></Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    padding: theme.spacing.xl, 
    backgroundColor: theme.colors.background // Figma'daki sıcak arka plan!
  },
  title: { 
    fontSize: theme.typography.h1, 
    fontWeight: 'bold', 
    marginBottom: theme.spacing.xl, 
    textAlign: 'center', 
    color: theme.colors.text // Figma'daki koyu metin rengi!
  },
  input: { 
    backgroundColor: theme.colors.surface, 
    padding: theme.spacing.l, 
    borderRadius: theme.borderRadius.s, 
    marginBottom: theme.spacing.l, 
    borderWidth: 1, 
    borderColor: theme.colors.border // Figma'daki kenarlık rengi
  },
  button: { 
    backgroundColor: theme.colors.primary, // Figma'daki ana lacivert butonun!
    padding: theme.spacing.l, 
    borderRadius: theme.borderRadius.s, 
    alignItems: 'center', 
    marginTop: theme.spacing.s 
  },
  buttonText: { 
    color: '#FFF', 
    fontSize: theme.typography.body, 
    fontWeight: 'bold' 
  },
  linkContainer: { 
    marginTop: theme.spacing.xl, 
    alignItems: 'center' 
  },
  linkText: { 
    color: theme.colors.textLight, 
    fontSize: theme.typography.body 
  },
  linkBold: { 
    color: theme.colors.primary, 
    fontWeight: 'bold' 
  }
});