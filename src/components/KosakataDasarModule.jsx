import React, { useEffect, useMemo, useState } from "react";
import { KOSAKATA_DASAR_TOPICS } from "../data/kosakataDasarData";
import { useAuth } from "../context/AuthContext";

function speakText(text, { slow = false } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = slow ? 0.65 : 0.95;
  window.speechSynthesis.speak(utterance);
}

function buildWordOptions(topic, currentItem) {
  const pool = (topic?.items || [])
    .map((it) => it.word)
    .filter((w) => w && w !== currentItem?.word);

  const fallbackPool = ["Apple", "Book", "Cat", "Dog", "Sun", "Water"];
  const combined = Array.from(new Set([...pool, ...fallbackPool]));
  const distractors = combined.slice(0, 3);

  const options = [currentItem.word, ...distractors];
  const shift = (currentItem.word?.length || 0) % options.length;
  return options.map((_, idx) => options[(idx + shift) % options.length]);
}

export default function KosakataDasarModule({ onCompleteSession }) {
  const { profile, recordLessonCompletion } = useAuth();

  const [selectedTopicId, setSelectedTopicId] = useState(KOSAKATA_DASAR_TOPICS[0].id);
  const [itemIndex, setItemIndex] = useState(0);
  const [exerciseMode, setExerciseMode] = useState("choice"); // "choice" | "typing" | "spelling"
  const [spellingInputType, setSpellingInputType] = useState("typing"); // "typing" | "choice"
  const [selectedOption, setSelectedOption] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [feedback, setFeedback] = useState(null); // null | { ok: boolean, message: string }
  const [earnedXpInTopic, setEarnedXpInTopic] = useState(0);

  const completedLessonSet = useMemo(
    () =>
      new Set(
        Array.isArray(profile?.completedLessons) ? profile.completedLessons : []
      ),
    [profile?.completedLessons]
  );

  const activeTopic = useMemo(
    () =>
      KOSAKATA_DASAR_TOPICS.find((t) => t.id === selectedTopicId) ||
      KOSAKATA_DASAR_TOPICS[0],
    [selectedTopicId]
  );

  const currentItem = activeTopic.items[itemIndex] || activeTopic.items[0];

  const spellingWordOptions = useMemo(
    () => buildWordOptions(activeTopic, currentItem),
    [activeTopic, currentItem]
  );

  // Putar audio ejaan huruf otomatis saat masuk ke mode Dengar & Eja atau ganti item
  useEffect(() => {
    if (exerciseMode === "spelling" && currentItem?.spelling && !feedback) {
      const timer = setTimeout(() => {
        speakText(currentItem.spelling, { slow: true });
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [exerciseMode, currentItem, feedback]);

  const resetAnswerState = () => {
    setSelectedOption("");
    setTypedAnswer("");
    setFeedback(null);
  };

  const handleSelectTopic = (topicId) => {
    setSelectedTopicId(topicId);
    setItemIndex(0);
    resetAnswerState();
    setEarnedXpInTopic(0);
  };

  const handleSwitchMode = (nextMode) => {
    setExerciseMode(nextMode);
    resetAnswerState();
  };

  const handleCheckAnswer = () => {
    if (!currentItem) return;

    let isCorrect = false;

    if (exerciseMode === "choice") {
      isCorrect = selectedOption === currentItem.meaning;
    } else if (exerciseMode === "typing") {
      const cleanInput = typedAnswer.trim().toLowerCase();
      isCorrect =
        cleanInput === currentItem.word.toLowerCase() ||
        cleanInput === currentItem.meaning.toLowerCase();
    } else if (exerciseMode === "spelling") {
      const candidate =
        spellingInputType === "typing" ? typedAnswer.trim() : selectedOption;
      isCorrect = candidate.toLowerCase() === currentItem.word.toLowerCase();
    }

    if (isCorrect) {
      setEarnedXpInTopic((prev) => prev + 10);
      setFeedback({
        ok: true,
        message: `Tepat! Kata: "${currentItem.word}" (${currentItem.meaning}) • +10 XP`,
      });
    } else {
      setFeedback({
        ok: false,
        message: `Belum tepat. Ejaan: ${currentItem.spelling} → Kata: "${currentItem.word}" (${currentItem.meaning})`,
      });
    }
  };

  const handleNextItem = async () => {
    const isLastItem = itemIndex + 1 >= activeTopic.items.length;

    if (!isLastItem) {
      setItemIndex((prev) => prev + 1);
      resetAnswerState();
      return;
    }

    const finalXp = Math.max(10, earnedXpInTopic);
    await recordLessonCompletion({
      lessonId: `kosakata-${activeTopic.id}`,
      topicId: `kosakata-dasar:${activeTopic.id}`,
      earnedXp: finalXp,
      scorePercent: 100,
    });

    resetAnswerState();
    setItemIndex(0);
    setEarnedXpInTopic(0);

    if (onCompleteSession) {
      onCompleteSession({
        topicTitle: activeTopic.title,
        xpEarned: finalXp,
      });
    }
  };

  const canCheck =
    exerciseMode === "choice"
      ? Boolean(selectedOption)
      : exerciseMode === "typing"
      ? Boolean(typedAnswer.trim())
      : spellingInputType === "typing"
      ? Boolean(typedAnswer.trim())
      : Boolean(selectedOption);

  const hideSpellingClue = exerciseMode === "spelling" && !feedback;

  return (
    <div className="flex flex-1 flex-col space-y-4 px-4 pb-5">
      {/* Header Modul 1 */}
      <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-sky-700 uppercase">
              Modul 1 • Kosakata Dasar
            </p>
            <h2 className="text-base font-extrabold text-slate-800">
              {activeTopic.title}
            </h2>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-600 shadow-2xs">
            Item {itemIndex + 1}/{activeTopic.items.length}
          </span>
        </div>

        {/* Pilihan 10 Topik Fondasi + Indikator Selesai */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {KOSAKATA_DASAR_TOPICS.map((topic) => {
            const active = topic.id === activeTopic.id;
            const isCompleted = completedLessonSet.has(`kosakata-${topic.id}`);

            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => handleSelectTopic(topic.id)}
                className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold transition ${
                  active
                    ? "bg-sky-600 text-white"
                    : isCompleted
                    ? "border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{topic.title.split(" (")[0]}</span>
                {isCompleted && (
                  <span
                    className={`rounded-full px-1 text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ringkasan 4 Tahu: Tulis, Baca, Eja, Arti + Tombol Audio */}
      {currentItem && (
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                {exerciseMode === "spelling" ? "Latihan Dengar Ejaan" : "Tulis & Arti"}
              </span>
              <div className="text-xl font-black text-slate-800">
                {hideSpellingClue ? "Dengarkan ejaan huruf..." : currentItem.word}
              </div>
              <div className="text-sm font-bold text-emerald-700">
                {hideSpellingClue
                  ? "Arti disembunyikan saat menebak ejaan"
                  : `Arti: ${currentItem.meaning}`}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {!hideSpellingClue && (
                <button
                  type="button"
                  onClick={() => speakText(currentItem.word, { slow: false })}
                  className="rounded-xl border-2 border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-extrabold text-sky-700 hover:bg-sky-100"
                >
                  🔊 Baca
                </button>
              )}
              <button
                type="button"
                onClick={() => speakText(currentItem.spelling, { slow: true })}
                className="rounded-xl border-2 border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 hover:bg-amber-100"
              >
                🔤 {exerciseMode === "spelling" ? "Ulangi Eja" : "Eja"}
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-xs">
            <div className="rounded-xl bg-slate-50 p-2">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase">
                Cara Baca
              </div>
              <div className="mt-0.5 font-bold text-slate-700">
                {hideSpellingClue ? "• • •" : currentItem.pronunciation}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase">
                Cara Eja
              </div>
              <div className="mt-0.5 font-extrabold tracking-wide text-slate-700">
                {hideSpellingClue
                  ? `${currentItem.spelling.split(" - ").length} huruf dieja`
                  : currentItem.spelling}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode Latihan: Pilihan, Ketik, dan Dengar & Eja */}
      <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => handleSwitchMode("choice")}
          className={`rounded-lg py-1.5 text-[11px] font-extrabold transition ${
            exerciseMode === "choice"
              ? "bg-white text-slate-800 shadow-2xs"
              : "text-slate-500"
          }`}
        >
          Pilihan Arti
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode("typing")}
          className={`rounded-lg py-1.5 text-[11px] font-extrabold transition ${
            exerciseMode === "typing"
              ? "bg-white text-slate-800 shadow-2xs"
              : "text-slate-500"
          }`}
        >
          Ketik Kata
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode("spelling")}
          className={`rounded-lg py-1.5 text-[11px] font-extrabold transition ${
            exerciseMode === "spelling"
              ? "bg-white text-amber-800 shadow-2xs"
              : "text-slate-500"
          }`}
        >
          Dengar & Eja
        </button>
      </div>

      {/* Konten Latihan Pilihan Arti */}
      {currentItem && exerciseMode === "choice" && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-600">
            Pilih arti yang tepat untuk{" "}
            <span className="font-extrabold text-slate-800">
              &ldquo;{currentItem.word}&rdquo;
            </span>
            :
          </p>
          {currentItem.options.map((opt, idx) => {
            const isSelected = selectedOption === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => setSelectedOption(opt)}
                className={`flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-3.5 py-2.5 text-left text-sm font-bold transition ${
                  isSelected
                    ? "border-sky-500 bg-sky-50 text-sky-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-500">
                  {idx + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Konten Latihan Ketik Kata */}
      {currentItem && exerciseMode === "typing" && (
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-600">
            Ketik kata Inggris atau artinya ({currentItem.spelling}):
          </label>
          <input
            type="text"
            disabled={Boolean(feedback)}
            value={typedAnswer}
            onChange={(e) => setTypedAnswer(e.target.value)}
            placeholder="Ketik jawaban di sini..."
            className="w-full rounded-2xl border-2 border-slate-200 px-3.5 py-3 text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
          />
        </div>
      )}

      {/* Konten Latihan Menebak Kata Setelah Mendengarkan Ejaan Huruf */}
      {currentItem && exerciseMode === "spelling" && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-600">
              Kata apa yang dieja barusan?
            </p>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[10px] font-extrabold">
              <button
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => {
                  setSpellingInputType("typing");
                  setSelectedOption("");
                }}
                className={`rounded-md px-2 py-1 ${
                  spellingInputType === "typing"
                    ? "bg-white text-slate-800 shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                Ketik
              </button>
              <button
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => {
                  setSpellingInputType("choice");
                  setTypedAnswer("");
                }}
                className={`rounded-md px-2 py-1 ${
                  spellingInputType === "choice"
                    ? "bg-white text-slate-800 shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                Pilihan
              </button>
            </div>
          </div>

          {spellingInputType === "typing" ? (
            <input
              type="text"
              disabled={Boolean(feedback)}
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder="Ketik kata bahasa Inggris yang dieja..."
              className="w-full rounded-2xl border-2 border-amber-300 bg-amber-50/30 px-3.5 py-3 text-sm font-bold text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          ) : (
            <div className="space-y-2">
              {spellingWordOptions.map((wordOpt, idx) => {
                const isSelected = selectedOption === wordOpt;
                return (
                  <button
                    key={wordOpt}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(wordOpt)}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-3.5 py-2.5 text-left text-sm font-bold transition ${
                      isSelected
                        ? "border-amber-500 bg-amber-50 text-amber-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-500">
                      {idx + 1}
                    </span>
                    <span>{wordOpt}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-2xl border p-3 text-xs font-extrabold ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Tombol Aksi Utama */}
      <div className="mt-auto pt-2">
        {!feedback ? (
          <button
            type="button"
            disabled={!canCheck}
            onClick={handleCheckAnswer}
            className="w-full rounded-2xl border-b-4 border-emerald-700 bg-[#58CC02] py-3 text-sm font-extrabold tracking-wider text-white uppercase transition hover:bg-[#61E002] disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400 active:translate-y-0.5 active:border-b-0"
          >
            PERIKSA
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNextItem}
            className="w-full rounded-2xl border-b-4 border-sky-700 bg-[#1CB0F6] py-3 text-sm font-extrabold tracking-wider text-white uppercase transition hover:bg-[#23b9ff] active:translate-y-0.5 active:border-b-0"
          >
            {itemIndex + 1 < activeTopic.items.length
              ? "LANJUTKAN"
              : "SELESAIKAN TOPIK & SIMPAN"}
          </button>
        )}
      </div>
    </div>
  );
}