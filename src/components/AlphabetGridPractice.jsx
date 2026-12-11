import React, { useRef, useState } from "react";
import { ALPHABET_ITEMS } from "../data/alphabetData";
import { useAuth } from "../context/AuthContext";

function speak(text, { slow = false } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = slow ? 0.65 : 0.95;
  window.speechSynthesis.speak(utter);
}

function isLetterMatch(transcript, targetItem) {
  const cleaned = (transcript || "").toLowerCase().replace(/[^a-z\s]/g, " ").trim();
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
    k: ["k", "kay", "kei", "k"],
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

  const validSet = new Set([lowerLetter, hint, ...(aliasesByLetter[lowerLetter] || [])]);
  return validSet.has(cleaned) || tokens.some((tok) => validSet.has(tok));
}

export default function AlphabetGridPractice() {
  const { recordLessonCompletion } = useAuth();
  const recognitionRef = useRef(null);
  const writeInputRef = useRef(null);

  const [selectedItem, setSelectedItem] = useState(ALPHABET_ITEMS[0]);
  const [isRecording, setIsRecording] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [statusNotif, setStatusNotif] = useState(null); // { ok: boolean, text: string }
  const [writeValue, setWriteValue] = useState("");
  const [showWriteBox, setShowWriteBox] = useState(false);

  const SpeechRecognitionCtor =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const startRecordingForItem = (item) => {
    setStatusNotif(null);
    setHeardText("");

    if (!SpeechRecognitionCtor) {
      setStatusNotif({
        ok: false,
        text: "Browser belum mendukung perekam suara otomatis. Gunakan tombol Eja/Baca/Tulis atau uji ketik.",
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

      setIsRecording(true);

      recognition.onresult = async (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        setHeardText(transcript);
        const matched = isLetterMatch(transcript, item);

        if (matched) {
          setStatusNotif({
            ok: true,
            text: `Benar! Kamu mengucapkan "${transcript}" untuk huruf ${item.letter} (${item.spokenHint}) • +5 XP`,
          });
          await recordLessonCompletion({
            lessonId: `alphabet-speech-${item.letter.toLowerCase()}`,
            topicId: "kosakata-dasar:alphabet",
            earnedXp: 5,
            scorePercent: 100,
          });
        } else {
          setStatusNotif({
            ok: false,
            text: `Salah! Terdengar "${transcript || "-"}". Target huruf ${item.letter} (${item.spokenHint}). Coba ucapkan lagi.`,
          });
        }
      };

      recognition.onerror = (event) => {
        setStatusNotif({
          ok: false,
          text:
            event.error === "not-allowed"
              ? "Akses mikrofon ditolak. Izinkan mikrofon di browser untuk merekam ucapan."
              : "Suara belum tertangkap jelas. Tekan huruf atau tombol Ucapkan lagi.",
        });
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch {
      setIsRecording(false);
      setStatusNotif({
        ok: false,
        text: "Gagal memulai perekam suara. Pastikan izin mikrofon aktif.",
      });
    }
  };

  const handleSelectLetter = (item) => {
    setSelectedItem(item);
    setWriteValue("");
    startRecordingForItem(item);
  };

  const handleEja = () => {
    setStatusNotif({
      ok: true,
      text: `Eja huruf ${selectedItem.letter}: ${selectedItem.eja} (${selectedItem.spokenHint})`,
    });
    speak(selectedItem.letter, { slow: true });
  };

  const handleBaca = () => {
    setStatusNotif({
      ok: true,
      text: `Baca huruf ${selectedItem.letter}: ${selectedItem.baca}`,
    });
    speak(selectedItem.spokenHint, { slow: false });
  };

  const handleTulis = () => {
    setShowWriteBox(true);
    setTimeout(() => writeInputRef.current?.focus(), 50);
  };

  const handleCheckWrite = (e) => {
    e.preventDefault();
    const clean = writeValue.trim().toUpperCase();
    if (!clean) return;

    if (clean === selectedItem.letter) {
      setStatusNotif({
        ok: true,
        text: `Benar! Tulisan huruf ${selectedItem.letter} sudah sesuai.`,
      });
    } else {
      setStatusNotif({
        ok: false,
        text: `Salah! Kamu menulis "${writeValue}". Target tulisan: "${selectedItem.letter}" (${selectedItem.tulis}).`,
      });
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Grid Abjad A-Z */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-700">
            Klik Huruf untuk Mengucapkan
          </span>
          <span className="text-[11px] font-bold text-slate-400">
            A–Z ({ALPHABET_ITEMS.length} huruf)
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {ALPHABET_ITEMS.map((item) => {
            const isSelected = selectedItem.letter === item.letter;
            return (
              <button
                key={item.letter}
                type="button"
                onClick={() => handleSelectLetter(item)}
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

      {/* Panel Kontrol Huruf Terpilih: Ucapkan, Eja, Tulis, Baca */}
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
                <span className="text-sky-700">&ldquo;{selectedItem.spokenHint}&rdquo;</span>
              </div>
              <div className="text-xs font-semibold text-slate-500">
                Baca: {selectedItem.baca} • Tulis: {selectedItem.tulis}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startRecordingForItem(selectedItem)}
            className={`rounded-xl border-b-4 px-3 py-2 text-xs font-extrabold text-white transition ${
              isRecording
                ? "border-rose-800 bg-rose-600 animate-pulse"
                : "border-emerald-800 bg-[#58CC02] hover:bg-[#61E002]"
            }`}
          >
            {isRecording ? "🎙️ Merekam..." : "🎙️ Ucapkan"}
          </button>
        </div>

        {/* Tombol Eja, Tulis, Baca */}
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
            onClick={handleBaca}
            className="rounded-xl border-2 border-sky-200 bg-sky-50 py-2 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
          >
            🔊 Baca
          </button>
        </div>

        {/* Kolom Latihan Tulis */}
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
            Hasil rekaman suara: <span className="font-bold text-slate-700">&ldquo;{heardText}&rdquo;</span>
          </p>
        )}

        {/* Notifikasi Benar / Salah */}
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
    </div>
  );
}