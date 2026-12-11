import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../services/firebase";
import {
  SUBSCRIPTION_TIERS,
  canAccessContent,
  createDefaultProfile,
  isSubscriptionActive,
} from "../services/accessService";

const STORAGE_KEY = "tringlis_auth_session_v1";
const AuthContext = createContext(null);

function loadLocalSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.profile) return null;
    return {
      isAuthenticated: Boolean(parsed.isAuthenticated),
      profile: {
        ...createDefaultProfile(),
        ...parsed.profile,
      },
    };
  } catch {
    return null;
  }
}

function normalizeProfileData(data = {}, fallback = {}) {
  const base = createDefaultProfile(fallback);
  return {
    ...base,
    ...data,
    uid: data.uid || fallback.uid || base.uid,
    email: data.email || fallback.email || base.email,
    displayName: data.displayName || fallback.displayName || base.displayName,
    subscriptionStatus:
      data.subscriptionStatus === SUBSCRIPTION_TIERS.SUBSCRIPTION
        ? SUBSCRIPTION_TIERS.SUBSCRIPTION
        : SUBSCRIPTION_TIERS.FREE,
    xp: Number(data.xp) || 0,
    streakCount: Number(data.streakCount) || 1,
    completedLessons: Array.isArray(data.completedLessons) ? data.completedLessons : [],
    masteryByTopic:
      data.masteryByTopic && typeof data.masteryByTopic === "object"
        ? data.masteryByTopic
        : {},
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    return (
      loadLocalSession() || {
        isAuthenticated: false,
        profile: createDefaultProfile(),
      }
    );
  });
  const [loadingAuth, setLoadingAuth] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Abaikan jika penyimpanan lokal diblokir
      }
      setLoadingAuth(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setSession((prev) => ({
          isAuthenticated: false,
          profile: createDefaultProfile({
            subscriptionStatus: prev.profile.subscriptionStatus,
          }),
        }));
        setLoadingAuth(false);
        return;
      }

      try {
        const userRef = doc(db, "users", fbUser.uid);
        const snap = await getDoc(userRef);
        const fallbackData = {
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName: fbUser.displayName || fbUser.email?.split("@")[0] || "Pelajar TRINGLIS",
        };

        let mergedProfile;
        if (snap.exists()) {
          mergedProfile = normalizeProfileData(snap.data(), fallbackData);
        } else {
          mergedProfile = normalizeProfileData({}, fallbackData);
          await setDoc(
            userRef,
            {
              ...mergedProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }

        setSession({
          isAuthenticated: true,
          profile: mergedProfile,
        });
      } catch {
        setSession({
          isAuthenticated: true,
          profile: normalizeProfileData({}, {
            uid: fbUser.uid,
            email: fbUser.email || "",
            displayName: fbUser.displayName || "Pelajar TRINGLIS",
          }),
        });
      } finally {
        setLoadingAuth(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const persistProfileToFirestore = async (nextProfile) => {
    if (!isFirebaseConfigured || !db || !nextProfile?.uid) return;
    if (nextProfile.uid === "guest-local" || nextProfile.uid.startsWith("user-")) return;

    const userRef = doc(db, "users", nextProfile.uid);
    await setDoc(
      userRef,
      {
        uid: nextProfile.uid,
        email: nextProfile.email,
        displayName: nextProfile.displayName,
        subscriptionStatus: nextProfile.subscriptionStatus,
        subscriptionExpiresAt: nextProfile.subscriptionExpiresAt ?? null,
        xp: nextProfile.xp,
        streakCount: nextProfile.streakCount,
        lastActiveDate: nextProfile.lastActiveDate,
        completedLessons: nextProfile.completedLessons,
        masteryByTopic: nextProfile.masteryByTopic,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  };

  // Mendukung login email/password di Firebase Auth dan mode demo lokal bila Firebase belum dikonfigurasi
  const loginWithEmail = async ({ email, password, displayName, subscriptionStatus }) => {
    const cleanEmail = (email || "").trim();
    if (!cleanEmail) {
      throw new Error("Alamat email wajib diisi.");
    }

    if (!isFirebaseConfigured || !auth) {
      const fallbackName = cleanEmail.split("@")[0] || "Pelajar TRINGLIS";
      const nextProfile = normalizeProfileData(
        {
          email: cleanEmail,
          displayName: (displayName || fallbackName).trim(),
          subscriptionStatus: subscriptionStatus || session.profile.subscriptionStatus,
        },
        {
          uid: `user-${btoa(cleanEmail).replace(/=/g, "").slice(0, 12)}`,
        }
      );
      setSession({ isAuthenticated: true, profile: nextProfile });
      return nextProfile;
    }

    if (!password) {
      throw new Error("Kata sandi wajib diisi untuk masuk ke Firebase Auth.");
    }

    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    if (displayName && displayName.trim() && cred.user.displayName !== displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    return cred.user;
  };

  const registerWithEmail = async ({ email, password, displayName }) => {
    const cleanEmail = (email || "").trim();
    if (!cleanEmail || !password) {
      throw new Error("Email dan kata sandi wajib diisi untuk mendaftar.");
    }

    if (!isFirebaseConfigured || !auth) {
      return loginWithEmail({ email: cleanEmail, password, displayName });
    }

    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const cleanName = (displayName || cleanEmail.split("@")[0] || "Pelajar TRINGLIS").trim();
    await updateProfile(cred.user, { displayName: cleanName });

    const initialProfile = normalizeProfileData(
      {},
      {
        uid: cred.user.uid,
        email: cleanEmail,
        displayName: cleanName,
      }
    );

    if (db) {
      await setDoc(
        doc(db, "users", cred.user.uid),
        {
          ...initialProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    setSession({ isAuthenticated: true, profile: initialProfile });
    return cred.user;
  };

  // Alias kompatibilitas dengan pemanggilan lama
  const loginDemoUser = ({ email, password, displayName, subscriptionStatus } = {}) => {
    return loginWithEmail({
      email: email || "pelajar@tringlis.app",
      password: password || "demo123456",
      displayName,
      subscriptionStatus,
    });
  };

  const logoutUser = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      return;
    }
    setSession((prev) => ({
      isAuthenticated: false,
      profile: prev.profile,
    }));
  };

  const setSubscriptionStatus = async (status) => {
    const nextStatus =
      status === SUBSCRIPTION_TIERS.SUBSCRIPTION
        ? SUBSCRIPTION_TIERS.SUBSCRIPTION
        : SUBSCRIPTION_TIERS.FREE;

    const nextProfile = {
      ...session.profile,
      subscriptionStatus: nextStatus,
    };

    setSession((prev) => ({
      ...prev,
      profile: nextProfile,
    }));

    try {
      await persistProfileToFirestore(nextProfile);
    } catch {
      // Tangani kegagalan jaringan saat sinkronisasi
    }
  };

  const recordLessonCompletion = async ({
    lessonId,
    topicId,
    earnedXp = 15,
    scorePercent = 100,
  }) => {
    const safeXp = Math.max(0, Number(earnedXp) || 0);
    const today = new Date().toISOString().slice(0, 10);

    const prevProfile = session.profile;
    const completedSet = new Set(prevProfile.completedLessons || []);
    if (lessonId) completedSet.add(lessonId);

    const nextMastery = { ...(prevProfile.masteryByTopic || {}) };
    if (topicId) {
      const previousTopicScore = nextMastery[topicId]?.bestScore ?? 0;
      nextMastery[topicId] = {
        bestScore: Math.max(previousTopicScore, scorePercent),
        lastCompletedAt: new Date().toISOString(),
      };
    }

    const nextProfile = {
      ...prevProfile,
      xp: (prevProfile.xp || 0) + safeXp,
      lastActiveDate: today,
      completedLessons: Array.from(completedSet),
      masteryByTopic: nextMastery,
    };

    setSession((prev) => ({
      ...prev,
      profile: nextProfile,
    }));

    try {
      await persistProfileToFirestore(nextProfile);
    } catch {
      // Tetap pertahankan state lokal bila sedang offline
    }
  };

  const value = {
    isAuthenticated: session.isAuthenticated,
    loadingAuth,
    isFirebaseEnabled: isFirebaseConfigured,
    user: session.isAuthenticated ? session.profile : null,
    profile: session.profile,
    hasActiveSubscription: isSubscriptionActive(session.profile),
    canAccess: (content) => canAccessContent(content, session.profile),
    loginWithEmail,
    registerWithEmail,
    loginDemoUser,
    logoutUser,
    setSubscriptionStatus,
    recordLessonCompletion,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return ctx;
}