/**
 * Where the host's slots go on the main row: `inline` in the end group, or
 * `tray`, a popover above the bar opened by a button beside the fold button.
 *
 * Slots can't scroll: a scroller computes `overflow-y` to `auto` and clips a
 * slot's drop-up menu (empatalk's `<LanguageSwitcher dropUp>`). So when a
 * wide slot (youdesc's locale + quota + model id) would leave no room for
 * the links, it moves to the tray instead. The info readout gives up its
 * space before any of this (it shrinks to 0 first).
 */
export type SlotsLayout = 'inline' | 'tray';

export type SlotsLayoutInput = {
  /** Space between the toggle's end and the fold button's start, in px. */
  room: number;
  /** The row's column gap, counted between info, actions and the end group. */
  gap: number;
  /** The slots' natural width (their children side by side), in px. */
  slotsWidth: number;
  /** Extra width the end group adds around the slots (its gap and border). */
  endExtras: number;
  /** Width the links need to stay usable: the first item's, or 0. */
  minActionsWidth: number;
  /** The info readout's current minimum width (0 on narrow rows). */
  infoMinWidth?: number;
};

export function slotsLayout({
  room,
  gap,
  slotsWidth,
  endExtras,
  minActionsWidth,
  infoMinWidth = 0,
}: SlotsLayoutInput): SlotsLayout {
  if (slotsWidth <= 0) {
    return 'inline';
  }
  // toggle ·gap· info ·gap· actions ·gap· [slots ·endGap· fold]
  const needed =
    3 * gap + infoMinWidth + minActionsWidth + slotsWidth + endExtras;
  return needed <= room ? 'inline' : 'tray';
}
