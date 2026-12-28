'use client';

import { useEffect, useState } from 'react';

const STATES = ['idle', 'thinking', 'writing'] as const;

/** Stand-in for youdesc's assistant status readout, shown through `slots.status`. */
export function AssistStatus() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % STATES.length), 2500);
    return () => clearInterval(t);
  }, []);
  return (
    <span className='pg-status' title='Simulated assistant status (youdesc status slot)'>
      <span className='pg-status__dot' data-state={STATES[i]} /> assist: {STATES[i]}
    </span>
  );
}
