import React, { useState } from "react";
import QuizCard from "./components/QuizCard";
import { LESSONS_BY_DIRECTION } from "./data/sampleLessons";

export default function App() {
  const [direction, setDirection] = useState("id-en");
  const [qIndex, setQIndex] = useState(0);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(3);
  const [hearts, setHearts] = useState(5);
  const [finished, setFinished] = useState(false);

  const lesson = LESSONS_BY_DIRECTION[direction];
  const questions = lesson.questions;
  const currentQuestion = questions[qIndex];

  const handleSwitchDirection = (nextDir) => {
    setDirection(nextDir);
    setQIndex(0);
    setFinished(false);
    setHearts(5);
  };

  const handleNext = (isCorrect) => {
    if (isCorrect) {
      setXp((prev) => prev + 10);
    }
    if (qIndex + 1 < questions.length) {
      setQIndex((prev) => prev + 1);
    } else {
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setQIndex(0);
    setFinished(false);
    setHearts(5);
  };

  const progressPercent = finished
    ? 100
    : Math.max(8, Math.round((qIndex / questions.length) * 100));

  return (
    <div className="flex min-h-screen justify-center bg-slate-100 sm:py-6">
      {/* Frame Mobile App */}
      <div className="flex w-full max-w-md flex-col overflow-hidden bg-white shadow-xl sm:rounded-3xl sm:border-2 sm:border-slate-200">
        {/* Top Bar ala Duolingo */}
        <div className="px-4 pt-4 pb-2">
          {/* Selector Arah Bahasa Ringkas untuk Demo Klien */}
          <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleSwitchDirection("id-en")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-extrabold transition ${
                direction === "id-en"
                  ? "bg-white text-emerald-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              🇮🇩 ID → EN 🇬🇧
            </button>
            <button
              type="button"
              onClick={() => handleSwitchDirection("en-id")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-extrabold transition ${
                direction === "en-id"
                  ? "bg-white text-emerald-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              🇬🇧 EN → ID 🇮🇩
            </button>
          </div>

          {/* Progress Bar & Indikator Gamifikasi */}
          <div className="flex items-center gap-3">
            {/* Progress Bar dengan efek kilap */}
            <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              >
                <div className="mx-2 mt-1 h-1 rounded-full bg-white/30" />
              </div>
            </div>

            {/* Streak */}
            <div className="flex items-center gap-1 text-sm font-extrabold text-amber-500">
              <span>🔥</span>
              <span>{streak}</span>
            </div>

            {/* Hearts */}
            <div className="flex items-center gap-1 text-sm font-extrabold text-[#FF4B4B]">
              <span>❤️</span>
              <span>{hearts}</span>
            </div>
          </div>
        </div>

        {/* Konten Utama */}
        {!finished ? (
          <QuizCard
            question={currentQuestion}
            onNext={handleNext}
            onLoseHeart={() => setHearts((h) => Math.max(0, h - 1))}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-between p-6 text-center">
            <div className="my-auto space-y-4">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-amber-100 text-5xl shadow-inner">
                🏆
              </div>
              <h2 className="text-2xl font-black text-amber-500">Pelajaran Selesai!</h2>
              <p className="text-sm font-medium text-slate-500">
                Kamu menyelesaikan sesi <span className="font-bold text-slate-700">{lesson.title}</span>.
              </p>

              {/* Kartu Statistik XP & Akurasi */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3">
                  <div className="text-[11px] font-extrabold tracking-wider text-amber-600 uppercase">
                    Total XP
                  </div>
                  <div className="mt-1 text-xl font-black text-amber-500">⚡ {xp}</div>
                </div>
                <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-3">
                  <div className="text-[11px] font-extrabold tracking-wider text-emerald-600 uppercase">
                    Sisa Nyawa
                  </div>
                  <div className="mt-1 text-xl font-black text-emerald-600">❤️ {hearts}</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRestart}
              className="w-full rounded-2xl border-b-4 border-sky-700 bg-[#1CB0F6] py-3.5 text-sm font-extrabold tracking-wider text-white uppercase transition-all hover:bg-[#23b9ff] active:translate-y-1 active:border-b-0"
            >
              Latihan Lagi
            </button>
          </div>
        )}
      </div>
    </div>
  );
}