"use client"

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

export type Audience = "lyceen" | "etudiant" | "salarie"

export interface UserProfile {
  firstName: string
  audience: Audience
}

interface ProfileContextValue {
  profile: UserProfile | null
  hydrated: boolean
  setProfile: (next: UserProfile) => void
  setAudience: (next: Audience) => void
  clearProfile: () => void
}

const STORAGE_KEY = "orientai_profile_v1"
const SCHEMA_VERSION = 1

interface StoredProfileV1 {
  version: 1
  profile: UserProfile
}

const ProfileContext = createContext<ProfileContextValue | null>(null)

function loadProfile(): UserProfile | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredProfileV1
    if (parsed.version !== SCHEMA_VERSION) return null
    const { firstName, audience } = parsed.profile ?? {}
    if (typeof firstName !== "string" || !firstName.trim()) return null
    if (audience !== "lyceen" && audience !== "etudiant" && audience !== "salarie") {
      return null
    }
    return { firstName: firstName.trim().slice(0, 60), audience }
  } catch {
    return null
  }
}

function saveProfile(profile: UserProfile | null) {
  if (typeof window === "undefined") return
  try {
    if (profile === null) {
      window.localStorage.removeItem(STORAGE_KEY)
      return
    }
    const payload: StoredProfileV1 = { version: SCHEMA_VERSION, profile }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // localStorage may be unavailable (private mode, quota) — fail silently
  }
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<UserProfile | null>(null)
  const [hydrated, setHydrated] = useState(false)

  // Hydration localStorage côté client (SSR-safe). Migration useSyncExternalStore = PR future.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfileState(loadProfile())
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) saveProfile(profile)
  }, [profile, hydrated])

  useEffect(() => {
    if (typeof window === "undefined") return
    const handler = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      setProfileState(loadProfile())
    }
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [])

  const setProfile = useCallback((next: UserProfile) => {
    setProfileState({
      firstName: next.firstName.trim().slice(0, 60),
      audience: next.audience,
    })
  }, [])

  const setAudience = useCallback((next: Audience) => {
    setProfileState((prev) => (prev ? { ...prev, audience: next } : prev))
  }, [])

  const clearProfile = useCallback(() => {
    setProfileState(null)
  }, [])

  const value = useMemo<ProfileContextValue>(
    () => ({ profile, hydrated, setProfile, setAudience, clearProfile }),
    [profile, hydrated, setProfile, setAudience, clearProfile],
  )

  return <ProfileContext value={value}>{children}</ProfileContext>
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) {
    throw new Error("useProfile must be used inside <ProfileProvider>")
  }
  return ctx
}
