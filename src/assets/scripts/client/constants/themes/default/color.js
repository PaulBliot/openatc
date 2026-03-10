/**
 * @property COLOR
 * @type {Object}
 * @final
 */
export const COLOR = {
    BLUE_VERY_LIGHT: 'rgba(64, 127, 143, 1.0)',
    BLUE_VERY_LIGHT_02: 'rgba(64, 127, 143, 0.2)',
    BLUE_LIGHT: 'rgba(56, 111, 125, 1.0)',
    BLUE_MEDIUM_LIGHT: 'rgba(48, 96, 108, 1.0)',
    BLUE_MEDIUM: 'rgba(40, 80, 90, 1.0)',
    BLUE_MEDIUM_DARK: 'rgba(32, 64, 72, 1.0)',
    BLUE_MEDIUM_DARK_01: 'rgba(32, 64, 72, 0.1)',
    BLUE_DARK: 'rgba(24, 49, 55, 1.0)',
    BLUE_VERY_DARK: 'rgba(16, 33, 37, 1.0)',
    GREEN_LIGHT: 'rgba(193, 218, 205, 1)',
    GRAY_VERY_VERY_DARK: 'rgba(20, 20, 20, 1.0)',
    RED: 'rgba(224, 128, 128, 1.0)',
    RED_02: 'rgba(224, 128, 128, 0.2)',
    WHITE: 'rgba(255, 255, 255, 1.0)',
    WHITE_05: 'rgba(255, 255, 255, 0.5)',
    // ── ESHH custom colours ───────────────────────────────────────────────────
    // TMA boundary – bright teal, clearly distinct from all other elements
    TMA_PERIMETER: 'rgba(0, 210, 185, 1.0)',
    TMA_FILL: 'rgba(0, 210, 185, 0.04)',
    // SID route lines – medium cornflower blue
    SID_LINE: 'rgba(90, 155, 220, 1.0)',
    // STAR route lines – warm amber / orange
    STAR_LINE: 'rgba(220, 155, 55, 1.0)',
    // Fix triangles / labels – slightly brighter teal
    FIX_COLOR: 'rgba(75, 145, 165, 1.0)',
    // Range rings – very faint, barely visible
    RANGE_RING: 'rgba(28, 52, 58, 1.0)',
    // Radar background — near-black dark navy (matches modern ATC display)
    RADAR_BG: 'rgba(6, 9, 14, 1.0)',
    // ── Track assumed-state colours (ICAO Doc 4444 §8.2.7) ───────────────────
    // Non-assumed: muted grey — surveillance only, not yet accepted
    LABEL_NON_ASSUMED: 'rgba(130, 140, 148, 1.0)',
    // Assumed: bright cyan/teal — controller owns this track
    LABEL_ASSUMED: 'rgba(0, 210, 185, 1.0)',
    // Handoff: amber — track being transferred to adjacent sector
    LABEL_HANDOFF: 'rgba(220, 175, 40, 1.0)',
    // STCA / conflict: red
    LABEL_CONFLICT: 'rgba(230, 80, 80, 1.0)',
    // Data block border — subtle dark box outline
    LABEL_BORDER: 'rgba(60, 75, 85, 1.0)'
};
