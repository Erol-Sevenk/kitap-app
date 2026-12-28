import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { theme } from '../theme';

// Filtre çiplerini yatay kaydırılabilir bir şeritte gösterir
export default function FilterBar({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  scroll: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  content: {
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.m,
    alignItems: 'center',
    gap: theme.spacing.m,
  },
});
