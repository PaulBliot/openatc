# ESHH charts vs app – visual alignment

Reference charts (from `tmp/ocrmaps` and `tmp/maps`) and how they compare to what the app draws.

## Chart index

| Chart | Title | Purpose |
|-------|--------|--------|
| **ESHH 4-1-1** | Horn TMA | TMA boundary, fixes, FL/altitude labels |
| **ESHH 4-6-1** | SID RWY 27 | Main chart for TMA (same area + SID routes RWY 27) |
| **ESHH 4-5-1** | SID RWY 09 | SID routes RWY 09 |
| **ESHH 4-6-2** | STAR RWY 27 | STAR routes RWY 27 |
| **ESHH 4-5-2** | STAR RWY 09 | STAR routes RWY 09 |
| **ESHH 4-10-1** | Horn TMA Holdings | Holding patterns (ANDIE, BELLO, TOMPA, VET, etc.) |

Chart grid on all: **E015°00–E017°00**, **N56°50–N58°50** (and N57°00, N58°00). Scale: 5–25 km, 5–15 NM.

## TMA boundary

- **Charts (4-1-1, 4-6-1):** TMA outline is drawn inside the grid above; exact coordinates must be taken from the chart PDF/image.
- **App – airspace (logic):** `airspace[0].poly` in `eshh.json` defines the controlled polygon (used for “inside/outside” and ceiling). Points extend from **E14.70** to **E17.10** and **N56.60** to **N58.55**.
- **App – video map “TMA”:** The “TMA” map layer was a separate set of lines (through fixes MARCO→CRONA→STA→ASK→VET→PELLE→ESTER→STEGE→HARBO→MARCO), so it did **not** match the airspace polygon.
- **Change made:** The “TMA” map layer in `eshh.json` is now the same boundary as `airspace[0].poly`, so the **drawn** TMA matches the **controlled** TMA and is consistent with the chart extent.

When you have the official chart coordinates (e.g. from ESHH 4-6-1 or 4-1-1), replace `airspace[0].poly` and the “TMA” map lines with that polygon so both logic and display match the chart exactly.

## Fixes on charts vs app

Fixes that appear on the charts and exist in the app: MARCO, CRONA, HOFFA, HARBO, STA, STEGE, ROX, IDN, DEENA, TOMPA, BELOX, GALLO, POLKA, MAL, ANDIE, SEMPO, BELLO, PADDI, SKI, PELLE, VET, KNUTA, ESTER, HAKAR, ASK, LANDI, HH10–HH13, HH20–HH26, HH619–HH729, etc.

- **DISLA** and **PETAK** appear on chart OCR (e.g. 4-6-1, 4-10-1) but are **not** in `eshh.json` fixes. Add them if required by procedures or holdings.
- **RONNEBY** appears at the bottom of the TMA chart (neighbouring TMA); no need in Horn data unless you add a label for orientation.

## SID/STAR and holdings

- **SID/STAR names and waypoint sequences** in the app match the LOP and the chart titles (4-5-1, 4-6-1, 4-5-2, 4-6-2).
- **Holdings** (4-10-1): ANDIE, BELLO, TOMPA, VET are in the app; holding definitions in code use the same fix names and radials as the LOP.

## What to check visually in the app

1. **TMA outline:** Video map “TMA” should match the single controlled airspace polygon (no second, different boundary).
2. **Default maps:** With “SIDs RWY 27” and “STARs RWY 27” in `defaultMaps`, procedure layers match the chart set (4-6-1, 4-6-2).
3. **Fixes:** All fixes used in SID/STAR and holdings appear on the scope when “Fixes & Runways” is on; positions should align with the chart grid (N56.5–N58.5, E15–E17).
4. **Runways:** Single runway 09/27; position and orientation consistent with chart.

If you have the exact TMA polygon from **ESHH 4-6-1** (or 4-1-1), update `airspace[0].poly` and the “TMA” map `lines` in `eshh.json` to that list so the app matches the chart precisely.

## Map layers (all toggleable)

All charts cover the same geographic space. The app provides one video map per chart type; each can be turned on/off via **Scope (scope icon) → Video Maps** (checkboxes).

| Map layer | Chart reference | Toggle |
|-----------|------------------|--------|
| Runways | All charts | Video Maps → Runways |
| TMA | 4-1-1, 4-6-1 | Video Maps → TMA |
| Restricted Areas | As on charts | Video Maps → Restricted Areas |
| SIDs RWY 09 | 4-5-1 | Video Maps → SIDs RWY 09 |
| SIDs RWY 27 | 4-6-1 | Video Maps → SIDs RWY 27 |
| STARs RWY 09 | 4-5-2 | Video Maps → STARs RWY 09 |
| STARs RWY 27 | 4-6-2 | Video Maps → STARs RWY 27 |

Fixes and runways (labels) are toggled separately via **Fixes & Runways** in the same Scope menu. SID/STAR procedure *depictions* are toggled via **SID display** and **STAR display** (route lines on scope). So everything from the charts is represented and can be toggled on/off.

## LOP altitude min/max by area

From the LOP and charts (for reference when checking the app and when reviewing incidents).

| Area / rule | Min | Max | Notes |
|-------------|-----|-----|--------|
| **Horn TMA** (single controlled airspace) | 0 ft (surface) | FL205 (20 500 ft) | `airspace[0].floor` / `airspace[0].ceiling` in `eshh.json` |
| **Minimum distance to sector boundary** | — | 2.5 NM inside | LOP rule; not an altitude |
| **Below FL100** | — | 250 kt IAS | Unless otherwise instructed |
| **On final** | 160 kt IAS | — | Until HRN DME 5 unless instructed otherwise |
| **Holdings** | | | |
| ANDIE | 2000 ft MSL | FL200 | 1 min leg |
| BELLO | 3000 ft MSL | FL200 | 1 min leg |
| TOMPA | 2000 ft MSL | FL140 | 1 min leg |
| VET | 5000 ft MSL | FL240 | 1.5 min leg |
| **STAR procedure restrictions** | | | |
| KNUTA 1E / 1F | — | FL160 at PELLE | PELLE at or below FL160 |
| ROX 1E / 1F | — | FL140 at ROX DME 17 | Via HOFFA |
| VET 1E | — | FL120 at VET | After VET max 250 kt; VET FL120 or below |
| VET 2F | — | FL200 at VET | VET FL200 or below |
| **SID** | Cross HARBO | FL150 or above | HARBO 1B/1C |
