import React from 'react';
import { formatFileSize, getFileIcon } from '../lib/utils';

export default function TransferComplete({ file, onReset }) {
  if (!file) return null;
  const download = () => {
    const a = document.createElement('a');
    a.href = file.url; a.download = file.name; a.click();
  };
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <div className="text-center">
        <h3 className="font-semibold text-lg text-white">Transfer Complete</h3>
        <p className="text-sm text-zinc-400 mt-1">File received successfully</p>
      </div>
      <div className="flex gap-3 w-full">
        <button onClick={download} className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-semibold text-sm">Download</button>
        <button onClick={onReset} className="px-5 py-3 rounded-xl bg-zinc-800 text-zinc-300 text-sm">New Transfer</button>
      </div>
    </div>
  );
}
