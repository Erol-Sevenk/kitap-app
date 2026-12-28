import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { updateProfile } from '../api/profile';
import { useAuth } from '../context/AuthContext';
import Avatar, { AVATARS } from '../components/Avatar';
import FormInput from '../components/FormInput';
import { MAX_USERNAME_LENGTH } from '../types/user';
import { showMessage } from '../utils/dialogs';
import { theme } from '../theme';

// null: avatar yerine baş harf kullanılır
const AVATAR_OPTIONS = [null, ...Object.keys(AVATARS)];

export default function EditProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  // Mevcut bilgiler profil ekranından gelir
  const params = useLocalSearchParams<{ username: string; avatar?: string }>();

  const [username, setUsername] = useState(params.username ?? '');
  const [avatar, setAvatar] = useState<string | null>(params.avatar || null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    if (!username.trim()) {
      showMessage('Eksik Bilgi', 'Kullanıcı adı boş olamaz.');
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile(user.uid, username.trim(), avatar);
      router.back();
    } catch (error) {
      console.error('Profil güncellenirken hata:', error);
      showMessage('Hata', 'Profil güncellenemedi. Bağlantınızı kontrol edin.');
      setIsSaving(false);
    }
  };

  // Sayfa profil ekranından açılmadıysa mevcut bilgiler yoktur
  if (!params.username) return <Redirect href="/(tabs)/profile" />;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.preview}>
        <Avatar avatar={avatar} username={username} size={88} />
      </View>

      <Text style={styles.label}>Avatar</Text>
      <View style={styles.avatarGrid}>
        {AVATAR_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option ?? 'letter'}
            style={[styles.avatarOption, avatar === option && styles.avatarSelected]}
            onPress={() => setAvatar(option)}
            accessibilityLabel={option ? `Avatar: ${option}` : 'Avatar: baş harf'}
          >
            <Avatar avatar={option} username={username} size={48} />
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Kullanıcı Adı</Text>
      <FormInput
        placeholder="Kullanıcı Adı"
        value={username}
        onChangeText={setUsername}
        maxLength={MAX_USERNAME_LENGTH}
      />

      <TouchableOpacity
        style={[styles.button, isSaving && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>Kaydet</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    padding: theme.spacing.xl,
  },
  preview: { alignItems: 'center', marginBottom: theme.spacing.l },
  label: {
    fontSize: theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.m,
    marginBottom: theme.spacing.xl,
  },
  avatarOption: {
    padding: theme.spacing.s,
    borderRadius: theme.borderRadius.round,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  avatarSelected: { borderColor: theme.colors.primary },
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.l,
    borderRadius: theme.borderRadius.s,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#FFF', fontSize: theme.typography.body, fontWeight: 'bold' },
});
