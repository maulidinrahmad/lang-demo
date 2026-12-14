import React, { useEffect, useMemo, useState } from "react";
import KosakataDasarModule from "./components/KosakataDasarModule";
import PaywallModal from "./components/PaywallModal";
import LoginPage from "./pages/LoginPage";
import { useAuth } from "./context/AuthContext";
import { SUBSCRIPTION_TIERS } from "./services/accessService";
import logo1 from "./assets/logo1.png";
import phase1Img from "./assets/phase1.png";
import phase2Img from "./assets/phase2.png";
import phase3Img from "./assets/phase3.png";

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

const PHASES_CONFIG = [
  {
    id: "phase-1",
    phaseNumber: 1,
    title: "Fase 1 • Telur / Egg",
    subtitle: "Kenalan huruf, bunyi A–Z & kosakata dasar",
    img: phase1Img,
    minXp: 0,
  },
  {
    id: "phase-2",
    phaseNumber: 2,
    title: "Fase 2 • Bayi / Baby",
    subtitle: "Latihan eja huruf per huruf & baca lantang",
    img: phase2Img,
    minXp: 50,
  },
  {
    id: "phase-3",
    phaseNumber: 3,
    title: "Fase 3 • Remaja / Teen",
    subtitle: "Pakai kata & ejaan dalam kalimat sederhana",
    img: phase3Img,
    minXp: 150,
  },
];

