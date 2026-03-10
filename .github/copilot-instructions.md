# Copilot Instructions for OpenScope Horn APS

This document provides essential guidance for AI-assisted development in the OpenScope Horn APS project (ESHH airport training simulator).

---

## Build, Test, and Lint

### Installation
```bash
npm install          # Install dependencies (Node 11.3, npm 6.4)
```

### Development Build
```bash
npm run build:dev    # Build assets in development mode (~4 seconds)
npm run start        # Start Express server on port 3003
```

**Note:** After editing `src/assets/scripts/client/**` files, manually rebuild:
```bash
npm run build:dev    # Rebuilds bundle.min.js via Gulp
```

### Production Build
```bash
npm run build        # Production build with optimizations (gulp build --prod)
```

### Linting
```bash
npm run lint         # Lint src/assets/scripts/client/** with ESLint
npm run lint-diff    # Lint only changed lines (used in CI)
```

### Testing
```bash
npm run test         # Run full test suite (Ava, ~concurrency=5)
npm run report       # Generate coverage report (NYC: cobertura + lcov)
```

**Single test example:**
```bash
npm test -- test/aircraft/AircraftController.spec.js
```

### Desktop App (macOS)
```bash
npm run desktop      # Build dev + open in Electron
npm run desktop:dev  # Open in Electron (assumes already built)
npm run desktop:pack # Build and output unpacked .app to dist-desktop/
npm run desktop:dist # Build and create .dmg installer
```

Output: `OpenScope Horn APS-6.29.0-BETA-arm64.dmg` (~115 MB)

---

## High-Level Architecture

### Three-Layer Structure

**1. OpenScope Core** (`src/assets/scripts/client/`)
- Radar display engine with canvas rendering
- Aircraft model, flight plan management, command parser
- Airport data loading and validation
- Multi-airport support (LFPG, KDFW, ESHH, etc.)

**2. ESHH Customizations** (`public/index.html`)
- **All custom overlays and modifications live here** — injected before `</body>`
- Modified source files compiled by Gulp (see below)
- **DO NOT edit `bundle.min.js` directly** — always edit source files and rebuild

**3. Electron Desktop App** (`desktop/main.js`)
- macOS native wrapper (Electron)
- Auto-fallback ports: 3003 → 3004 → 3005 → 3010
- Bundles scenarios via `extraResources`

### Key Data Flow

1. **Airport Loading**: Express server (`public/assets/scripts/server/index.js`) serves airport JSON
   - Default: `assets/airports/eshh.json` (bundled with openscope project)
   - Scenarios: `/api/airport-scenario?icao=eshh&scenario=101` → scales spawn rates + overrides wind
   - Post save: Mirrors to both `public/` and `assets/` directories

2. **Radar Display**: Gulp builds source code → `bundle.min.js`
   - Canvas renders data blocks (3–5 rows per aircraft)
   - Modified source files (see below) compile into bundle

3. **Custom Overlays**: JavaScript injected in `public/index.html`
   - Share state via `window._eshhTrackStates` (callsign → state object)
   - Label editor, ATC panel, COMMS, LOP logger all read/write this state

### Modified Source Files
Edit these files in `src/assets/scripts/client/`, then rebuild:

| File | Purpose |
|------|---------|
| `scope/RadarTargetModel.js` | Data block row generation (`buildDataBlockCflRow`, `buildDataBlockXflRow`, etc.) |
| `canvas/CanvasController.js` | Dynamic row count + box sizing + hit-test areas for label clicks |
| `constants/themes/default/color.js` | TMA/SID/STAR/fix colors (teal, blue, amber) |
| `constants/themes/default/modules/scope.js` | Range ring styling |

**Rebuild command after edits:**
```bash
npm run build:dev    # Runs Gulp, outputs to public/bundle.min.js
```

---

## Project Conventions

### ESHH Airport Data (eshh.json)

**Critical Schema Rules:**

1. **Coordinate Format** — Always strings, never numbers:
   ```json
   "position": ["N57.9131", "E15.9347"]    ✓ correct
   "position": [57.9131, 15.9347]          ✗ wrong (OpenScope rejects)
   ```
   Affects: `position`, `rangeRings.center`, `fixes`, `runways.end`, `airspace.poly`, `restricted.coordinates`

2. **SID/STAR Runway Keys** — Must include ICAO + runway number:
   ```json
   "rwy": { "ESHH09": [...], "ESHH27": [...] }   ✓ correct
   "rwy": { "09": [...], "27": [...] }            ✗ wrong
   ```

3. **SpawnPattern Route Format**:
   ```
   Departure: "ESHH27.ESTER1B.ESTER"     (ICAO+RWY . SID_KEY . EXIT_FIX)
   Arrival:   "ESTER.ESTER1E.ESHH27"     (ENTRY_FIX . STAR_KEY . ICAO+RWY)
   ```

