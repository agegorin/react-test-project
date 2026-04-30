export type PlayoffMatch = {
  id: string;
  roundIndex: number;
  matchIndex: number;
  title: string;
};

export type PlayoffRound = {
  id: string;
  title: string;
  matches: PlayoffMatch[];
  extraMatches?: PlayoffMatch[];
};

export type LayoutMatch = PlayoffMatch & {
  x: number;
  y: number;
  centerY: number;
  roundTitle: string;
};

export type ConnectionSegment = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LayoutRoundTitle = {
  id: string;
  title: string;
  x: number;
};

export type PlayoffBracketOptions = {
  matchHeight: number;
  columnGap: number;
  baseGap: number;
  sidePadding: number;
  topPadding: number;
  swipeThreshold: number;
  lineWidth: number;
  offscreenPairCenterGap: number;
  nextRoundPeekWidth: number;
};

export type PlayoffBracketMetrics = PlayoffBracketOptions & {
  contentWidth: number;
  matchWidth: number;
  columnStride: number;
};
