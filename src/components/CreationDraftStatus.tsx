import React from 'react';
import { Check } from 'lucide-react';
import { DraftStatus } from '../utils/creationDraft';

export default function CreationDraftStatus({ status }: { status: DraftStatus }) {
  return (
    <span role="status" className={status ? 'inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800' : ''}>
      {status && (
        <>
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {status === 'saved' ? 'Draf tersimpan' : 'Draf tersimpan untuk sesi ini'}
        </>
      )}
    </span>
  );
}
