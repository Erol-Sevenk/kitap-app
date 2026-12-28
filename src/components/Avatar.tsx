import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

// Firestore'da yalnızca anahtar (ör. "rocket") saklanır
export const AVATARS: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  book: { icon: 'book', color: '#B45309' },
  rocket: { icon: 'rocket', color: '#7C3AED' },
  cafe: { icon: 'cafe', color: '#92400E' },
  leaf: { icon: 'leaf', color: '#15803D' },
  moon: { icon: 'moon', color: '#1D4ED8' },
  flame: { icon: 'flame', color: '#C2410C' },
  paw: { icon: 'paw', color: '#0F766E' },
  music: { icon: 'musical-notes', color: '#BE185D' },
};

interface AvatarProps {
  avatar?: string | null;
  username: string;
  size: number;
}

// Avatar seçilmemişse kullanıcı adının baş harfini gösterir
export default function Avatar({ avatar, username, size }: AvatarProps) {
  const selected = avatar ? AVATARS[avatar] : undefined;

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: selected?.color ?? theme.colors.primary,
        },
      ]}
    >
      {selected ? (
        <Ionicons name={selected.icon} size={size * 0.5} color="#FFF" />
      ) : (
        <Text style={[styles.letter, { fontSize: size * 0.42 }]}>
          {username.charAt(0).toLocaleUpperCase('tr-TR')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { justifyContent: 'center', alignItems: 'center' },
  letter: { color: '#FFF', fontWeight: 'bold' },
});
