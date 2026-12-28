import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { theme } from '../theme';

function RootLayoutNav() {
  const { user, isVerified, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Giriş yapmamış kullanıcıyı giriş ekranına, e-postasını doğrulamamış olanı
  // doğrulama ekranına, diğerlerini ana sayfaya yönlendirir
  useEffect(() => {
    if (isLoading) return;

    const [group, screen] = segments as string[];
    const inAuthGroup = group === '(auth)';
    const onVerifyScreen = inAuthGroup && screen === 'verify-email';

    if (!user) {
      if (!inAuthGroup || onVerifyScreen) router.replace('/(auth)/login');
    } else if (!isVerified) {
      if (!onVerifyScreen) router.replace('/(auth)/verify-email');
    } else if (inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, isVerified, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerBackTitle: 'Geri',
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/register" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/verify-email" options={{ headerShown: false }} />
      <Stack.Screen name="book/[id]" options={{ title: 'Kitap Detayı' }} />
      <Stack.Screen name="edit-profile" options={{ title: 'Profili Düzenle' }} />
      <Stack.Screen name="write-review" options={{ title: 'İnceleme Yaz' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootLayoutNav />
    </AuthProvider>
  );
}
