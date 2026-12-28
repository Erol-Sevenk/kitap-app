import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

export interface Feedback {
  type: 'error' | 'success';
  message: string;
}

interface AuthFormProps {
  title: string;
  subtitle: string;
  feedback: Feedback | null;
  submitText: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  linkQuestion: string;
  linkText: string;
  onLinkPress: () => void;
  children: React.ReactNode;
}

const SUCCESS_COLOR = '#15803D';

// Giriş ve kayıt ekranlarının ortak iskeleti; giriş alanları children olarak verilir
export default function AuthForm({
  title,
  subtitle,
  feedback,
  submitText,
  isSubmitting,
  onSubmit,
  linkQuestion,
  linkText,
  onLinkPress,
  children,
}: AuthFormProps) {
  const isError = feedback?.type === 'error';
  const feedbackColor = isError ? theme.colors.error : SUCCESS_COLOR;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.form}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {feedback && (
          <View style={[styles.feedbackBox, isError ? styles.errorBox : styles.successBox]}>
            <Ionicons
              name={isError ? 'alert-circle-outline' : 'checkmark-circle-outline'}
              size={18}
              color={feedbackColor}
            />
            <Text style={[styles.feedbackText, { color: feedbackColor }]}>{feedback.message}</Text>
          </View>
        )}

        {children}

        <TouchableOpacity
          style={[styles.button, isSubmitting && styles.buttonDisabled]}
          onPress={onSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>{submitText}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={onLinkPress} style={styles.link}>
          <Text style={styles.linkText}>
            {linkQuestion} <Text style={styles.linkBold}>{linkText}</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  form: { width: '100%', maxWidth: 420 },
  title: {
    fontSize: theme.typography.h1,
    fontWeight: 'bold',
    marginBottom: theme.spacing.s,
    textAlign: 'center',
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    padding: theme.spacing.m,
    borderRadius: theme.borderRadius.s,
    marginBottom: theme.spacing.l,
    borderWidth: 1,
  },
  errorBox: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  successBox: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  feedbackText: { flex: 1, fontSize: 13, lineHeight: 18 },
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
  link: { marginTop: theme.spacing.xl, alignItems: 'center' },
  linkText: { color: theme.colors.textLight, fontSize: theme.typography.body },
  linkBold: { color: theme.colors.primary, fontWeight: 'bold' },
});