4. **Procedure Name Uniqueness** — SID and STAR keys share flat namespace:
   - ✗ SID `ESTER` + STAR `ESTER` → crash
   - ✓ STAR renamed `ESTER1E` to avoid collision

5. **LOP Altitude Restrictions** — Format: `["FIXNAME", "Axxx+"]` or `["FIXNAME", "Axxx-"]`:
   ```json
   "entryPoints": [["VET", "A120-"]]   /* At or below FL120 */
   "exitPoints": [["HARBO", "A150+"]]  /* At or above FL150 */
   ```

### Shared Track State (`window._eshhTrackStates`)

Stored per callsign; read/modified by label editor, ATC panel, data block display:
```javascript
window._eshhTrackStates[callsign] = {
    state: 'unknown' | 'assumed' | 'twr' | 'acc',
    cfl: -1 | <FL number>,              // Cleared FL (set by label editor)
    xfl: -1 | <FL number>,              // Exit/transfer FL (shown on radar label)
    note: '',                           // Scratch pad text
    status: ''                          // e.g., 'ILS RWY09'
};
```

### Custom Overlays (index.html)

**Label Editor** (`#eshh-label-editor`)
- Click a data block to open
- Updates: `radarTargetModel.cflOverride` (CFL), `_eshhTrackStates[cs].xfl` (XFL), `_eshhTrackStates[cs].note` (scratch)
- Keyboard: Enter=apply, Esc=close

**ATC Panel** (`#atcp-panel`, Shift+P)
- Right-side fixed panel (278px wide)
- Sections: MTCD (3/5 min projection), STRIPS (auto-updates every 2s), COMMS (4 freq tabs)
- State bar (left 4px): teal=assumed, amber→TWR, blue→ACC, red=MTCD alert
- Functions: `window._eshhAtc.selectAc(cs)`, `window._eshhQapCmd(suffix)`

**COMMS Panel** (124.3 TWR, 126.7 APP, 131.1 ACC, 121.6 GND)
- Routing: unknown/assumed → APP, twr → TWR, acc → ACC
- Auto-generates ATIS, initial contact calls, transfer messages

**LOP Violation Logger** (`#eshh-debrief-modal`, runs every 3s)
- 8 rules: SEP, SEP-V, SPD, APPR-SPD, FINAL, CROSS-ALT, FL-HEMI
- Debounced 25s per pair; guard: 45s grace + paused-clock detection
- Access fix positions via: `aircraftController.aircraft.list[0].fms.arrivalAirportModel.data.fixes[NAME]`

### Radar Data Block Display

**Dynamic Box Sizing:**
- Row count: 3–5 rows (depends on CFL/XFL visibility)
- Height formula: `ceil(rowCount * 11 / 2) + 2` px
- Hit-test area stored in `window._eshhLabelAreas[cs]`

**Row Order (top to bottom):**
1. `buildDataBlockRowOne()` — Callsign/Status
2. `buildDataBlockRowTwoPrimaryInfo()` — AFL (altitude) + trend + GS (NO inline CFL)
3. `buildDataBlockCflRow()` — `C→205` only when CFL ≠ AFL (empty string when equal)
4. `buildDataBlockXflRow()` — `X→200` only when `_eshhTrackStates[cs].xfl > 0`
5. `buildDataBlockRowThree()` — Aircraft type + WTC + optional speed

### File Organization

| Directory | Purpose |
|-----------|---------|
| `src/assets/scripts/client/` | OpenScope source (compile → bundle.min.js) |
| `public/` | Runtime root (served by Express) |
| `public/index.html` | Main sim + all custom overlays (injected before `</body>`) |
| `public/editor.html` | Standalone map editor (~1150 lines, self-contained) |
| `public/assets/airports/eshh.json` | Live airport file (read at runtime, written by save API) |
| `assets/airports/eshh.json` | Source copy (mirrored by save endpoint) |
| `desktop/main.js` | Electron entry point |
| `test/` | Ava test files (.spec.js) |
| `openscope-horn/scenarios/` | 26 BASAPS JSON scenarios + index.json |

### Scenario System

**API Endpoint:**
```
GET /api/airport-scenario?icao=eshh&scenario=101
```

**Behavior:**
- XHR interceptor in index.html redirects airport fetch to this endpoint
- Scales spawn rates: `{1: 0.35, 2: 0.65, 3: 1.0}` per direction
- Overwrites `airport.wind` from scenario JSON
- 26 scenarios in `openscope-horn/scenarios/` (basaps-101.json through basaps-145.json)

