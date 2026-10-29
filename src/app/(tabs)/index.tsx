import { theme } from '../../theme';
import { View, Text, StyleSheet } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text>Ana Sayfa Akışı Buraya Gelecek</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  title: { fontSize: theme.typography.h1, fontWeight: 'bold', color: theme.colors.text }
});