import { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { CapabilitiesResponse, LocalUserProfile, ThemeMode } from '../../types/studio';
import { safeFetchJson, setAuthToken } from '../../utils/safeApi';
import {
  loadChatHistory,
  loadMediaLog,
  loadSearchHistory,
  loadUserProfile,
  saveUserProfile,
} from '../../utils/studioStorage';

interface AuthProfileModuleProps {
  capabilities: CapabilitiesResponse | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const ACCOUNTS_KEY = 'buildsmart_local_accounts_v1';
const SIGNED_IN_KEY = 'buildsmart_signed_in_email_v1';

function loadAccounts(): LocalUserProfile[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [loadUserProfile()];
    const parsed = JSON.parse(raw) as LocalUserProfile[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [loadUserProfile()];
  } catch {
    return [loadUserProfile()];
  }
}

export function AuthProfileModule({
  capabilities,
  theme,
  onToggleTheme,
}: AuthProfileModuleProps) {
  const [accounts, setAccounts] = useState<LocalUserProfile[]>(() => loadAccounts());
  const [signedInEmail, setSignedInEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(SIGNED_IN_KEY) || loadUserProfile().email;
    } catch {
      return loadUserProfile().email;
    }
  });
  const [serverUser, setServerUser] = useState<LocalUserProfile | null>(null);
  const [profile, setProfile] = useState<LocalUserProfile>(() => loadUserProfile());
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<LocalUserProfile['role']>('Creator');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const chatCount = loadChatHistory().length;
  const searchCount = loadSearchHistory().length;
  const mediaCount = loadMediaLog().length;

  useEffect(() => {
    let active = true;
    safeFetchJson<{ user: LocalUserProfile | null }>('/api/auth/me', { timeoutMs: 8000 })
      .then((res) => {
        if (!active || !res.ok || !res.data?.user) return;
        const u = res.data.user;
        setServerUser(u);
        setProfile(u);
        saveUserProfile(u);
        setSignedInEmail(u.email);
      })
      .catch(() => {
        // Offline / local fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const persistAccounts = (next: LocalUserProfile[]) => {
    setAccounts(next);
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const upsertLocalAccountList = (userObj: LocalUserProfile) => {
    const exists = accounts.some((a) => a.email.toLowerCase() === userObj.email.toLowerCase());
    const nextAccounts = exists
      ? accounts.map((a) => (a.email.toLowerCase() === userObj.email.toLowerCase() ? userObj : a))
      : [userObj, ...accounts];
    persistAccounts(nextAccounts);
    setProfile(userObj);
    saveUserProfile(userObj);
    setSignedInEmail(userObj.email);
    try {
      localStorage.setItem(SIGNED_IN_KEY, userObj.email);
    } catch {
      // ignore
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmitting(true);

    let updated: LocalUserProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };

    if (serverUser) {
      const res = await safeFetchJson<{ user?: LocalUserProfile; error?: string }>(
        '/api/auth/profile',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          timeoutMs: 8000,
          body: JSON.stringify({
            displayName: profile.displayName,
            role: profile.role,
            organization: profile.organization,
            bio: profile.bio,
          }),
        }
      );
      if (res.ok && res.data?.user) {
        updated = res.data.user;
        setServerUser(updated);
      } else if (!res.networkOrHtmlError && res.error) {
        setAuthError(res.error);
      }
    }

    upsertLocalAccountList(updated);
    setIsSubmitting(false);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleRegisterAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!newName.trim() || !newEmail.trim()) {
      setAuthError('Please enter your name and email address.');
      return;
    }
    if (newPassword.length < 6) {
      setAuthError('Please choose a password of at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    const res = await safeFetchJson<{ user?: LocalUserProfile; token?: string; error?: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 10000,
        body: JSON.stringify({
          displayName: newName.trim(),
          email: newEmail.trim(),
          password: newPassword,
          role: newRole,
          organization: 'BuildSmart AI Workspace',
        }),
      }
    );
    setIsSubmitting(false);

    if (res.ok && res.data?.user) {
      if (res.data.token) setAuthToken(res.data.token);
      setServerUser(res.data.user);
      upsertLocalAccountList(res.data.user);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      return;
    }

    if (!res.networkOrHtmlError) {
      setAuthError(res.error || 'Could not register account.');
      return;
    }

    // Fallback if opened from a static export without Express backend
    const localCreated: LocalUserProfile = {
      displayName: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      organization: 'BuildSmart Workspace',
      bio: 'Created in BuildSmart AI Local Accounts.',
      updatedAt: new Date().toISOString(),
    };
    upsertLocalAccountList(localCreated);
    setNewName('');
    setNewEmail('');
    setNewPassword('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Enter your email and password to sign in.');
      return;
    }

    setIsSubmitting(true);
    const res = await safeFetchJson<{ user?: LocalUserProfile; token?: string; error?: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 10000,
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      }
    );
    setIsSubmitting(false);

    if (res.ok && res.data?.user) {
      if (res.data.token) setAuthToken(res.data.token);
      setServerUser(res.data.user);
      upsertLocalAccountList(res.data.user);
      setLoginPassword('');
      return;
    }

    setAuthError(res.error || 'Could not sign in with those credentials.');
  };

  const handleSwitchLocalProfile = (acc: LocalUserProfile) => {
    setProfile(acc);
    saveUserProfile(acc);
    setSignedInEmail(acc.email);
    try {
      localStorage.setItem(SIGNED_IN_KEY, acc.email);
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    await safeFetchJson('/api/auth/logout', { method: 'POST', timeoutMs: 6000 });
    setAuthToken(null);
    setServerUser(null);
    setSignedInEmail('');
    try {
      localStorage.setItem(SIGNED_IN_KEY, '');
    } catch {
      // ignore
    }
  };

  const handleRemoveAccount = (email: string) => {
    if (accounts.length <= 1) return;
    const remaining = accounts.filter((a) => a.email !== email);
    persistAccounts(remaining);
    if (signedInEmail === email && remaining[0]) {
      handleSwitchLocalProfile(remaining[0]);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Server Auth Session Manager & Activity */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Account &amp; SQLite Session
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {capabilities?.storageEngine || 'Node.js SQLite + scrypt Auth (Free)'}
                </p>
              </div>
            </div>
            {(serverUser || signedInEmail) && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs dark:border-emerald-500/35 dark:bg-emerald-950/30">
            <div className="font-semibold text-emerald-900 dark:text-emerald-200">
              {serverUser
                ? `Authenticated on SQLite Server: ${serverUser.displayName}`
                : signedInEmail
                  ? `Local Profile Active: ${profile.displayName}`
                  : 'Signed Out (Guest Mode)'}
            </div>
            <div className="mt-0.5 text-emerald-800 dark:text-emerald-300">
              {serverUser
                ? `${serverUser.email} · Persisted via scrypt + signed session token`
                : signedInEmail || 'Register or sign in below to save profiles and projects to the SQLite backend.'}
            </div>
          </div>

          {/* Register / Login Tabs */}
          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#070C1D]">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                  authTab === 'register'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                  authTab === 'login'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
            </div>

            {authTab === 'register' ? (
              <form onSubmit={(e) => void handleRegisterAccount(e)} className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Full name"
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  />
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as LocalUserProfile['role'])}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  >
                    <option>Creator</option>
                    <option>Developer</option>
                    <option>Founder</option>
                    <option>Student</option>
                  </select>
                </div>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Password (min 6 chars)"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    <span>Register</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => void handleLogin(e)} className="mt-3 space-y-2">
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Registered email address"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Password"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogIn className="h-3.5 w-3.5" />
                    )}
                    <span>Sign In</span>
                  </button>
                </div>
              </form>
            )}

            {authError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {authError}
              </div>
            )}
          </div>

          {/* Saved Local Quick Switcher */}
          <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Saved Workspace Profiles ({accounts.length})
            </div>
            {accounts.map((acc) => {
              const isCurrent = signedInEmail === acc.email;
              return (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#070C1D]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900 dark:text-white">
                      {acc.displayName} ({acc.role})
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {acc.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isCurrent ? (
                      <button
                        type="button"
                        onClick={() => handleSwitchLocalProfile(acc)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <span>Load</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                        Active
                      </span>
                    )}
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAccount(acc.email)}
                        aria-label={`Remove ${acc.email}`}
                        className="rounded-lg p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Saved Workspace Activity
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#070C1D]">
              <div className="text-slate-500 dark:text-slate-400">Chat Turns</div>
              <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {chatCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#070C1D]">
              <div className="text-slate-500 dark:text-slate-400">Saved Searches</div>
              <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {searchCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#070C1D]">
              <div className="text-slate-500 dark:text-slate-400">Media Exports</div>
              <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {mediaCount}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Active Profile Editor */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1228]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Active User Profile Settings
            </h3>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-200 cursor-pointer"
          >
            Theme: {theme === 'dark' ? 'Dark' : 'Light'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Display Name
            </label>
            <input
              type="text"
              value={profile.displayName}
              onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              value={profile.email}
              disabled={Boolean(serverUser)}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Workspace Role
            </label>
            <select
              value={profile.role}
              onChange={(e) =>
                setProfile({ ...profile, role: e.target.value as LocalUserProfile['role'] })
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            >
              <option>Creator</option>
              <option>Developer</option>
              <option>Founder</option>
              <option>Student</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Organization / Studio
            </label>
            <input
              type="text"
              value={profile.organization}
              onChange={(e) => setProfile({ ...profile, organization: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Bio / Preferences
          </label>
          <textarea
            rows={4}
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Last saved: {new Date(profile.updatedAt).toLocaleString()}
          </span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            {savedToast ? <Check className="h-4 w-4" /> : null}
            <span>{savedToast ? 'Profile Saved' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
