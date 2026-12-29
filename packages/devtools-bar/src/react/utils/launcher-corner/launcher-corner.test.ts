import { describe, expect, it } from 'vitest';

import {
  cornerAfterArrow,
  nearestCorner,
  readCorner,
  writeCorner,
} from './launcher-corner';

const viewport = { width: 1000, height: 800 };

describe('nearestCorner', () => {
  it('picks the corner of the quarter the point is in', () => {
    expect(nearestCorner({ x: 10, y: 10 }, viewport)).toBe('top-left');
    expect(nearestCorner({ x: 990, y: 10 }, viewport)).toBe('top-right');
    expect(nearestCorner({ x: 10, y: 790 }, viewport)).toBe('bottom-left');
    expect(nearestCorner({ x: 990, y: 790 }, viewport)).toBe('bottom-right');
  });

  it('sends the exact middle to the bottom right (the default corner)', () => {
    expect(nearestCorner({ x: 500, y: 400 }, viewport)).toBe('bottom-right');
  });
});

describe('cornerAfterArrow', () => {
  it('moves along the arrow and stays put at an edge', () => {
    expect(cornerAfterArrow('bottom-right', 'ArrowUp')).toBe('top-right');
    expect(cornerAfterArrow('bottom-right', 'ArrowLeft')).toBe('bottom-left');
    expect(cornerAfterArrow('top-left', 'ArrowDown')).toBe('bottom-left');
    expect(cornerAfterArrow('top-left', 'ArrowRight')).toBe('top-right');
    expect(cornerAfterArrow('bottom-right', 'ArrowDown')).toBe('bottom-right');
    expect(cornerAfterArrow('bottom-right', 'Enter')).toBe('bottom-right');
  });
});

describe('readCorner / writeCorner', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  };

  it('round-trips and falls back to the default', () => {
    const storage = memory();
    expect(readCorner(storage, 'k', 'bottom-right')).toBe('bottom-right');
    writeCorner(storage, 'k', 'top-left');
    expect(readCorner(storage, 'k', 'bottom-right')).toBe('top-left');
  });

  it('ignores a value that is not a corner', () => {
    const storage = memory();
    storage.setItem('k', 'middle');
    expect(readCorner(storage, 'k', 'bottom-left')).toBe('bottom-left');
  });

  it('survives storage that throws (site data blocked)', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readCorner(throwing, 'k', 'top-right')).toBe('top-right');
    expect(() => writeCorner(throwing, 'k', 'top-left')).not.toThrow();
  });
});
