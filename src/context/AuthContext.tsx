import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';

interface AuthContextType {
  user: User | null;
  isVerified: boolean; // Kullanıcı e-posta adresini doğruladı mı?
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (username: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  checkVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Uygulama açıldığında ve her giriş/çıkışta tetiklenir
  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setIsVerified(currentUser?.emailVerified ?? false);
        setIsLoading(false);
      }),
    [],
  );

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  // Hesabı açar, kullanıcı adını users/{uid} dokümanına kaydeder ve doğrulama e-postası gönderir
  const signUp = async (username: string, email: string, password: string) => {
    const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, 'users', newUser.uid), { username, createdAt: serverTimestamp() });
    await sendEmailVerification(newUser);
  };

  const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);

  const resendVerification = async () => {
    if (user) await sendEmailVerification(user);
  };

  // Kullanıcı e-postadaki bağlantıya tıkladıktan sonra güncel durumu sunucudan alır
  const checkVerification = async () => {
    if (!user) return false;
    await user.reload();
    if (user.emailVerified) {
      // Firestore kurallarının doğrulamayı görmesi için oturum anahtarı yenilenir
      await user.getIdToken(true);
      setIsVerified(true);
    }
    return user.emailVerified;
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider
      value={{
        user,
        isVerified,
        isLoading,
        signIn,
        signUp,
        resetPassword,
        resendVerification,
        checkVerification,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır');
  return context;
};
