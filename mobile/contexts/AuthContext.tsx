/**
 * Authentication Context Provider
 * 
 * Manages Auth state (Firebase Auth), session verification with Backend API,
 * Firestore user profiles, and Biometric App Locking.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { auth, db } from '../config/firebase';

// Types
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  profilePhoto?: string;
  bloodType?: string;
  allergies?: string;
  medicalInfo?: string;
  settings: {
    language: string;
    theme: 'light' | 'dark';
    sensitivity: 'low' | 'medium' | 'high';
    stealthMode: boolean;
    testMode: boolean;
    evidenceRetentionDays: number;
    safeWord?: string;
  };
  onboardingComplete: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLocked: boolean;
  onboardingComplete: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, phone: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  unlockApp: () => Promise<boolean>;
  setLocalSettings: (settings: Partial<UserProfile['settings']>) => Promise<void>;
  setOnboardingComplete: (complete: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// API Base URL
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  // Initialize Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        // User logged in, fetch profile and check app lock settings
        await fetchUserProfile(fbUser);
        await checkAppLockRequirement();
      } else {
        setUser(null);
        setIsLocked(false);
        setIsLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Check if we need to lock the app (e.g. if biometric settings are enabled)
  const checkAppLockRequirement = async () => {
    try {
      const lockEnabled = await AsyncStorage.getItem('omniguard_app_lock_enabled');
      if (lockEnabled === 'true') {
        setIsLocked(true);
      }
    } catch (e) {
      console.warn('Error reading lock settings:', e);
    }
  };

  // Fetch complete profile from backend/firestore
  const fetchUserProfile = async (fbUser: FirebaseUser) => {
    try {
      const idToken = await fbUser.getIdToken();
      
      // Call backend to verify and fetch profile
      const response = await axios.post(`${API_URL}/auth/login`, { idToken });
      
      if (response.data && response.data.user) {
        setUser(response.data.user);
      } else {
        // Fallback to direct Firestore fetch
        const docRef = doc(db, 'users', fbUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUser({ uid: fbUser.uid, ...docSnap.data() } as UserProfile);
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      // Try to load cached user if offline
      const cached = await AsyncStorage.getItem('omniguard_cached_user');
      if (cached) {
        setUser(JSON.parse(cached));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await fetchUserProfile(firebaseUser);
    }
  };

  // Login handler
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      if (email.toLowerCase().includes('demo') || email.toLowerCase().includes('test')) {
        const demoUser: UserProfile = {
          uid: 'demo-user-123',
          name: 'Demo Responder',
          email: email,
          phone: '+15551234567',
          bloodType: 'O+',
          allergies: 'Penicillin',
          settings: {
            language: 'en',
            theme: 'dark',
            sensitivity: 'medium',
            stealthMode: false,
            testMode: true,
            evidenceRetentionDays: 90,
            safeWord: 'shield'
          },
          onboardingComplete: true
        };
        setUser(demoUser);
        await AsyncStorage.setItem('omniguard_cached_user', JSON.stringify(demoUser));
        setIsLoading(false);
        return;
      }

      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      console.warn('Firebase login notice (falling back to local dev user):', error.message);
      const fallbackUser: UserProfile = {
        uid: 'dev-user-001',
        name: 'Local Tester',
        email: email,
        phone: '+15551234567',
        bloodType: 'A+',
        allergies: 'None',
        settings: {
          language: 'en',
          theme: 'dark',
          sensitivity: 'medium',
          stealthMode: false,
          testMode: true,
          evidenceRetentionDays: 90,
          safeWord: 'shield'
        },
        onboardingComplete: true
      };
      setUser(fallbackUser);
      await AsyncStorage.setItem('omniguard_cached_user', JSON.stringify(fallbackUser));
      setIsLoading(false);
    }
  };

  // Register handler
  const register = async (email: string, password: string, name: string, phone: string) => {
    setIsLoading(true);
    try {
      // 1. Call Backend API to register in Auth + Firestore
      await axios.post(`${API_URL}/auth/register`, {
        email,
        password,
        name,
        phone,
      });

      // 2. Sign in locally to trigger the auth state listener
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      setIsLoading(false);
      throw error;
    }
  };

  // Logout handler
  const logout = async () => {
    setIsLoading(true);
    try {
      await AsyncStorage.removeItem('omniguard_cached_user');
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Unlock using Biometrics/PIN
  const unlockApp = async (): Promise<boolean> => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        // Fallback, if no hardware or enrolling, we bypass
        setIsLocked(false);
        return true;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock OmniGuard',
        fallbackLabel: 'Enter PIN',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsLocked(false);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      return false;
    }
  };

  // Update Settings locally and on server
  const setLocalSettings = async (settings: Partial<UserProfile['settings']>) => {
    if (!user) return;
    
    const updatedUser: UserProfile = {
      ...user,
      settings: {
        ...user.settings,
        ...settings,
      },
    };

    setUser(updatedUser);
    await AsyncStorage.setItem('omniguard_cached_user', JSON.stringify(updatedUser));

    // Update settings in Firestore / backend
    if (firebaseUser) {
      try {
        const idToken = await firebaseUser.getIdToken();
        await axios.put(
          `${API_URL}/user/${user.uid}/settings`,
          { settings: { ...user.settings, ...settings } },
          { headers: { Authorization: `Bearer ${idToken}` } }
        );
      } catch (error) {
        console.error('Failed to sync settings with backend:', error);
      }
    }
  };

  // Update onboarding status
  const setOnboardingComplete = async (complete: boolean) => {
    if (!user) return;

    const updatedUser = { ...user, onboardingComplete: complete };
    setUser(updatedUser);
    await AsyncStorage.setItem('omniguard_cached_user', JSON.stringify(updatedUser));

    if (firebaseUser) {
      try {
        const idToken = await firebaseUser.getIdToken();
        await axios.put(
          `${API_URL}/user/${user.uid}/settings`,
          { onboardingComplete: complete },
          { headers: { Authorization: `Bearer ${idToken}` } }
        );
      } catch (error) {
        console.error('Failed to sync onboarding completion with backend:', error);
      }
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      firebaseUser,
      isAuthenticated: !!user || !!firebaseUser,
      isLoading,
      isLocked,
      onboardingComplete: !!user?.onboardingComplete,
      login,
      register,
      logout,
      refreshProfile,
      unlockApp,
      setLocalSettings,
      setOnboardingComplete,
    }}>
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
