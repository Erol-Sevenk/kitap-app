import { Alert, Platform } from 'react-native';

// react-native-web'de Alert.alert hiçbir şey göstermez; bu yüzden web'de
// tarayıcının kendi pencereleri kullanılır.

export const showMessage = (title: string, message: string) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText: string;
  onConfirm: () => void;
}

export const confirmAction = ({ title, message, confirmText, onConfirm }: ConfirmOptions) => {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'İptal', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
};
