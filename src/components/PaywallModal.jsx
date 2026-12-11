import React from "react";
import { useAuth } from "../context/AuthContext";
import { SUBSCRIPTION_TIERS } from "../services/accessService";

export default function PaywallModal({
  isOpen,
  title = "Konten Khusus Subscription",
  description = "Buka akses penuh ke level lanjutan 4 Tahu, daftar hafalan A–Z lengkap, dan latihan lanjutan TRINGLIS.",
  targetItemName,
  onClose,
  onUnlocked,
}) {
  const { profile, setSubscriptionStatus } = useAuth();

  if (!isOpen) return null;

  const handleActivateTrialSubscription = () => {
    setSubscriptionStatus(SUBSCRIPTION_TIERS.SUBSCRIPTION);
    if (onUnlocked) onUnlocked();
    if (onClose) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-slate-200 border-b-4 bg-white p-5 shadow-xl">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
          <span>TRINGLIS PLUS / SUBSCRIPTION</span>
        </div>

        <h3 id="paywall-title" className="text-xl font-extrabold text-slate-800">
          {title}
        </h3>

        {targetItemName && (
          <p className="mt-1 text-xs font-bold text-sky-700">
            Materi dipilih: {targetItemName}
          </p>
        )}

        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          {description}
        </p>

        <ul className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 text-xs font-bold text-slate-700">
          <li>• Akses penuh level lanjutan pada konsep 4 Tahu (Baca, Eja, Tulis, Arti)</li>
          <li>• Perluasan setor hafalan kosakata A–Z (setelah huruf A–D gratis)</li>
          <li>• Sinkronisasi progres akun di berbagai perangkat</li>
        </ul>

        <p className="mt-3 text-[11px] text-slate-500">
          Akun aktif: <strong className="text-slate-700">{profile?.email}</strong>
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleActivateTrialSubscription}
            className="w-full rounded-2xl border-b-4 border-sky-700 bg-sky-500 py-3 text-sm font-extrabold tracking-wider text-white uppercase transition hover:bg-sky-600 active:translate-y-0.5 active:border-b-0"
          >
            Aktifkan Akses Uji Coba
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border-2 border-slate-200 py-2.5 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
          >
            Nanti Saja
          </button>
        </div>
      </div>
    </div>
  );
}