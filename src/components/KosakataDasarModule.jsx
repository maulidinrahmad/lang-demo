import React, { useEffect, useMemo, useRef, useState } from "react";
import { KOSAKATA_DASAR_TOPICS } from "../data/kosakataDasarData";
import { ALPHABET_ITEMS } from "../data/alphabetData";
import { useAuth } from "../context/AuthContext";

function speakText(text, { slow = false, onEnd } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    if (onEnd) onEnd();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = slow ? 0.65 : 0.95;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
}

function isLetterMatch(transcript, targetItem) {
  const cleaned = (transcript || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .trim();
  if (!cleaned) return false;

  const lowerLetter = targetItem.letter.toLowerCase();
  const hint = targetItem.spokenHint.toLowerCase();
  const tokens = cleaned.split(/\s+/);

  const aliasesByLetter = {
    a: ["a", "ay", "hey", "ei"],
    b: ["b", "bee", "be", "bi"],
    c: ["c", "see", "sea", "si"],
    d: ["d", "dee", "di"],
    e: ["e", "ee", "he", "i"],
    f: ["f", "eff", "ef"],
    g: ["g", "jee", "gee", "ji"],
    h: ["h", "aych", "aitch", "age", "eic"],
    i: ["i", "eye", "ai"],
    j: ["j", "jay", "jei"],
    k: ["k", "kay", "kei"],
    l: ["l", "el"],
    m: ["m", "em", "am"],
    n: ["n", "en", "an"],
    o: ["o", "oh", "owe", "ou"],
    p: ["p", "pee", "pea", "pi"],
    q: ["q", "kyoo", "cue", "queue", "kyu"],
    r: ["r", "ahr", "are", "ar"],
    s: ["s", "es", "ess"],
    t: ["t", "tee", "tea", "ti"],
    u: ["u", "yoo", "you", "yu"],
    v: ["v", "vee", "we", "vi"],
    w: ["w", "double yoo", "double u", "double you", "dabel yu"],
    x: ["x", "ex", "eks"],
    y: ["y", "why", "wai"],
    z: ["z", "zee", "zed", "zi"],
  };

  const validSet = new Set([
    lowerLetter,
    hint,
    ...(aliasesByLetter[lowerLetter] || []),
  ]);
  return validSet.has(cleaned) || tokens.some((tok) => validSet.has(tok));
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

function AlphabetGridPractice({ onAlphabetDone }) {
  const { recordLessonCompletion } = useAuth();
  const recognitionRef = useRef(null);
  const writeInputRef = useRef(null);

  const [selectedItem, setSelectedItem] = useState(ALPHABET_ITEMS[0]);
  const [isListening, setIsListening] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [statusNotif, setStatusNotif] = useState(null);
  const [writeValue, setWriteValue] = useState("");
  const [showWriteBox, setShowWriteBox] = useState(false);

  const SpeechRecognitionCtor =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const listenAndCheckItem = (item) => {
    setStatusNotif(null);
    setHeardText("");

    if (!SpeechRecognitionCtor) {
      setStatusNotif({
        ok: false,
        text: "Salah / Perangkat tidak mendukung pengenalan suara otomatis. Gunakan tombol Eja atau Tulis.",
      });
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognitionRef.current = recognition;

      setIsListening(true);

      recognition.onresult = async (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        setHeardText(transcript);
        const matched = isLetterMatch(transcript, item);

        if (matched) {
          setStatusNotif({
            ok: true,
            text: `Benar! Bacaan "${transcript}" sesuai untuk huruf ${item.letter} (${item.spokenHint}) • +5 XP`,
          });
          await recordLessonCompletion({
            lessonId: `alphabet-read-${item.letter.toLowerCase()}`,
            topicId: "kosakata-dasar:alphabet",
            earnedXp: 5,
            scorePercent: 100,
          });
        } else {
          setStatusNotif({
            ok: false,
            text: `Salah! Terdengar "${transcript || "-"}". Target huruf ${item.letter} (${item.spokenHint}). Klik Baca untuk mencoba lagi.`,
          });
        }
      };

      recognition.onerror = (event) => {
        setStatusNotif({
          ok: false,
          text:
            event.error === "not-allowed"
              ? "Salah! Izin mikrofon ditolak. Aktifkan izin mikrofon lalu klik Baca lagi."
              : "Salah! Suara bacaan belum tertangkap. Klik Baca dan ucapkan hurufnya.",
        });
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setStatusNotif({
        ok: false,
        text: "Salah! Gagal memulai penangkap suara.",
      });
    }
  };

  const handleBaca = (item = selectedItem) => {
    setSelectedItem(item);
    speakText(item.spokenHint, {
      slow: false,
      onEnd: () => {
        listenAndCheckItem(item);
      },
    });
  };

  const handleEja = () => {
    setStatusNotif({
      ok: true,
      text: `Eja huruf ${selectedItem.letter}: ${selectedItem.eja} (${selectedItem.spokenHint})`,
    });
    speakText(selectedItem.letter, { slow: true });
  };

  const handleTulis = () => {
    setShowWriteBox(true);
    setTimeout(() => writeInputRef.current?.focus(), 50);
  };

  const handleCheckWrite = async (e) => {
    e.preventDefault();
    const clean = writeValue.trim().toUpperCase();
    if (!clean) return;

    if (clean === selectedItem.letter) {
      setStatusNotif({
        ok: true,
        text: `Benar! Tulisan huruf ${selectedItem.letter} (${selectedItem.tulis}) tepat • +5 XP`,
      });
      await recordLessonCompletion({
        lessonId: `alphabet-write-${selectedItem.letter.toLowerCase()}`,
        topicId: "kosakata-dasar:alphabet",
        earnedXp: 5,
        scorePercent: 100,
      });
    } else {
      setStatusNotif({
        ok: false,
        text: `Salah! Kamu menulis "${writeValue}". Target tulisan: ${selectedItem.letter} (${selectedItem.tulis}).`,
      });
    }
  };

  const handleFinishAlphabetTopic = async () => {
    await recordLessonCompletion({
      lessonId: "kosakata-alphabet",
      topicId: "kosakata-dasar:alphabet",
      earnedXp: 15,
      scorePercent: 100,
    });
    if (onAlphabetDone) {
      onAlphabetDone({
        topicTitle: "Alphabet (A–Z)",
        xpEarned: 15,
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* Grid Abjad A-Z */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-700">
            Klik Huruf Lalu Tekan Baca
          </span>
          <span className="text-[11px] font-bold text-slate-400">
            A–Z ({ALPHABET_ITEMS.length} huruf)
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {ALPHABET_ITEMS.map((item) => {
            const isSelected = selectedItem.letter === item.letter;
            return (
              <button
                key={item.letter}
                type="button"
                onClick={() => {
                  setSelectedItem(item);
                  setWriteValue("");
                  setStatusNotif(null);
                  setHeardText("");
                }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 p-1.5 transition ${
                  isSelected
                    ? "border-slate-900 ring-2 ring-sky-300"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-base font-black text-slate-900 ${item.color}`}
                >
                  {item.letter}
                </span>
                <span className="mt-0.5 text-[10px] font-bold leading-tight text-slate-600">
                  {item.spokenHint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel Huruf Terpilih + Tombol Eja, Tulis, Baca */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl font-black text-slate-900 ${selectedItem.color}`}
            >
              {selectedItem.letter}
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-800">
                Huruf {selectedItem.letter} •{" "}
                <span className="text-sky-700">
                  &ldquo;{selectedItem.spokenHint}&rdquo;
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-500">
                Baca: {selectedItem.baca} • Tulis: {selectedItem.tulis}
              </div>
            </div>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
              isListening
                ? "animate-pulse bg-rose-100 text-rose-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {isListening ? "🎙️ Mendengarkan..." : "Siap"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleEja}
            className="rounded-xl border-2 border-amber-200 bg-amber-50 py-2 text-xs font-extrabold text-amber-800 hover:bg-amber-100"
          >
            🔤 Eja
          </button>
          <button
            type="button"
            onClick={handleTulis}
            className="rounded-xl border-2 border-purple-200 bg-purple-50 py-2 text-xs font-extrabold text-purple-800 hover:bg-purple-100"
          >
            ✍️ Tulis
          </button>
          <button
            type="button"
            onClick={() => handleBaca(selectedItem)}
            className={`rounded-xl border-2 py-2 text-xs font-extrabold transition ${
              isListening
                ? "border-rose-300 bg-rose-50 text-rose-800"
                : "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100"
            }`}
          >
            {isListening ? "🎙️ Menyimak..." : "🔊 Baca"}
          </button>
        </div>

        {showWriteBox && (
          <form onSubmit={handleCheckWrite} className="mt-3 flex gap-2">
            <input
              ref={writeInputRef}
              type="text"
              maxLength={3}
              value={writeValue}
              onChange={(e) => setWriteValue(e.target.value)}
              placeholder={`Ketik huruf ${selectedItem.letter}...`}
              className="flex-1 rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-extrabold uppercase text-slate-800 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-sky-700"
            >
              Cek Tulis
            </button>
          </form>
        )}

        {heardText && (
          <p className="mt-2 text-[11px] font-semibold text-slate-500">
            Suara tertangkap:{" "}
            <span className="font-bold text-slate-700">
              &ldquo;{heardText}&rdquo;
            </span>
          </p>
        )}

        {statusNotif && (
          <div
            className={`mt-2.5 rounded-xl border p-2.5 text-xs font-extrabold ${
              statusNotif.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {statusNotif.text}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleFinishAlphabetTopic}
        className="w-full rounded-2xl border-b-4 border-sky-700 bg-[#1CB0F6] py-3 text-sm font-extrabold tracking-wider text-white uppercase transition hover:bg-[#23b9ff] active:translate-y-0.5 active:border-b-0"
      >
        SELESAIKAN TOPIK ABJAD & SIMPAN
      </button>
    </div>
  );
}

export default function KosakataDasarModule({ onCompleteSession }) {
  const { profile, recordLessonCompletion } = useAuth();
  const typingInputRef = useRef(null);

  const [selectedTopicId, setSelectedTopicId] = useState(
    KOSAKATA_DASAR_TOPICS[0].id
  );
  const [itemIndex, setItemIndex] = useState(0);
  const [exerciseMode, setExerciseMode] = useState("choice"); // "choice" | "typing" | "spelling"
  const [spellingInputType, setSpellingInputType] = useState("typing"); // "typing" | "choice"
  const [selectedOption, setSelectedOption] = useState("");
  const [typedAnswer, setTypedAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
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

  useEffect(() => {
    if (
      activeTopic.id !== "alphabet" &&
      exerciseMode === "spelling" &&
      currentItem?.spelling &&
      !feedback
    ) {
      const timer = setTimeout(() => {
        speakText(currentItem.spelling, { slow: true });
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [activeTopic.id, exerciseMode, currentItem, feedback]);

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
        message: `Benar! "${currentItem.word}" (${currentItem.meaning}) • +10 XP`,
      });
    } else {
      setFeedback({
        ok: false,
        message: `Salah! Ejaan: ${currentItem.spelling} → Jawaban: "${currentItem.word}" (${currentItem.meaning})`,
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
      {/* Header Modul 1 & Pemilih Topik */}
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
            {activeTopic.id === "alphabet"
              ? "Grid A–Z"
              : `Item ${itemIndex + 1}/${activeTopic.items.length}`}
          </span>
        </div>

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
                      active ? "bg-white/20 text-white" : "bg-emerald-600 text-white"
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

      {/* Mode Khusus Abjad A-Z */}
      {activeTopic.id === "alphabet" ? (
        <AlphabetGridPractice onAlphabetDone={onCompleteSession} />
      ) : (
        <>
          {/* Kartu Kosakata + Tombol Eja, Tulis, Baca */}
          {currentItem && (
            <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                    {exerciseMode === "spelling"
                      ? "Latihan Dengar Ejaan"
                      : "Kata & Arti"}
                  </span>
                  <div className="text-xl font-black text-slate-800">
                    {hideSpellingClue
                      ? "Dengarkan ejaan huruf..."
                      : currentItem.word}
                  </div>
                  <div className="text-sm font-bold text-emerald-700">
                    {hideSpellingClue
                      ? "Arti disembunyikan saat menebak ejaan"
                      : `Arti: ${currentItem.meaning}`}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseMode("spelling");
                      setFeedback(null);
                      speakText(currentItem.spelling, { slow: true });
                    }}
                    className="rounded-xl border-2 border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 hover:bg-amber-100"
                  >
                    🔤 Eja
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseMode("typing");
                      setFeedback(null);
                      setTimeout(() => typingInputRef.current?.focus(), 50);
                    }}
                    className="rounded-xl border-2 border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-extrabold text-purple-800 hover:bg-purple-100"
                  >
                    ✍️ Tulis
                  </button>
                  {!hideSpellingClue && (
                    <button
                      type="button"
                      onClick={() => speakText(currentItem.word, { slow: false })}
                      className="rounded-xl border-2 border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-extrabold text-sky-700 hover:bg-sky-100"
                    >
                      🔊 Baca
                    </button>
                  )}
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

          {/* Switcher Mode Latihan */}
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

          {currentItem && exerciseMode === "typing" && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-600">
                Ketik kata Inggris atau artinya ({currentItem.spelling}):
              </label>
              <input
                ref={typingInputRef}
                type="text"
                disabled={Boolean(feedback)}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="Ketik jawaban di sini..."
                className="w-full rounded-2xl border-2 border-slate-200 px-3.5 py-3 text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
              />
            </div>
          )}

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
        </>
      )}
    </div>
  );
}