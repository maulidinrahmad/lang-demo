import React, { useEffect, useRef, useState } from "react";
import * as LottieModule from "lottie-react";

const LottieComponent = LottieModule.Lottie || LottieModule.default;
const usesSrcProp = Boolean(LottieModule.Lottie);

const SFX_CORRECT = "./sounds/sfx-correct.mp3";
const SFX_WRONG = "./sounds/sfx-wrong.mp3";

function normalizeText(str = "") {
  return str
    .toLowerCase()
    .replace(/[.,!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function QuizCard({ question, onNext, onLoseHeart }) {
  const isWordBank = question.type === "word-bank";

  const [selected, setSelected] = useState(null); // untuk pilihan ganda
  const [pickedTileIds, setPickedTileIds] = useState([]); // untuk susun kata
  const [status, setStatus] = useState("idle"); // "idle" | "correct" | "wrong"
  const [anims, setAnims] = useState({ idle: null, correct: null, wrong: null });
  const [isSpeaking, setIsSpeaking] = useState(false);

  const sfxRef = useRef(null);

  const tiles = React.useMemo(() => {
    if (!isWordBank || !Array.isArray(question.wordBank)) return [];
    return question.wordBank.map((word, index) => ({
      id: `${question.id}-tile-${index}`,
      word,
    }));
  }, [question, isWordBank]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("./animations/idle.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("./animations/correct.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("./animations/wrong.json").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([idle, correct, wrong]) => {
      if (active) setAnims({ idle, correct, wrong });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSelected(null);
    setPickedTileIds([]);
    setStatus("idle");
    setIsSpeaking(false);
    window.speechSynthesis?.cancel();
  }, [question]);

  const playSound = (src) => {
    if (!sfxRef.current) sfxRef.current = new Audio();
    sfxRef.current.pause();
    sfxRef.current.src = src;
    sfxRef.current.currentTime = 0;
    sfxRef.current.play().catch(() => {});
  };

  const handleSpeakPrompt = () => {
    if (!("speechSynthesis" in window) || !question.audioText) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(question.audioText);
    utterance.lang = question.audioLang || "en-US";
    utterance.rate = 0.95;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const handlePickTile = (tileId) => {
    if (status !== "idle" || pickedTileIds.includes(tileId)) return;
    setPickedTileIds((prev) => [...prev, tileId]);
  };

  const handleRemoveTile = (tileId) => {
    if (status !== "idle") return;
    setPickedTileIds((prev) => prev.filter((id) => id !== tileId));
  };

  const composedSentence = pickedTileIds
    .map((id) => tiles.find((t) => t.id === id)?.word)
    .filter(Boolean)
    .join(" ");

  const canSubmit = isWordBank ? pickedTileIds.length > 0 : Boolean(selected);

  const checkIsCorrect = () => {
    if (isWordBank) {
      const normalizedUser = normalizeText(composedSentence);
      const validList = Array.isArray(question.acceptedAnswers)
        ? question.acceptedAnswers
        : [question.displayAnswer || question.correctAnswer || ""];
      return validList.some((ans) => normalizeText(ans) === normalizedUser);
    }
    return selected === question.correctAnswer;
  };

  const handleCheck = () => {
    if (!canSubmit || status !== "idle") return;
    const isCorrect = checkIsCorrect();
    if (isCorrect) {
      setStatus("correct");
      playSound(SFX_CORRECT);
    } else {
      setStatus("wrong");
      playSound(SFX_WRONG);
      if (onLoseHeart) onLoseHeart();
    }
  };

  const correctAnswerDisplay = isWordBank
    ? question.displayAnswer || (question.acceptedAnswers?.[0] ?? "")
    : question.correctAnswer;

  const currentAnim = anims[status];
  const canRenderLottie = Boolean(LottieComponent && currentAnim);

  return (
    <div className="flex flex-1 flex-col justify-between">
      {/* Bagian Atas: Instruksi, Karakter Lottie + Speech Bubble */}
      <div className="px-4 pt-2">
        <h2 className="mb-5 text-xl font-extrabold tracking-tight text-slate-800">
          {question.instruction}
        </h2>

        <div className="mb-5 flex items-center gap-3">
          {/* Karakter Lottie */}
          <div className="h-28 w-28 shrink-0">
            {canRenderLottie ? (
              usesSrcProp ? (
                <LottieComponent
                  key={`${question.id}-${status}`}
                  src={currentAnim}
                  loop={status === "idle"}
                  autoplay={true}
                  className="h-full w-full"
                />
              ) : (
                <LottieComponent
                  key={`${question.id}-${status}`}
                  animationData={currentAnim}
                  loop={status === "idle"}
                  autoplay={true}
                  className="h-full w-full"
                />
              )
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-2xl bg-slate-100 text-3xl">
                🦉
              </div>
            )}
          </div>

          {/* Speech Bubble (Balon Kata) */}
          <div className="relative flex-1 rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-xs">
            <div className="absolute top-1/2 -left-2.5 h-4 w-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-slate-200 bg-white" />

            <div className="flex items-start gap-2.5">
              <button
                type="button"
                onClick={handleSpeakPrompt}
                title="Dengarkan pengucapan"
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-b-4 transition active:translate-y-0.5 active:border-b-0 ${
                  isSpeaking
                    ? "border-sky-700 bg-sky-500 text-white"
                    : "border-sky-300 bg-sky-100 text-sky-600 hover:bg-sky-200"
                }`}
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M11 5L6 9H2v6h4l5 4V5zm4.54 3.46a5 5 0 010 7.07l-1.41-1.41a3 3 0 000-4.24l1.41-1.42zm2.83-2.83a9 9 0 010 12.73l-1.41-1.41a7 7 0 000-9.9l1.41-1.42z" />
                </svg>
              </button>
              <p className="text-base font-bold leading-snug text-slate-700">
                {question.prompt}
              </p>
            </div>
          </div>
        </div>

        {/* Mode 1: Susun Potongan Kata (Word Bank) */}
        {isWordBank ? (
          <div className="space-y-5">
            {/* Area Kalimat yang Sedang Disusun */}
            <div className="min-h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-3">
              {pickedTileIds.length === 0 ? (
                <div className="flex h-16 items-center justify-center text-xs font-bold text-slate-400">
                  Ketuk kata di bawah untuk menyusun kalimat
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {pickedTileIds.map((id) => {
                    const tile = tiles.find((t) => t.id === id);
                    if (!tile) return null;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        disabled={status !== "idle"}
                        onClick={() => handleRemoveTile(tile.id)}
                        className="rounded-xl border-2 border-slate-200 border-b-4 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-2xs transition-all hover:border-rose-200 hover:bg-rose-50 active:translate-y-0.5 active:border-b-2 disabled:cursor-default"
                      >
                        {tile.word}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bank Pilihan Kata */}
            <div className="flex flex-wrap justify-center gap-2">
              {tiles.map((tile) => {
                const isUsed = pickedTileIds.includes(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    disabled={status !== "idle" || isUsed}
                    onClick={() => handlePickTile(tile.id)}
                    className={`rounded-xl border-2 border-b-4 px-3.5 py-2 text-sm font-bold transition-all ${
                      isUsed
                        ? "border-slate-200 bg-slate-200/70 text-transparent shadow-none"
                        : "border-slate-200 border-b-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:translate-y-0.5 active:border-b-2"
                    }`}
                  >
                    {tile.word}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Mode 2: Pilihan Ganda */
          <div className="space-y-3">
            {question.options.map((opt, idx) => {
              const isChosen = selected === opt;
              const isRight = opt === question.correctAnswer;

              let btnStyle =
                "border-slate-200 border-b-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:translate-y-1 active:border-b-2";
              let badgeStyle = "border-slate-200 text-slate-400";

              if (status === "idle" && isChosen) {
                btnStyle =
                  "border-sky-400 border-b-sky-500 bg-sky-50 text-sky-700 active:translate-y-1 active:border-b-2";
                badgeStyle = "border-sky-400 bg-sky-100 text-sky-600";
              } else if (status !== "idle") {
                if (isRight) {
                  btnStyle = "border-emerald-500 border-b-emerald-600 bg-emerald-50 text-emerald-800";
                  badgeStyle = "border-emerald-500 bg-emerald-100 text-emerald-700";
                } else if (isChosen) {
                  btnStyle = "border-rose-400 border-b-rose-500 bg-rose-50 text-rose-800";
                  badgeStyle = "border-rose-400 bg-rose-100 text-rose-700";
                } else {
                  btnStyle = "border-slate-100 border-b-slate-200 bg-slate-50 text-slate-400 opacity-60";
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={status !== "idle"}
                  onClick={() => setSelected(opt)}
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3.5 text-left text-sm font-bold transition-all ${btnStyle}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-extrabold ${badgeStyle}`}
                  >
                    {idx + 1}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Sheet Drawer */}
      <div
        className={`mt-6 border-t-2 p-4 transition-colors duration-200 ${
          status === "idle"
            ? "border-slate-200 bg-white"
            : status === "correct"
            ? "border-emerald-200 bg-emerald-100"
            : "border-rose-200 bg-rose-100"
        }`}
      >
        {status === "idle" ? (
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleCheck}
            className="w-full rounded-2xl border-b-4 border-emerald-700 bg-[#58CC02] py-3.5 text-sm font-extrabold tracking-wider text-white uppercase transition-all hover:bg-[#61E002] active:translate-y-1 active:border-b-0 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400 disabled:active:translate-y-0"
          >
            Periksa
          </button>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white font-black ${
                  status === "correct" ? "bg-[#58CC02]" : "bg-[#FF4B4B]"
                }`}
              >
                {status === "correct" ? "✓" : "✕"}
              </div>
              <div className="flex-1">
                <h3
                  className={`text-base font-extrabold ${
                    status === "correct" ? "text-emerald-800" : "text-rose-800"
                  }`}
                >
                  {status === "correct" ? "Luar biasa!" : "Jawaban yang benar:"}
                </h3>
                {status === "wrong" && (
                  <p className="text-sm font-bold text-rose-700">{correctAnswerDisplay}</p>
                )}
                {question.tip && (
                  <p
                    className={`mt-1 text-xs font-medium ${
                      status === "correct" ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {question.tip}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNext(status === "correct")}
              className={`w-full rounded-2xl border-b-4 py-3.5 text-sm font-extrabold tracking-wider text-white uppercase transition-all active:translate-y-1 active:border-b-0 ${
                status === "correct"
                  ? "border-emerald-700 bg-[#58CC02] hover:bg-[#61E002]"
                  : "border-rose-700 bg-[#FF4B4B] hover:bg-[#ff5c5c]"
              }`}
            >
              Lanjutkan
            </button>
          </div>
        )}
      </div>
    </div>
  );
}