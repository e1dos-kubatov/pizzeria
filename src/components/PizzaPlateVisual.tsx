import { useState } from 'react';
import { PIZZA_CATEGORY_LABELS } from '../utils/format';
import type { PizzaCategory } from '../types';

interface PizzaPlateVisualProps {
  src?: string;
  name: string;
  category: PizzaCategory;
  className?: string;
}

export function PizzaPlateVisual({ src, name, category, className = '' }: PizzaPlateVisualProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full bg-gradient-to-br from-[#F3EFE8] to-[#E8E2D7] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden ${className}`}
      role="img"
      aria-label={name}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-24 h-24 text-stone-400/70 mb-3"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="50" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="60" cy="60" r="40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
        <path d="M60 12V108M12 60H108M26 26L94 94M94 26L26 94" stroke="currentColor" strokeWidth="0.75" />
        <circle cx="46" cy="43" r="4.5" fill="#A61C1C" fillOpacity="0.35" />
        <circle cx="74" cy="48" r="5" fill="#A61C1C" fillOpacity="0.28" />
        <circle cx="54" cy="76" r="4" fill="#15803D" fillOpacity="0.32" />
        <circle cx="72" cy="72" r="4.5" fill="#A61C1C" fillOpacity="0.3" />
      </svg>
      <p className="text-xs font-medium text-stone-500 tracking-wide">
        {PIZZA_CATEGORY_LABELS[category]}
      </p>
      <p className="font-display text-base font-semibold text-[#1E2E26] mt-0.5 line-clamp-1 max-w-[220px]">
        {name}
      </p>
    </div>
  );
}
