import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  sendPasswordResetEmail, 
  confirmPasswordReset,
  User as FirebaseUser 
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { getFirebaseErrorMessage } from '../lib/authErrors';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    emailOrId: string,
    password: string,
    selectedRole?: 'student' | 'admin',
    name?: string,
    otpCode?: string
  ) => Promise<{ success: boolean; error?: string }>;
  register: (userData: {
    name: string;
    studentId: string;
    email: string;
    phone: string;
    department: string;
    year: string;
    password: string;
    verificationCode?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  confirmResetWithCode: (oobCode: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: User) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'civicmind_token';
const USER_KEY = 'civicmind_user';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(USER_KEY) || localStorage.getItem('civicresolve_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem('civicresolve_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Subscribe to real Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentFbUser) => {
      setFirebaseUser(currentFbUser);

      if (currentFbUser) {
        try {
          const idToken = await currentFbUser.getIdToken();
          setToken(idToken);
          localStorage.setItem(TOKEN_KEY, idToken);

          // Verify or sync profile with backend session
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${idToken}` },
          });

          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          } else if (!user) {
            // Fallback profile from Firebase Auth User
            const fallbackUser: User = {
              id: currentFbUser.uid,
              name: currentFbUser.displayName || currentFbUser.email?.split('@')[0] || 'Campus User',
              email: currentFbUser.email || '',
              phone: currentFbUser.phoneNumber || '',
              department: 'General',
              role: 'student',
              createdAt: new Date().toISOString(),
            };
            setUser(fallbackUser);
            localStorage.setItem(USER_KEY, JSON.stringify(fallbackUser));
          }
        } catch (err) {
          console.warn('Error fetching user profile for Firebase user:', err);
        } finally {
          setIsLoading(false);
        }
      } else {
        // Fallback: check stored custom session token if Firebase user is not active yet
        const storedToken = localStorage.getItem(TOKEN_KEY);
        if (storedToken) {
          try {
            const res = await fetch('/api/auth/me', {
              headers: { Authorization: `Bearer ${storedToken}` },
            });
            if (res.ok) {
              const data = await res.json();
              setUser(data.user);
              localStorage.setItem(USER_KEY, JSON.stringify(data.user));
            } else {
              localStorage.removeItem(TOKEN_KEY);
              localStorage.removeItem(USER_KEY);
              setUser(null);
              setToken(null);
            }
          } catch {
            setUser(null);
          }
        } else {
          setUser(null);
          setToken(null);
        }
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (
    emailOrId: string,
    password: string,
    selectedRole: 'student' | 'admin' = 'student',
    name?: string,
    otpCode?: string
  ) => {
    const trimmedInput = emailOrId.trim();

    // 1. Attempt Real Firebase Email/Password Sign-In if input is an email address
    if (trimmedInput.includes('@')) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, trimmedInput, password);
        const fbToken = await userCredential.user.getIdToken();
        setToken(fbToken);
        localStorage.setItem(TOKEN_KEY, fbToken);

        // Fetch application user metadata & role
        const profileRes = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${fbToken}` },
        });

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          setUser(profileData.user);
          localStorage.setItem(USER_KEY, JSON.stringify(profileData.user));
          return { success: true };
        }
      } catch (fbErr: any) {
        // If Firebase error is invalid credentials or user not found, also attempt backend auth
        // before giving up, so existing campus seeded users or roll-numbers authenticate smoothly.
        if (fbErr.code !== 'auth/user-not-found' && fbErr.code !== 'auth/invalid-credential') {
          console.warn('Firebase login notice:', fbErr.code, fbErr.message);
        }
      }
    }

    // 2. Authenticate through backend login endpoint (supports Student Roll Numbers & synced accounts)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrId: trimmedInput, password, selectedRole, name, otpCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Invalid credentials. Please verify your details.' };
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: getFirebaseErrorMessage(err) };
    }
  };

  const register = async (userData: {
    name: string;
    studentId: string;
    email: string;
    phone: string;
    department: string;
    year: string;
    password: string;
    verificationCode?: string;
  }) => {
    try {
      // Create Firebase Auth user
      try {
        await createUserWithEmailAndPassword(auth, userData.email.trim(), userData.password);
      } catch (fbErr: any) {
        // If email already in use in Firebase, proceed to sync with database
        if (fbErr.code !== 'auth/email-already-in-use') {
          console.warn('Firebase registration notice:', fbErr.code, fbErr.message);
        }
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed' };
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: getFirebaseErrorMessage(err) };
    }
  };

  const sendPasswordReset = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch (err: any) {
      console.warn('Firebase sendPasswordResetEmail error:', err);
      return { success: false, error: getFirebaseErrorMessage(err) };
    }
  };

  const confirmResetWithCode = async (oobCode: string, newPassword: string) => {
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      return { success: true };
    } catch (err: any) {
      console.warn('Firebase confirmPasswordReset error:', err);
      return { success: false, error: getFirebaseErrorMessage(err) };
    }
  };

  const logout = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn('Firebase signout error:', err);
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setToken(null);
    setFirebaseUser(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
  };

  const refreshProfile = async () => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) return;

    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${storedToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      }
    } catch (err) {
      console.error('Error refreshing profile:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        sendPasswordReset,
        confirmResetWithCode,
        logout,
        updateUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