### API Endpoints (Express)

| Endpoint | Method | Response |
|----------|--------|----------|
| `/` | GET | index.html (sim) |
| `/editor` | GET | editor.html (map editor) |
| `/api/airport/:icao` | GET | airport JSON |
| `/api/airport/:icao` | POST | save airport JSON (mirrors to both dirs) |
| `/api/airport-scenario?icao=eshh&scenario=101` | GET | scenario-modified airport JSON |
| `/api/scenarios` | GET | array of all 26 scenario metadata |
| `/api/scenario/:id` | GET | single scenario JSON |

---

## Common Development Tasks

### Add a Custom Overlay
1. Write JavaScript in `public/index.html` (before `</body>`)
2. Access OpenScope internals via `window.aircraftController`, `window.radarTargetCollection`, etc.
3. Update `window._eshhTrackStates` to persist state across UI components
4. Test in browser: `npm run start` → `http://127.0.0.1:3003/`

### Modify Data Block Display
1. Edit `src/assets/scripts/client/scope/RadarTargetModel.js` (row generation methods)
2. Edit `src/assets/scripts/client/canvas/CanvasController.js` (sizing/hit-test)
3. Rebuild: `npm run build:dev`
4. Test in browser (hot-reload NOT available; refresh page)

### Add/Edit Airport Data
1. Edit `assets/airports/eshh.json` (source)
2. Save via UI (auto-mirrors to `public/assets/airports/eshh.json`)
3. Or manually copy: `cp assets/airports/eshh.json public/assets/airports/eshh.json`
4. Always validate schema: coordinate format, runway keys, procedure names unique

### Test Locally
```bash
npm run start              # Start server (port 3003)
localStorage.setItem('atc-last-airport', 'eshh');
# Navigate to http://127.0.0.1:3003/
```

### Debug Test Failures
```bash
npm test -- test/aircraft/AircraftController.spec.js --match "*specific test*"
```

---

## ESHH Airport Reference

| Property | Value |
|----------|-------|
| ICAO | ESHH |
| Position | N57.9131 E15.9347 |
| Runways | 09 (E15.9110), 27 (E15.9584) |
| TMA Ceiling | FL205 (ctr_ceiling: 20500) |
| TMA Radius | 80 NM |
| Restricted | R91 (GND–18000), D101 (GND–12000) |
| SIDs | ESTER, HAKAR, HARBO, PADDI, SKI, STA, STEGE |
| STARs | ESTER1E, KNUTA, ROX, VET (+ HARBO) |
| Separation Std | 5 NM / 1000 ft (TMA & CTA) |

---

## Troubleshooting

**"Port 3003 in use"**
- Express auto-falls back to 3004 → 3005 → 3010
- Or kill process: `lsof -i :3003 | grep node | awk '{print $2}' | xargs kill -9`

**"bundle.min.js not updated after source edit"**
- Rebuild: `npm run build:dev` (do NOT refresh browser until rebuild completes)
- Verify: Check `public/bundle.min.js` modification timestamp

**"Data block not displaying correctly"**
- Check `window._eshhLabelAreas` for hit-test data
- Verify row count in `_drawSingleAircraftDataBlock()` matches calculated `dynamicHH`
- Check CSS: `.dataBlock` height must accommodate 5 rows at 11px spacing

**"eshh.json not loading"**
- Browser console: Check `/api/airport/eshh` response
- Verify coordinate strings (not numbers): `["N57.9131", "E15.9347"]`
- Validate runway keys: `{ "ESHH09": [...], "ESHH27": [...] }`

---

## OpenScope Internal API (AircraftModel)

When working with `aircraftController.aircraft.list`:
```javascript
a.callsign                      // string
a.altitude                      // current altitude ft
a.mcp.altitude                  // cleared altitude ft
a.mcp.speedMode                 // 'HOLD' when speed restriction active
a.mcp.speed                     // assigned speed kt
a.speed                         // IAS kt
a.heading                       // heading radians
a.category                      // 'arrival' | 'departure' | 'overflight'
a.model.icao                    // aircraft type e.g. 'B738'
a.model.weightClass             // 'H' | 'M' | 'L' for wake turbulence
a.positionModel.latitude        // decimal degrees
a.positionModel.longitude
a.fms._routeModel.getStarName() // procedure name
a.fms._routeModel.getSidName()
a.isControllable                // bool
```

---

## References

- **README.md**: Project overview, quick start
- **CONTRIBUTING.md**: Git flow, PR process, branch naming
- **documentation/airport-format.md**: Full airport JSON schema
- **documentation/airport-file-standards.md**: ESHH-specific standards
- **documentation/commands.md**: ATC command reference
- **desktop/main.js**: Electron app entry point