export default function App() {
  const {
    profile,
    hasActiveSubscription,
    canAccess,
  } = useAuth();

  // "splash" | "phases" | "module"
  const [screen, setScreen] = useState("splash");
  const [unlockedPhase, setUnlockedPhase] = useState(1);
  const [activePhase, setActivePhase] = useState(1);
  const [zoomedPhase, setZoomedPhase] = useState(null);

  const [streak, setStreak] = useState(profile?.streakCount ?? 1);
  const [hearts, setHearts] = useState(5);
  const [finished, setFinished] = useState(false);
  const [lastCompletedInfo, setLastCompletedInfo] = useState(null);

  const [showLoginPage, setShowLoginPage] = useState(false);
  const [showExtraModules, setShowExtraModules] = useState(false);
  const [lockedModule, setLockedModule] = useState(null);

  const totalXp = profile?.xp ?? 0;

  useEffect(() => {
    if (typeof profile?.streakCount === "number") {
      setStreak(profile.streakCount);
    }
  }, [profile?.streakCount]);

  // Sinkronkan fase terbuka jika XP dari profil sudah melewati batas fase
  useEffect(() => {
    if (totalXp >= 150) {
      setUnlockedPhase((prev) => Math.max(prev, 3));
    } else if (totalXp >= 50) {
      setUnlockedPhase((prev) => Math.max(prev, 2));
    }
  }, [totalXp]);

  const completedLessonsCount = useMemo(
    () => (Array.isArray(profile?.completedLessons) ? profile.completedLessons.length : 0),
    [profile?.completedLessons]
  );

  // Buka fase berikutnya saat menyelesaikan pelajaran
  useEffect(() => {
    if (completedLessonsCount >= 3) {
      setUnlockedPhase((prev) => Math.max(prev, 3));
    } else if (completedLessonsCount >= 1) {
      setUnlockedPhase((prev) => Math.max(prev, 2));
    }
  }, [completedLessonsCount]);

  const handleSelectExtraModule = (mod) => {
    if (!canAccess(mod)) {
      setLockedModule(mod);
      return;
    }
    setShowExtraModules(false);
    setFinished(false);
    setScreen("module");
  };

  const handlePhaseCardClick = (phase) => {
    const isUnlocked = phase.phaseNumber <= unlockedPhase;
    setZoomedPhase({ ...phase, isUnlocked });
  };

  const handleEnterPhase = (phaseNumber) => {
    if (phaseNumber > unlockedPhase) return;
    setActivePhase(phaseNumber);
    setZoomedPhase(null);
    setFinished(false);
    setShowLoginPage(false);
    setShowExtraModules(false);
    setScreen("module");
  };

  const handleSessionComplete = ({ topicTitle, xpEarned }) => {
    setLastCompletedInfo({ topicTitle, xpEarned });
    setHearts(5);
    setFinished(true);
    setUnlockedPhase((prev) => Math.min(3, Math.max(prev, activePhase + 1)));
  };

  const progressPercent = finished ? 100 : screen === "phases" ? 15 : 40;

  return (
    <div className="flex min-h-screen justify-center bg-slate-100 sm:py-6">
      {/* Frame Mobile App */}
      <div className="relative flex w-full max-w-md flex-col overflow-hidden bg-white shadow-xl sm:rounded-3xl sm:border-2 sm:border-slate-200">
        {/* 1. LAYAR AWAL LOGO TRINGLIS */}
        {screen === "splash" ? (
          <div className="flex flex-1 flex-col items-center justify-between p-6 text-center">
            <div />
            <div className="tringlis-zoom-in space-y-4">
              <img
                src={logo1}
                alt="Logo TRINGLIS"
                className="mx-auto h-52 w-52 object-contain"
              />
              <div>
                <h1 className="text-2xl font-black tracking-wide text-slate-800">
                  TRINGLIS
                </h1>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  Belajar Bahasa Inggris • Tulis, Baca, Eja & Arti
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setScreen("phases")}
              className="w-full rounded-2xl border-b-4 border-emerald-700 bg-[#58CC02] py-3.5 text-sm font-extrabold tracking-wider text-white uppercase transition hover:bg-[#61E002] active:translate-y-0.5 active:border-b-0"
            >
              Mulai Belajar
            </button>
          </div>
        ) : (
          <>
            {/* Top Bar Akun, Navigasi Phase & Gamifikasi */}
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
                  <img
                    src={logo1}
                    alt="TRINGLIS"
                    className="h-4 w-4 object-contain"
                  />
                  <span>{profile?.displayName || "Akun"}</span>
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

                <div className="flex items-center gap-1.5">
                  {screen === "module" && (
                    <button
                      type="button"
                      onClick={() => {
                        setFinished(false);
                        setShowLoginPage(false);
                        setShowExtraModules(false);
                        setScreen("phases");
                      }}
                      className="rounded-xl border-2 border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800 hover:bg-amber-100"
                    >
                      Pilih Fase
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setShowExtraModules((prev) => !prev);
                      setShowLoginPage(false);
                      setFinished(false);
                    }}
                    className="rounded-xl border-2 border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-700 hover:bg-sky-100"
                  >
                    {showExtraModules ? "Tutup" : "Modul Lanjutan"}
                  </button>
                </div>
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

            {/* 2. LAYAR PEMILIH PHASE (PHASE 1 AKTIF, PHASE 2 & 3 ABU/HITAM PUTIH TERKUNCI) */}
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
            ) : screen === "phases" ? (
              <div className="flex flex-1 flex-col space-y-3 px-4 pt-2 pb-5">
                <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
                  <p className="text-[11px] font-extrabold tracking-wider text-sky-700 uppercase">
                    Alur Level Up TRINGLIS
                  </p>
                  <h2 className="text-base font-extrabold text-slate-800">
                    Pilih Fase Pembelajaran
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Klik gambar fase untuk melihat zoom. Selesaikan Fase 1 untuk membuka Fase berikutnya.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {PHASES_CONFIG.map((phase) => {
                    const isUnlocked = phase.phaseNumber <= unlockedPhase;
                    return (
                      <div
                        key={phase.id}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition ${
                          isUnlocked
                            ? "border-emerald-300 bg-white shadow-2xs"
                            : "border-slate-200 bg-slate-100/80 opacity-85"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePhaseCardClick(phase)}
                          title="Klik untuk zoom gambar fase"
                          className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-slate-200 bg-white focus:outline-none"
                        >
                          <img
                            src={phase.img}
                            alt={phase.title}
                            className={`h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-110 ${
                              isUnlocked
                                ? "grayscale-0"
                                : "grayscale contrast-75 opacity-65"
                            }`}
                          />
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-sm font-extrabold ${
                                isUnlocked ? "text-slate-800" : "text-slate-500"
                              }`}
                            >
                              {phase.title}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                                isUnlocked
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {isUnlocked ? "Aktif" : "Terkunci"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {phase.subtitle}
                          </p>

                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!isUnlocked}
                              onClick={() => handleEnterPhase(phase.phaseNumber)}
                              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                                isUnlocked
                                  ? "border-b-2 border-emerald-700 bg-[#58CC02] text-white hover:bg-[#61E002]"
                                  : "cursor-not-allowed bg-slate-200 text-slate-400"
                              }`}
                            >
                              {isUnlocked ? "Masuk Fase" : "Selesaikan Fase Sebelumnya"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : !finished ? (
              <KosakataDasarModule
                activePhase={activePhase}
                onCompleteSession={handleSessionComplete}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-between p-6 text-center">
                <div className="tringlis-zoom-in my-auto space-y-4">
                  <img
                    src={
                      PHASES_CONFIG[Math.min(2, unlockedPhase - 1)]?.img ||
                      phase1Img
                    }
                    alt="Badge Fase"
                    className="mx-auto h-32 w-32 object-contain"
                  />
                  <h2 className="text-2xl font-black text-amber-500">
                    Fase {activePhase} Selesai!
                  </h2>
                  <p className="text-sm font-medium text-slate-500">
                    Kamu menyelesaikan{" "}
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

                <div className="w-full space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFinished(false);
                      setScreen("phases");
                    }}
                    className="w-full rounded-2xl border-b-4 border-emerald-700 bg-[#58CC02] py-3.5 text-sm font-extrabold tracking-wider text-white uppercase transition-all hover:bg-[#61E002] active:translate-y-1 active:border-b-0"
                  >
                    Lihat Fase Terbuka
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinished(false)}
                    className="w-full rounded-2xl border-b-4 border-sky-700 bg-[#1CB0F6] py-3 text-sm font-extrabold tracking-wider text-white uppercase transition-all hover:bg-[#23b9ff] active:translate-y-1 active:border-b-0"
                  >
                    Lanjut Latihan
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* MODAL ZOOM SAAT GAMBAR FASE DIKLIK */}
        {zoomedPhase && (
          <div
            onClick={() => setZoomedPhase(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-[2px]"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="tringlis-zoom-in w-full max-w-xs rounded-3xl border-2 border-slate-200 bg-white p-5 text-center shadow-2xl"
            >
              <img
                src={zoomedPhase.img}
                alt={zoomedPhase.title}
                className={`mx-auto h-48 w-48 object-contain ${
                  zoomedPhase.isUnlocked
                    ? "grayscale-0"
                    : "grayscale contrast-75 opacity-70"
                }`}
              />
              <h3 className="mt-3 text-lg font-black text-slate-800">
                {zoomedPhase.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {zoomedPhase.subtitle}
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setZoomedPhase(null)}
                  className="flex-1 rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                >
                  Tutup
                </button>
                {zoomedPhase.isUnlocked && (
                  <button
                    type="button"
                    onClick={() => handleEnterPhase(zoomedPhase.phaseNumber)}
                    className="flex-1 rounded-xl border-b-2 border-emerald-700 bg-[#58CC02] py-2.5 text-xs font-extrabold text-white hover:bg-[#61E002]"
                  >
                    Mulai
                  </button>
                )}
              </div>
            </div>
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