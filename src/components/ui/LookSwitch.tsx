import React from 'react';
import { useLookMode, setLookMode } from '../../lib/lookMode';

// Deutscher Kommentar: Schieberegler oben, schaltet zwischen klassischer und neuer Optik um (Vorschau-Hilfe)
export const LookSwitch: React.FC = () => {
  const mode = useLookMode();
  const modern = mode === 'new';
  return (
    <div className="fixed z-[1200] bottom-20 left-4 md:bottom-auto md:left-auto md:top-1 md:right-4 flex items-center gap-2 rounded-full bg-white/95 backdrop-blur border border-stone-300 shadow-lg px-3 py-1 text-[11px] font-bold text-stone-700 select-none">
      <button type="button" onClick={() => setLookMode('classic')} className={modern ? 'text-stone-400 hover:text-stone-700' : 'text-[#0A1128]'}>Klasično</button>
      <button
        type="button"
        role="switch"
        aria-checked={modern}
        aria-label="Klasična ali nova podoba"
        onClick={() => setLookMode(modern ? 'classic' : 'new')}
        className={`relative w-11 h-6 rounded-full transition-colors ${modern ? 'bg-[#FEBA4F]' : 'bg-stone-300'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${modern ? 'translate-x-5' : ''}`} />
      </button>
      <button type="button" onClick={() => setLookMode('new')} className={modern ? 'text-[#0A1128]' : 'text-stone-400 hover:text-stone-700'}>Nova</button>
    </div>
  );
};
