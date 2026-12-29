'use client';

import { useEffect, useState } from 'react';

const STATES = ['idle', 'thinking', 'writing'] as const;

/**
 * Stand-in for youdesc's assistant status readout, shown through
 * `slots.status`. `wide` matches youdesc's real one (quota + model id,
 * ~300px), which is what squeezes the bar's links on narrow rows.
 */
export function AssistStatus({ wide = false }: { wide?: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % STATES.length), 2500);
    return () => clearInterval(t);
  }, []);
  return (
    <span
      className='pg-status'
      title='Simulated assistant status (youdesc status slot)'
    >
      <span className='pg-status__dot' data-state={STATES[i]} /> assist:{' '}
      {STATES[i]}
      {wide ? <span>· quota 8,412/10,000 · claude-sonnet-5-6</span> : null}
    </span>
  );
}
