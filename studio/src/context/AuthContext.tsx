import type { User } from "firebase/auth";
import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { setUserProperties } from "@/lib/analytics";
import { type FirebaseRuntime, getFirebaseRuntime, isFirebaseConfigured } from "@/lib/firebase";
import { getSessionId, setAuthSession } from "@/lib/session";

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  plan: "free" | "pro_monthly" | "pro_annual";
  isPro: boolean;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  createdAt: string;
}

const DEFAULT_FREE_CREDITS = 10;

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  sessionId: string;
  authVersion: number;
  isPro: boolean;
  isEmailVerified: boolean;
  aiCreditsRemaining: number;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string) => Promise<User | null>;
  signOutUser: () => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  reloadUserVerification: () => Promise<boolean>;
  consumeAiCredit: () => Promise<boolean>;
  refundAiCredit: () => Promise<void>;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  isUpgradeModalOpen: boolean;
  openUpgradeModal: () => void;
  closeUpgradeModal: () => void;
  toggleProPlan: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function hasPersistedFirebaseUser(): boolean {
  if (typeof window === "undefined") return false;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k?.startsWith("firebase:authUser:")) return true;
    }
  } catch {
    // Ignore storage access errors
  }
  return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(() => hasPersistedFirebaseUser());
  const [sessionId, setSessionId] = useState<string>(() => getSessionId());
  const [authVersion, setAuthVersion] = useState(0);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const creditQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const listenerInitRef = useRef<Promise<FirebaseRuntime | null> | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const runCreditOp = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const next = creditQueueRef.current.then(fn, fn);
    creditQueueRef.current = next.catch(() => undefined);
    return next;
  }, []);

  const ensureFirebase = useCallback((): Promise<FirebaseRuntime | null> => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return Promise.resolve(null);
    }
    if (listenerInitRef.current) return listenerInitRef.current;

    listenerInitRef.current = (async () => {
      const rt = await getFirebaseRuntime();
      if (!rt) {
        setLoading(false);
        return null;
      }
      let unsubscribeProfile: (() => void) | null = null;
      const unsubscribeAuth = rt.authMod.onAuthStateChanged(rt.auth, async (currentUser) => {
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }
        setUser(currentUser);
        setAuthVersion((v) => v + 1);
        const nextSessionId = setAuthSession(currentUser ? currentUser.uid : null);
        setSessionId(nextSessionId);
        if (currentUser) {
          const userRef = rt.firestoreMod.doc(rt.db, "users", currentUser.uid);
          try {
            const snap = await rt.firestoreMod.getDoc(userRef);
            if (!snap.exists()) {
              const newProfile: UserProfile = {
                uid: currentUser.uid,
                email: currentUser.email,
                displayName:
                  currentUser.displayName || currentUser.email?.split("@")[0] || "User",
                photoURL: currentUser.photoURL,
                plan: "free",
                isPro: false,
                aiCreditsUsed: 0,
                aiCreditsLimit: DEFAULT_FREE_CREDITS,
                createdAt: new Date().toISOString(),
              };
              await rt.firestoreMod.setDoc(userRef, newProfile);
              setProfile(newProfile);
            } else {
              setProfile(snap.data() as UserProfile);
            }
          } catch (err) {
            console.warn("Could not read user profile from Firestore, using fallback:", err);
            setProfile({
              uid: currentUser.uid,
              email: currentUser.email,
              displayName: currentUser.displayName || "User",
              photoURL: currentUser.photoURL,
              plan: "free",
              isPro: false,
              aiCreditsUsed: 0,
              aiCreditsLimit: DEFAULT_FREE_CREDITS,
              createdAt: new Date().toISOString(),
            });
          }

          unsubscribeProfile = rt.firestoreMod.onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists()) {
              setProfile(docSnap.data() as UserProfile);
            }
          });
        } else {
          setProfile(null);
        }
        setLoading(false);
      });

      cleanupRef.current = () => {
        unsubscribeAuth();
        if (unsubscribeProfile) unsubscribeProfile();
      };
      return rt;
    })();

    return listenerInitRef.current;
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    if (hasPersistedFirebaseUser()) {
      void ensureFirebase();
    } else if (typeof window !== "undefined") {
      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(() => void ensureFirebase(), { timeout: 2500 });
        return () => {
          window.cancelIdleCallback?.(id);
          cleanupRef.current?.();
        };
      }
      const timer = window.setTimeout(() => void ensureFirebase(), 1800);
      return () => {
        window.clearTimeout(timer);
        cleanupRef.current?.();
      };
    }
    return () => cleanupRef.current?.();
  }, [ensureFirebase]);

  useEffect(() => {
    if (profile) {
      setUserProperties({ is_pro: profile.isPro, plan: profile.plan });
    } else {
      setUserProperties({ is_pro: false, plan: "free" });
    }
  }, [profile]);

  const signInWithGoogle = async () => {
    const rt = await ensureFirebase();
    if (!rt) {
      throw new Error("Authentication is not configured in this environment.");
    }
    try {
      await rt.authMod.signInWithPopup(rt.auth, rt.googleProvider);
      setIsAuthModalOpen(false);
    } catch (err: any) {
      if (err?.code !== "auth/popup-closed-by-user") {
        throw err;
      }
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    const rt = await ensureFirebase();
    if (!rt) {
      throw new Error("Authentication is not configured in this environment.");
    }
    await rt.authMod.signInWithEmailAndPassword(rt.auth, email, pass);
    setIsAuthModalOpen(false);
  };

  const signUpWithEmail = async (email: string, pass: string): Promise<User | null> => {
    const rt = await ensureFirebase();
    if (!rt) {
      throw new Error("Authentication is not configured in this environment.");
    }
    const cred = await rt.authMod.createUserWithEmailAndPassword(rt.auth, email, pass);
    if (cred.user) {
      try {
        await rt.authMod.sendEmailVerification(cred.user);
      } catch (err) {
        console.warn("Could not dispatch verification email on signup:", err);
      }
    }
    return cred.user ?? null;
  };

  const sendVerificationEmail = async () => {
    const rt = await ensureFirebase();
    if (rt?.auth.currentUser) {
      await rt.authMod.sendEmailVerification(rt.auth.currentUser);
    }
  };

  const reloadUserVerification = async (): Promise<boolean> => {
    const rt = await ensureFirebase();
    if (rt?.auth.currentUser) {
      if (typeof rt.auth.currentUser.reload === "function") {
        await rt.auth.currentUser.reload();
      }
      const updated = rt.auth.currentUser;
      setUser(updated);
      setAuthVersion((v) => v + 1);
      return Boolean(updated?.emailVerified);
    }
    return false;
  };

  const signOutUser = async () => {
    const rt = await ensureFirebase();
    if (rt) {
      await rt.authMod.signOut(rt.auth);
    }
    setProfile(null);
  };

  const isEmailVerified = Boolean(
    user?.emailVerified ||
      user?.providerData?.some((p) => p.providerId === "google.com") ||
      profile?.isPro,
  );

  const isPro = profile?.isPro ?? false;
  const aiCreditsRemaining = isPro
    ? 9999
    : !isEmailVerified
      ? 0
      : Math.max(
          0,
          (profile?.aiCreditsLimit ?? DEFAULT_FREE_CREDITS) - (profile?.aiCreditsUsed ?? 0),
        );

  const consumeAiCredit = async (): Promise<boolean> => {
    if (isPro) return true;
    if (!user) {
      void ensureFirebase();
      setIsAuthModalOpen(true);
      return false;
    }
    if (!isEmailVerified) {
      void ensureFirebase();
      setIsAuthModalOpen(true);
      return false;
    }

    return runCreditOp(async () => {
      const rt = await ensureFirebase();
      if (!rt) return true;
      const userRef = rt.firestoreMod.doc(rt.db, "users", user.uid);
      try {
        const result = await rt.firestoreMod.runTransaction(rt.db, async (tx) => {
          const snap = await tx.get(userRef);
          if (!snap.exists()) {
            const newProfile: UserProfile = {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName || user.email?.split("@")[0] || "User",
              photoURL: user.photoURL,
              plan: "free",
              isPro: false,
              aiCreditsUsed: 1,
              aiCreditsLimit: DEFAULT_FREE_CREDITS,
              createdAt: new Date().toISOString(),
            };
            tx.set(userRef, newProfile);
            return { ok: true, used: 1, limit: DEFAULT_FREE_CREDITS, isPro: false };
          }
          const data = snap.data() as UserProfile;
          if (data.isPro) {
            return {
              ok: true,
              used: data.aiCreditsUsed ?? 0,
              limit: data.aiCreditsLimit ?? DEFAULT_FREE_CREDITS,
              isPro: true,
            };
          }
          const used = data.aiCreditsUsed ?? 0;
          const limit = data.aiCreditsLimit ?? DEFAULT_FREE_CREDITS;
          if (used >= limit) {
            return { ok: false, used, limit, isPro: false };
          }
          const nextUsed = used + 1;
          tx.update(userRef, { aiCreditsUsed: nextUsed });
          return { ok: true, used: nextUsed, limit, isPro: false };
        });

        setProfile((prev) =>
          prev
            ? {
                ...prev,
                aiCreditsUsed: result.used,
                aiCreditsLimit: result.limit,
                isPro: result.isPro,
              }
            : null,
        );
        return result.ok;
      } catch (err) {
        console.error("Failed to consume AI credit in Firestore:", err);
        return false;
      }
    });
  };

  const refundAiCredit = async (): Promise<void> => {
    if (!user || isPro) return;
    await runCreditOp(async () => {
      const rt = await ensureFirebase();
      if (!rt) return;
      const userRef = rt.firestoreMod.doc(rt.db, "users", user.uid);
      try {
        const nextUsed = await rt.firestoreMod.runTransaction(rt.db, async (tx) => {
          const snap = await tx.get(userRef);
          if (!snap.exists()) return null;
          const data = snap.data() as UserProfile;
          if (data.isPro) return data.aiCreditsUsed ?? 0;
          const used = data.aiCreditsUsed ?? 0;
          const updated = Math.max(0, used - 1);
          if (updated !== used) {
            tx.update(userRef, { aiCreditsUsed: updated });
          }
          return updated;
        });
        if (nextUsed !== null) {
          setProfile((prev) => (prev ? { ...prev, aiCreditsUsed: nextUsed } : null));
        }
      } catch (err) {
        console.error("Failed to refund AI credit in Firestore:", err);
      }
    });
  };

  const toggleProPlan = async () => {
    if (!user) {
      void ensureFirebase();
      setIsAuthModalOpen(true);
      return;
    }
    const newIsPro = !isPro;
    const newPlan = newIsPro ? "pro_monthly" : "free";

    setProfile((prev) => (prev ? { ...prev, isPro: newIsPro, plan: newPlan } : null));

    const rt = await ensureFirebase();
    if (!rt) return;
    try {
      const userRef = rt.firestoreMod.doc(rt.db, "users", user.uid);
      await rt.firestoreMod.updateDoc(userRef, {
        isPro: newIsPro,
        plan: newPlan,
      });
    } catch (err) {
      console.error("Failed to update user pro plan in Firestore:", err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        sessionId,
        authVersion,
        isPro,
        isEmailVerified,
        aiCreditsRemaining,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOutUser,
        sendVerificationEmail,
        reloadUserVerification,
        consumeAiCredit,
        refundAiCredit,
        isAuthModalOpen,
        openAuthModal: () => {
          void ensureFirebase();
          setIsAuthModalOpen(true);
        },
        closeAuthModal: () => setIsAuthModalOpen(false),
        isUpgradeModalOpen,
        openUpgradeModal: () => {
          void ensureFirebase();
          setIsUpgradeModalOpen(true);
        },
        closeUpgradeModal: () => setIsUpgradeModalOpen(false),
        toggleProPlan,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
