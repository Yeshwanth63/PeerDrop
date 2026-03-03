import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function QRDisplay({ value, size = 180 }) {
  return (
    <div className="relative inline-flex flex-col items-center gap-4">
      <div className="absolute -inset-8 bg-emerald-500/10 rounded-full blur-2xl"/>
      <div className="relative p-4 bg-white rounded-3xl shadow-2xl shadow-emerald-500/10">
        <QRCodeSVG value={value} size={size} bgColor="#fff" fgColor="#09090b" level="M"/>
      </div>
      <p className="text-xs text-zinc-400 text-center max-w-[220px]">
        Scan with your phone camera to connect
      </p>
    </div>
  );
}
