import React, { useEffect, useRef, useState } from 'react';
import { ListMusic, Music, Pause, Play, Repeat1, Shuffle, SkipForward, X } from 'lucide-react';

export const tracks = [
  { title: 'Forest Lo-Fi', file: 'forest-lofi' },
  { title: 'Rain on Cedar', file: 'rain-on-cedar' },
  { title: 'Golden Hour', file: 'golden-hour' },
];

export default function LofiMenu({ index, select, next, mode, setMode, playing, toggle, error, onOpen }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!root.current.contains(e.target)) setOpen(false); };
    const escape = e => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return <div ref={root} className="sm:relative">
    <button ref={trigger} aria-label="Lo-fi playlist" title="Lo-fi playlist" aria-expanded={open}
      onClick={() => { if (!open) onOpen(); setOpen(!open); }}
      className="grid place-items-center w-8 h-8 rounded-full border border-matcha/30 hover:bg-matcha-soft dark:hover:bg-night-card-alt">
      <ListMusic size={17} />
    </button>
    {open && <section aria-label="Lo-fi player" className="absolute right-0 top-full mt-3 w-[min(18rem,calc(100vw-2rem))] max-h-[55dvh] overflow-y-auto p-3 bg-card dark:bg-night-card rounded-cozy shadow-cozy-lg border border-espresso/10 dark:border-night-border">
      <div className="flex items-center justify-between pl-2">
        <h2 className="font-serif text-xl">Lo-fi playlist</h2>
        <button aria-label="Close playlist" className="grid place-items-center h-10 w-10" onClick={() => { setOpen(false); trigger.current.focus(); }}><X size={16}/></button>
      </div>
      {tracks.map((track, i) => (
        <button key={track.file} aria-current={index === i ? 'true' : undefined}
          onClick={() => select(i)}
          className={'flex items-center gap-3 px-3 w-full h-11 rounded-xl text-sm ' + (index === i ? 'bg-matcha-dark text-white' : 'hover:bg-matcha-soft dark:hover:bg-night-card-alt')}>
          {index === i && playing ? <Music size={15}/> : <Play size={14}/>}
          {track.title}
        </button>
      ))}
      {error && <p role="alert" className="text-xs p-2">Couldn’t play this track. Try another.</p>}
      <div className="flex items-center justify-around mt-2 pt-2 border-t border-espresso/10 dark:border-night-border">
        {[
          ['Shuffle', Shuffle, () => setMode(mode === 'shuffle' ? 'order' : 'shuffle'), mode === 'shuffle'],
          [playing ? 'Pause music' : 'Play music', playing ? Pause : Play, toggle],
          ['Next track', SkipForward, next],
          ['Repeat track', Repeat1, () => setMode(mode === 'repeat' ? 'order' : 'repeat'), mode === 'repeat'],
        ].map(([label, Icon, action, pressed]) => (
          <button key={label.endsWith(" music") ? "playback" : label} aria-label={label} title={label} aria-pressed={pressed} onClick={action}
            className="grid place-items-center rounded-full w-11 h-11 aria-pressed:bg-matcha-dark aria-pressed:text-white hover:opacity-75">
            <Icon size={18}/>
          </button>
        ))}
      </div>
    </section>}
  </div>;
}
