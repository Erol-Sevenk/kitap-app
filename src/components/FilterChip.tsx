import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

interface FilterChipProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

// icon verilirse değer değiştiren çip (dil, sıralama), verilmezse seçilebilir filtre çipi olur
export default function FilterChip({ label, onPress, selected = false, icon }: FilterChipProps) {
  return (
    <TouchableOpacity
      style={[styles.chip, icon && styles.toggleChip, selected && styles.selectedChip]}
      onPress={onPress}
    >
      {icon && <Ionicons name={icon} size={14} color={theme.colors.primary} />}
      <Text style={[styles.text, icon && styles.toggleText, selected && styles.selectedText]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.s,
    paddingHorizontal: theme.spacing.l,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  toggleChip: { borderColor: theme.colors.primary },
  selectedChip: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  text: { fontSize: 13, fontWeight: '600', color: theme.colors.textLight },
  toggleText: { color: theme.colors.primary },
  selectedText: { color: '#FFF' },
});
