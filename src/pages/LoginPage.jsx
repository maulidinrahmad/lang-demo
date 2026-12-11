import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { SUBSCRIPTION_TIERS } from "../services/accessService";

function getFriendlyAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Email atau kata sandi tidak sesuai.";
  }
  if (code === "auth/email-already-in-use") {
    return "Email ini sudah terdaftar. Silakan pindah ke mode Masuk.";
  }
  if (code === "auth/weak-password") {
    return "Kata sandi terlalu lemah (minimal 6 karakter).";
  }
  if (code === "auth/invalid-email") {
    return "Format alamat email tidak valid.";
  }
  if (code === "auth/network-request-failed") {
    return "Koneksi jaringan bermasalah. Periksa internet Anda lalu coba lagi.";
  }
  return err?.message || "Terjadi kendala saat memproses akun.";
}

export default function LoginPage({ onClose }) {
  const {
    isAuthenticated,
    isFirebaseEnabled,
    profile,
    hasActiveSubscription,
    loginWithEmail,
    registerWithEmail,
    logoutUser,
    setSubscriptionStatus,
  } = useAuth();

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [displayName, setDisplayName] = useState(profile?.displayName || "");
  const [email, setEmail] = useState(profile?.email || "");
  const [password, setPassword] = useState("");
  const [selectedTier, setSelectedTier] = useState(
    profile?.subscriptionStatus || SUBSCRIPTION_TIERS.FREE
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    setSelectedTier(profile?.subscriptionStatus || SUBSCRIPTION_TIERS.FREE);
    if (profile?.email && !email) {
      setEmail(profile.email);
    }
    if (profile?.displayName && !displayName) {
      setDisplayName(profile.displayName);
    }
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    setSubmitting(true);

    try {
      if (mode === "register") {
        await registerWithEmail({
          displayName,
          email,
          password,
        });
        setStatusMsg("Akun berhasil dibuat dan profil tersimpan.");
      } else {
        await loginWithEmail({
          displayName,
          email,
          password,
          subscriptionStatus: selectedTier,
        });
        setStatusMsg("Berhasil masuk ke akun TRINGLIS.");
      }
      setPassword("");
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTier = async () => {
    setErrorMsg("");
    setStatusMsg("");
    const nextTier = hasActiveSubscription
      ? SUBSCRIPTION_TIERS.FREE
      : SUBSCRIPTION_TIERS.SUBSCRIPTION;

    try {
      await setSubscriptionStatus(nextTier);
      setSelectedTier(nextTier);
      setStatusMsg(
        nextTier === SUBSCRIPTION_TIERS.SUBSCRIPTION
          ? "Status akses diubah ke Subscription."
          : "Status akses diubah ke Free."
      );
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    }
  };

  const handleLogout = async () => {
    setErrorMsg("");
    setStatusMsg("");
    try {
      await logoutUser();
      setStatusMsg("Anda telah keluar dari sesi.");
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    }
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-5">
      <div className="rounded-3xl border-2 border-slate-200 border-b-4 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold tracking-wider text-sky-600 uppercase">
              Akun TRINGLIS • {isFirebaseEnabled ? "Firebase" : "Mode Lokal"}
            </p>
            <h2 className="text-xl font-extrabold text-slate-800">
              {mode === "register" ? "Daftar Akun Baru" : "Masuk Akun Belajar"}
            </h2>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border-2 border-slate-200 px-3 py-1.5 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
            >
              Kembali
            </button>
          )}
        </div>

        {/* Ringkasan Profil Aktif */}
        <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
          <div className="flex items-center justify-between font-bold">
            <span>Sesi: {isAuthenticated ? "Masuk" : "Belum Masuk"}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                hasActiveSubscription
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {hasActiveSubscription ? "SUBSCRIPTION" : "FREE"}
            </span>
          </div>
          <p className="mt-1.5 text-slate-600">
            Pengguna: <strong className="text-slate-800">{profile?.displayName}</strong>
            {profile?.email ? ` (${profile.email})` : ""}
          </p>
          <p className="mt-1 text-slate-600">
            XP: <strong className="text-slate-800">{profile?.xp ?? 0}</strong> • Streak:{" "}
            <strong className="text-slate-800">{profile?.streakCount ?? 1} hari</strong>
          </p>
        </div>

        {/* Tab Masuk / Daftar */}
        <div className="mb-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg("");
              setStatusMsg("");
            }}
            className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
              mode === "login"
                ? "bg-white text-sky-700 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setErrorMsg("");
              setStatusMsg("");
            }}
            className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
              mode === "register"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Daftar Baru
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-extrabold text-slate-700">
                Nama Panggilan
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: R. Maulidin"
                className="w-full rounded-xl border-2 border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-extrabold text-slate-700">
              Alamat Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border-2 border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold text-slate-700">
              Kata Sandi {isFirebaseEnabled ? "(min. 6 karakter)" : "(opsional di mode lokal)"}
            </label>
            <input
              type="password"
              required={isFirebaseEnabled}
              minLength={isFirebaseEnabled ? 6 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border-2 border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {!isFirebaseEnabled && mode === "login" && (
            <div>
              <label className="mb-1 block text-xs font-extrabold text-slate-700">
                Paket Uji Coba Lokal
              </label>
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                <option value={SUBSCRIPTION_TIERS.FREE}>Free</option>
                <option value={SUBSCRIPTION_TIERS.SUBSCRIPTION}>Subscription</option>
              </select>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {errorMsg}
            </p>
          )}

          {statusMsg && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              {statusMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl border-b-4 border-emerald-700 bg-[#58CC02] py-3 text-sm font-extrabold tracking-wider text-white uppercase transition hover:bg-[#61E002] disabled:opacity-60 active:translate-y-0.5 active:border-b-0"
          >
            {submitting
              ? "Memproses..."
              : mode === "register"
              ? "Buat Akun"
              : "Masuk"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleToggleTier}
            className="rounded-xl border-2 border-sky-200 bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-700 hover:bg-sky-100"
          >
            Set ke {hasActiveSubscription ? "Free" : "Subscription"}
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border-2 border-rose-200 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-700 hover:bg-rose-100"
            >
              Keluar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}