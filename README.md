# OpenATC

**OpenATC** is an open-source Air Traffic Control simulator designed for training and education. It is based on OpenScope but customized specifically for ESHH (Horn Airport, Jönköping, Sweden) Basic APS/ADC training.

This project teaches student Air Traffic Control Officers (ATCOs) about:
- Separation standards and LOP (Letter of Procedure) adherence  
- Phraseology and radiotelephony
- Aircraft handling and conflict detection

## Quick Start

### Prerequisites
- Node.js 11.3.0
- npm 6.4.0

### Installation
```bash
git clone <your-github-repo-url> OpenATC
cd OpenATC
npm install
npm run build:dev
npm run start
```

Open http://127.0.0.1:3003/ in your browser.

## Features

### ESHH Airport Simulator
- Realistic radar display with dynamic data blocks
- 7 Standard Instrument Departures (SIDs)
- 4 Standard Arrival Routes (STARs)
- TMA with FL205 ceiling
- Runway 09/27 operations

### Training Tools
- **Label Editor**: Modify CFL, XFL, scratch pad notes
- **ATC Control Panel**: Monitor traffic, issue commands
- **MTCD**: 3 & 5-minute conflict detection
- **LOP Violation Logger**: Debrief with 8 rules
- **Scenario System**: 26 pre-built training scenarios

## Documentation

- **[Copilot Instructions](.github/copilot-instructions.md)** — Development guide for AI-assisted coding
- **[Commands Reference](documentation/commands.md)** — ATC commands
- **[Airport Format](documentation/airport-format.md)** — Schema documentation

## License

MIT License - See [LICENSE.md](LICENSE.md)

## Attribution

Built on [OpenScope](https://github.com/openscope/openscope)

---

**OpenATC v1.0.0** — ESHH Horn Airport APS/ADC Training Simulator
