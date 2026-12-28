import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

interface BookCoverProps {
  uri?: string | null;
  width?: number;
}

// Kapak yoksa veya görsel yüklenemezse kitap ikonu gösterir.
export default function BookCover({ uri, width = 50 }: BookCoverProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const size = { width, height: width * 1.5 };

  if (!uri || failedUri === uri) {
    return (
      <View style={[styles.cover, styles.placeholder, size]}>
        <Ionicons name="book" size={width * 0.4} color={theme.colors.textLight} />
      </View>
    );
  }

  return (
    <Image source={{ uri }} style={[styles.cover, size]} onError={() => setFailedUri(uri)} />
  );
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: theme.borderRadius.s,
    backgroundColor: theme.colors.border,
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
