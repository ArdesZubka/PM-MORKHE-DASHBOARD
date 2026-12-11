import React from 'react';
import { Check } from 'lucide-react';
import { DraftStatus } from '../utils/creationDraft';

export default function CreationDraftStatus({ status, onDiscard }: { status: DraftStatus; onDiscard?: () => void }) {
  return (
    <div className={status || onDiscard ? "ml-auto flex max-w-full flex-wrap items-center justify-end gap-x-2 gap-y-1" : "absolute"}>
      <span role="status" className={status ? 'inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800' : ''}>
        {status && (
          <>
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {status === 'saved' ? 'Draf tersimpan' : 'Draf tersimpan untuk sesi ini'}
          </>
        )}
      </span>
      {onDiscard && (
        <button
          type="button"
          onClick={onDiscard}
          className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-600"
        >
          Buang draf
        </button>
      )}
    </div>
  );
}
