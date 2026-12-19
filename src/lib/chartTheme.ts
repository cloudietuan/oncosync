/**
 * Shared chart theme constants for consistent Recharts styling.
 * Rondesign palette (Creative Director, Dec 18 2026): accent #3451D1, then teal, amber, violet.
 */

/** Neutral axis / grid color — warm gray */
export const CHART_AXIS = '#5B6B7F';
/** Grid line color — light warm gray */
export const CHART_GRID = '#E8EDF4';
/** Primary data color — teal */
export const CHART_PRIMARY = '#3451D1';
/** Secondary data color — warm coral */
export const CHART_SECONDARY = '#C8641F';
/** Tertiary data color — emerald */
export const CHART_TERTIARY = '#0F8C77';
/** Quaternary — amber */
export const CHART_QUATERNARY = '#C8641F';
/** Accent — soft violet (for supplementary data) */
export const CHART_ACCENT = '#7C5AC9';
/** Blue for secondary lines */
export const CHART_BLUE = '#3451D1';

/** Standard chart margin */
export const CHART_MARGIN = { top: 5, right: 15, bottom: 35, left: 10 };

/** Common axis tick style */
export const CHART_TICK = { fontSize: 12 };

/** Common label style */
export const chartLabelStyle = (fontSize = 10) => ({
  fontSize,
  fill: CHART_AXIS,
});
