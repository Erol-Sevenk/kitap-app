import { Redirect } from 'expo-router';

export default function StartPage() {
  // Uygulama açılır açılmaz trafiği (tabs) klasörüne yönlendir
  return <Redirect href="/(tabs)" />;
}