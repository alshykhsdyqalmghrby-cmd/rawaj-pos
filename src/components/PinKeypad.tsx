/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ArrowLeft, Check, Delete } from "lucide-react";

interface PinKeypadProps {
  onKeyPress: (key: string | number) => void;
  onClear: () => void;
  onConfirm: () => void;
}

export const PinKeypad: React.FC<PinKeypadProps> = ({
  onKeyPress,
  onClear,
  onConfirm
}) => {
  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className="w-[240px] grid grid-cols-3 gap-2.5 mx-auto select-none">
      {/* Numbers 1-9 */}
      {keys.map((num) => (
        <button
          key={num}
          type="button"
          onClick={() => onKeyPress(num)}
          className="w-full aspect-square text-lg font-black bg-bg-card border border-neutral-800 hover:border-neutral-700 hover:bg-bg-card-hover rounded-2xl flex items-center justify-center transition-all duration-100 active:scale-90 text-slate-800 cursor-pointer select-none"
        >
          {num}
        </button>
      ))}

      {/* Backspace or Delete */}
      <button
        type="button"
        onClick={onClear}
        className="w-full aspect-square text-sm font-bold bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center transition-all duration-100 active:scale-90 cursor-pointer"
        title="تراجع"
      >
        <ArrowLeft size={18} />
      </button>

      {/* Number 0 */}
      <button
        type="button"
        onClick={() => onKeyPress(0)}
        className="w-full aspect-square text-lg font-black bg-bg-card border border-neutral-800 hover:border-neutral-700 hover:bg-bg-card-hover rounded-2xl flex items-center justify-center transition-all duration-100 active:scale-90 text-slate-800 cursor-pointer"
      >
        0
      </button>

      {/* Confirm Check */}
      <button
        type="button"
        onClick={onConfirm}
        className="w-full aspect-square bg-gradient-to-br from-amber-500 to-orange-650 hover:brightness-110 text-white font-black rounded-2xl flex items-center justify-center shadow-lg shadow-orange-600/10 transition-all duration-100 active:scale-90 cursor-pointer"
        title="تأكيد البصمة"
      >
        <Check size={20} className="font-extrabold" />
      </button>
    </div>
  );
};
