import { describe, expect, it } from 'vitest';

import { slotsLayout } from './slots-layout';

const base = { gap: 12, endExtras: 5, minActionsWidth: 56 };

describe('slotsLayout', () => {
  it('keeps no slots inline', () => {
    expect(slotsLayout({ ...base, room: 10, slotsWidth: 0 })).toBe('inline');
  });

  it('keeps slots inline while one link still fits beside them', () => {
    // 3 gaps + one link + slots + end extras = 36 + 56 + 444 + 5 = 541
    expect(slotsLayout({ ...base, room: 541, slotsWidth: 444 })).toBe('inline');
    expect(slotsLayout({ ...base, room: 656, slotsWidth: 444 })).toBe('inline');
  });

  it("moves youdesc's wide status to the tray when the links would vanish", () => {
    expect(slotsLayout({ ...base, room: 540, slotsWidth: 444 })).toBe('tray');
    // 480px row: toggle ~75 and fold 37 leave ~368.
    expect(slotsLayout({ ...base, room: 368, slotsWidth: 444 })).toBe('tray');
  });

  it("keeps empatalk's narrow drop-up switcher inline at 320px", () => {
    // 320 - toggle 75 - fold 37 = 208 ≥ 36 + 56 + 39 + 5
    expect(slotsLayout({ ...base, room: 208, slotsWidth: 39 })).toBe('inline');
  });

  it('with no links, slots only need the gaps', () => {
    expect(slotsLayout({ ...base, minActionsWidth: 0, room: 100, slotsWidth: 59 })).toBe('inline');
  });

  it("counts the info readout's minimum on wide rows", () => {
    expect(slotsLayout({ ...base, room: 600, slotsWidth: 444 })).toBe('inline');
    expect(slotsLayout({ ...base, room: 600, slotsWidth: 444, infoMinWidth: 180 })).toBe('tray');
  });
});
