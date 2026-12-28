import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

interface StateMessageProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  isError?: boolean;
  buttonText?: string;
  onButtonPress?: () => void;
}

// Boş liste, sonuç yok ve hata durumlarında gösterilen ortak görünüm
export default function StateMessage({
  icon,
  title,
  message,
  isError = false,
  buttonText,
  onButtonPress,
}: StateMessageProps) {
  return (
    <View style={styles.container}>
      <Ionicons
        name={icon}
        size={44}
        color={isError ? theme.colors.error : theme.colors.textLight}
      />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {buttonText && (
        <TouchableOpacity style={styles.button} onPress={onButtonPress}>
          <Text style={styles.buttonText}>{buttonText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: 400,
    padding: theme.spacing.xl,
  },
  title: {
    fontSize: theme.typography.h2,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: theme.spacing.m,
    marginBottom: theme.spacing.s,
    textAlign: 'center',
  },
  message: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.l,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.s,
    marginTop: theme.spacing.xl,
  },
  buttonText: {
    color: '#FFF',
    fontSize: theme.typography.body,
    fontWeight: 'bold',
  },
});
