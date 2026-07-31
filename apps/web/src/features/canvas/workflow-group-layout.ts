const CARD_WIDTH = 310;
const COLUMN_GAP = 50;
const ROW_HEIGHT = 520;
const HORIZONTAL_PADDING = 40;
const HEADER_HEIGHT = 82;
const BOTTOM_PADDING = 70;

export function createWorkflowGroupLayout(memberCount: number) {
  const columns = Math.min(3, Math.max(1, memberCount));
  const rows = Math.max(1, Math.ceil(memberCount / columns));

  return {
    width: HORIZONTAL_PADDING * 2 + columns * CARD_WIDTH + (columns - 1) * COLUMN_GAP,
    height: HEADER_HEIGHT + rows * ROW_HEIGHT + BOTTOM_PADDING,
    childPosition(index: number) {
      return {
        x: HORIZONTAL_PADDING + (index % columns) * (CARD_WIDTH + COLUMN_GAP),
        y: HEADER_HEIGHT + Math.floor(index / columns) * ROW_HEIGHT,
      };
    },
  };
}
