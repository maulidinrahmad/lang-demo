import React, { useEffect, useState } from "react";
import KosakataDasarModule from "./components/KosakataDasarModule";
import PaywallModal from "./components/PaywallModal";
import LoginPage from "./pages/LoginPage";
import { useAuth } from "./context/AuthContext";
import { SUBSCRIPTION_TIERS } from "./services/accessService";

const EXTRA_MODULES = [
  {
    id: "mod-4tahu-lvl2",
    title: "4 Tahu — Level 2 (Baca & Eja)",
    tier: SUBSCRIPTION_TIERS.SUBSCRIPTION,
    description: "Latihan lanjutan membaca dan mengeja kosakata bertingkat.",
  },
  {
    id: "mod-az-efgh",
    title: "Setor Hafalan A–Z (Huruf E–H)",
    tier: SUBSCRIPTION_TIERS.SUBSCRIPTION,
    description: "Perluasan hafalan setelah huruf A–D gratis.",
  },
];

export default function App() {
  const {
    profile,
    hasActiveSubscription,
    canAccess,
  } = useAuth();

  const [streak, setStreak] = useState(profile?.streakCount ?? 1);
  const [hearts, setHearts] = useState(5);
  const [finished, setFinished] = useState(false);
  const [lastCompletedInfo, setLastCompletedInfo] = useState(null);

  const [showLoginPage, setShowLoginPage] = useState(false);
  const [showExtraModules, setShowExtraModules] = useState(false);
  const [lockedModule, setLockedModule] = useState(null);

  useEffect(() => {
    if (typeof profile?.streakCount === "number") {
      setStreak(profile.streakCount);
    }
  }, [profile?.streakCount]);

  const handleSelectExtraModule = (mod) => {
    if (!canAccess(mod)) {
      setLockedModule(mod);
      return;
    }
    setShowExtraModules(false);
    setFinished(false);
  };

  const progressPercent = finished ? 100 : 25;
  const totalXp = profile?.xp ?? 0;

  return (
    <div className="flex min-h-screen justify-center bg-slate-100 sm:py-6">
      {/* Frame Mobile App */}
      <div className="flex w-full max-w-md flex-col overflow-hidden bg-white shadow-xl sm:rounded-3xl sm:border-2 sm:border-slate-200">
        {/* Top Bar Akun & Gamifikasi */}
        <div className="px-4 pt-4 pb-2">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setShowLoginPage((prev) => !prev);
                setShowExtraModules(false);
                setFinished(false);
              }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
            >
              <span>👤 {profile?.displayName || "Akun"}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  hasActiveSubscription
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {hasActiveSubscription ? "PRO" : "FREE"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowExtraModules((prev) => !prev);
                setShowLoginPage(false);
                setFinished(false);
              }}
              className="rounded-xl border-2 border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-700 hover:bg-sky-100"
            >
              {showExtraModules ? "Kembali ke Modul 1" : "Modul Lanjutan"}
            </button>
          </div>

          {/* Progress Bar & Indikator XP, Streak, Hearts */}
          <div className="flex items-center gap-3">
            <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              >
                <div className="mx-2 mt-1 h-1 rounded-full bg-white/30" />
              </div>
            </div>

            <div className="flex items-center gap-1 text-sm font-extrabold text-amber-500">
              <span>⚡</span>
              <span>{totalXp}</span>
            </div>

            <div className="flex items-center gap-1 text-sm font-extrabold text-amber-500">
              <span>🔥</span>
              <span>{streak}</span>
            </div>

            <div className="flex items-center gap-1 text-sm font-extrabold text-[#FF4B4B]">
              <span>❤️</span>
              <span>{hearts}</span>
            </div>
          </div>
        </div>

        {/* Konten Utama */}
        {showLoginPage ? (
          <LoginPage onClose={() => setShowLoginPage(false)} />
        ) : showExtraModules ? (
          <div className="flex-1 space-y-3 p-4">
            <h2 className="text-base font-extrabold text-slate-800">
              Uji Akses Modul (Free vs Subscription)
            </h2>
            {EXTRA_MODULES.map((mod) => {
              const unlocked = canAccess(mod);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleSelectExtraModule(mod)}
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white p-3.5 text-left transition hover:border-sky-300 hover:bg-sky-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-800">
                      {mod.title}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        unlocked
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {unlocked ? "Terbuka" : "Subscription"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{mod.description}</p>
                </button>
              );
            })}
          </div>
        ) : !finished ? (
          <KosakataDasarModule
            onCompleteSession={({ topicTitle, xpEarned }) => {
              setLastCompletedInfo({ topicTitle, xpEarned });
              setHearts(5);
              setFinished(true);
            }}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-between p-6 text-center">
            <div className="my-auto space-y-4">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-amber-100 text-5xl shadow-inner">
                🏆
              </div>
              <h2 className="text-2xl font-black text-amber-500">Topik Selesai!</h2>
              <p className="text-sm font-medium text-slate-500">
                Kamu menyelesaikan topik{" "}
                <span className="font-bold text-slate-700">
                  {lastCompletedInfo?.topicTitle || "Kosakata Dasar"}
                </span>
                {lastCompletedInfo?.xpEarned
                  ? ` (+${lastCompletedInfo.xpEarned} XP tersimpan)`
                  : ""}
                .
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3">
                  <div className="text-[11px] font-extrabold tracking-wider text-amber-600 uppercase">
                    Total XP
                  </div>
                  <div className="mt-1 text-xl font-black text-amber-500">
                    ⚡ {totalXp}
                  </div>
                </div>
                <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-3">
                  <div className="text-[11px] font-extrabold tracking-wider text-emerald-600 uppercase">
                    Sisa Nyawa
                  </div>
                  <div className="mt-1 text-xl font-black text-emerald-600">
                    ❤️ {hearts}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFinished(false)}
              className="w-full rounded-2xl border-b-4 border-sky-700 bg-[#1CB0F6] py-3.5 text-sm font-extrabold tracking-wider text-white uppercase transition-all hover:bg-[#23b9ff] active:translate-y-1 active:border-b-0"
            >
              Lanjut Latihan Modul 1
            </button>
          </div>
        )}
      </div>

      <PaywallModal
        isOpen={Boolean(lockedModule)}
        targetItemName={lockedModule?.title}
        onClose={() => setLockedModule(null)}
        onUnlocked={() => setLockedModule(null)}
      />
    </div>
  );
}