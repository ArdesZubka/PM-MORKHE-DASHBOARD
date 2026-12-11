import { useEffect, useId, useRef, type ReactNode } from 'react';

interface CreationDraftBannerProps {
  kind: 'tugas' | 'proyek';
  choosing: boolean;
  details?: ReactNode;
  onResume: () => void;
  onResumeExisting?: () => void;
  onStartNew: () => void;
  onCancel: () => void;
}

export default function CreationDraftBanner({ kind, choosing, details, onResume, onResumeExisting = onResume, onStartNew, onCancel }: CreationDraftBannerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const modal = dialog.current;
    if (choosing && modal && !modal.open) modal.showModal();
    if (!choosing && modal?.open) modal.close();
  }, [choosing]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3">
        <div className="min-w-0 space-y-1 text-xs text-indigo-900">
          <p className="font-semibold">Draf {kind} tersimpan</p>
          {details}
        </div>
        <button type="button" onClick={onResume} className="cursor-pointer rounded-full border border-morkhe-purple bg-white px-4 py-2 text-xs font-bold text-morkhe-purple hover:bg-indigo-50">
          Lanjutkan draf {kind}
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby={titleId} onCancel={onCancel}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/40">
        <h2 id={titleId} className="text-base font-bold">Draf {kind} masih tersimpan</h2>
        <p className="mt-2 text-sm text-gray-600">Lanjutkan isian sebelumnya atau buang draf untuk memulai {kind} baru.</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
          <button type="button" autoFocus onClick={onResumeExisting} className="cursor-pointer rounded-full bg-morkhe-purple px-4 py-2 text-white">Lanjutkan draf</button>
          <button type="button" onClick={onStartNew} className="cursor-pointer rounded-full border border-red-200 px-4 py-2 text-red-700 hover:bg-red-50">Buang draf dan mulai baru</button>
          <button type="button" onClick={onCancel} className="cursor-pointer rounded-full bg-gray-100 px-4 py-2 text-gray-700">Batal</button>
        </div>
      </dialog>
    </>
  );
}
