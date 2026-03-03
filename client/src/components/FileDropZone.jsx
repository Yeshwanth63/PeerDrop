import React, { useState, useRef, useCallback } from 'react';
import { formatFileSize, getFileIcon } from '../lib/utils';

export default function FileDropZone({ onFileSelect, disabled }) {
  const [drag, setDrag] = useState(false);
  const [file, setFile] = useState(null);
  const inp = useRef(null);

  const pick = (f) => { setFile(f); onFileSelect?.(f); };

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDrag(false);
    if (!disabled && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]);
  }, [disabled, onFileSelect]);

  return (
    <div
      className={`border-2 border-dashed rounded-2xl p-8 cursor-pointer transition-all
        ${drag ? 'border-emerald-500 bg-emerald-500/5' : 'border-zinc-700 hover:border-zinc-500'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onDragOver={(e) => { e.preventDefault(); !disabled && setDrag(true); }}
      onDragLeave={(e) => { e.preventDefault(); setDrag(false); }}
      onDrop={onDrop}
      onClick={() => !disabled && inp.current?.click()}
      role="button" tabIndex={0} aria-label="Drop files here or click to select"
    >
      <input ref={inp} type="file" className="hidden" disabled={disabled}
        onChange={(e) => e.target.files[0] && pick(e.target.files[0])}/>
      {file ? (
        <div className="flex items-center gap-4">
          <span className="text-4xl">{getFileIcon(file.type)}</span>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate text-zinc-50">{file.name}</p>
            <p className="text-xs text-zinc-400 mt-0.5">{formatFileSize(file.size)}</p>
          </div>
          <button onClick={(e) => { e.stopPropagation(); setFile(null); inp.current.value=''; }}
            className="p-1.5 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      ) : (
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center mb-3">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-emerald-400">
              <path d="M12 16V4M12 4L8 8M12 4L16 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M4 14V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="text-sm text-zinc-200 font-medium">Drop a file here</p>
          <p className="text-xs text-zinc-500 mt-1">or click to browse</p>
        </div>
      )}
    </div>
  );
}
