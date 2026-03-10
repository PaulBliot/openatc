# Basic Skills Command Matrix (Parser + Commander Execution)

Generated: 2026-03-04T23:03:54.258Z

## Summary

- Exercises passed: 21/21
- Scenarios passed: 12/12

Note: exercise-to-scenario mapping is inferred from RST 01-21 exercise aims and Basic Skills phraseology examples in OCR text.

## Exercise Matrix

| Exercise | Scenarios | Result | Failed Scenarios |
|---|---|---|---|
| RST 01 | S3, S4, S5, S7, S8 | PASS | - |
| RST 02 | S3, S4, S5, S7, S8 | PASS | - |
| RST 03 | S3, S4, S5, S7, S8 | PASS | - |
| RST 04 | S1, S3, S4, S5, S6, S7, S8 | PASS | - |
| RST 05 | S1, S3, S4, S5, S6, S7, S8 | PASS | - |
| RST 06 | S1, S3, S4, S5, S6, S7, S8 | PASS | - |
| RST 07 | S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 08 | S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 09 | S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 10 | S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 11 | S1, S2, S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 12 | S1, S2, S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 13 | S1, S2, S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 14 | S1, S2, S3, S4, S5, S8, S9, S10, S11, S12 | PASS | - |
| RST 15 | S3, S4, S5, S7, S8 | PASS | - |
| RST 16 | S3, S4, S5, S7, S8 | PASS | - |
| RST 17 | S3, S4, S5, S7, S8 | PASS | - |
| RST 18 | S3, S4, S5, S7, S8 | PASS | - |
| RST 19 | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12 | PASS | - |
| RST 20 | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12 | PASS | - |
| RST 21 | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12 | PASS | - |

## Scenario Details

| ID | Scenario | Command | Parsed Root | Result | Notes |
|---|---|---|---|---|---|
| S1 | Proceed Direct | `EZY113 proceed direct STEGE` | proceed | PASS | ok |
| S2 | Resume Own Navigation Direct | `EZY113 resume own navigation direct STEGE` | resume | PASS | ok |
| S3 | Fly Heading | `EZY113 fly heading 080` | heading | PASS | ok |
| S4 | Turn Left Heading | `EZY113 turn left heading 080` | heading | PASS | ok |
| S5 | Turn Right Heading | `EZY113 turn right heading 080` | heading | PASS | ok |
| S6 | Leave Fix Heading | `EZY113 leave CRONA heading 205` | leave | PASS | ok |
| S7 | Climb to FL | `EZY113 climb to FL190` | altitude | PASS | ok |
| S8 | Descend to Feet | `EZY113 descend to 2500 ft` | altitude | PASS | ok |
| S9 | Maintain Speed | `EZY113 maintain 250 knots` | maintain | PASS | ok |
| S10 | Reduce Speed | `EZY113 reduce speed to 230 knots` | reduce | PASS | ok |
| S11 | Reduce Speed Or Less | `EZY113 reduce speed to 210 knots or less` | reduce | PASS | ok |
| S12 | Cleared ILS Approach | `EZY113 ils approach rwy 09 report established` | ils | PASS | ok |
