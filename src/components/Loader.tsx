'use client';
import { useEffect, useState } from 'react';

/** First-visit loader on the home page only. Leaves when fonts are ready, never later than 1.8 s. */
export default function Loader() {
  const [off, setOff] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let done = false;
    const leave = () => {
      if (done) return;
      done = true;
      setOff(true);
      setTimeout(() => setGone(true), 800);
    };
    const t = setTimeout(leave, 1800);
    const ready = typeof document !== 'undefined' && document.fonts ? document.fonts.ready : Promise.resolve();
    const min = new Promise((r) => setTimeout(r, 1000));
    Promise.all([ready, min]).then(leave).catch(leave);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <div
      className={`loader ${off ? 'off' : ''}`}
      aria-hidden="true">
      <div className="lb">네블</div>
      <div className="lc">NEBULIZER DIFFUSER · FOR YOUR CAR</div>
      <div className="bar"><i /></div>
    </div>
  );
}
