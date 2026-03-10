# Basic Skills Live Validation Pack (ESHH)

Generated: 2026-03-04T23:18:03.584Z

## Scope

- Executes command phraseology through `CommandParser` + `AircraftCommander`
- Uses real `AircraftModel`, `Pilot`, `FMS`, and `ESHH` airport data
- Advances simulation ticks and validates aircraft state trends (heading/altitude/speed/route/ILS)

## Summary

- Live scenarios passed: 8/8
- Live scenarios failed: 0

## Scenario Results

| ID | Scenario | Command | Result | Evidence |
|---|---|---|---|---|
| L1 | Proceed direct engages LNAV and closes on STEGE | `SAS113 proceed direct STEGE` | PASS | distance_to_STEGE_km 23.2 -> 20.51; current_waypoint=STEGE; heading_mode=LNAV |
| L2 | Resume own navigation direct sets current waypoint | `SAS113 resume own navigation direct STEGE` | PASS | current_waypoint=STEGE; heading_mode=LNAV |
| L3 | Heading command turns aircraft toward assigned heading | `SAS113 turn left heading 080` | PASS | heading_deg 250 -> 80; assigned_heading_deg=80; turn_bias_at_command=left |
| L4 | Leave fix heading injects heading leg in route | `SAS113 leave CRONA heading 205` | PASS | result=leave CRONA heading 205; heading_mode=LNAV; has_#205=true; route_head=CRONA>#205 |
| L5 | Climb command changes MCP and climbs over time | `SAS113 climb to FL190` | PASS | altitude_ft 12000 -> 13452.97; assigned_altitude=19000; altitude_mode=HOLD |
| L6 | Feet descent phraseology descends toward assigned altitude | `SAS113 descend to 2500 ft` | PASS | altitude_ft 9000 -> 6200; assigned_altitude=2500 |
| L7 | Maintain/reduce speed phraseology drives speed trend | `SAS113 maintain 250 knots; SAS113 reduce speed to 210 knots or less` | PASS | speed_kt 300 -> 250 -> 210; assigned_speed=210; speed_mode=HOLD |
| L8 | ILS phraseology clears approach and configures approach modes | `SAS113 ils approach rwy 09 report established` | PASS | approach_clearance=true; runway=09; heading_mode=VOR_LOC; altitude_mode=APPROACH |

## Interpretation

- PASS means parser accepted phraseology, command execution succeeded, and aircraft state changed as expected after live updates.
- This pack validates OpenScope behavior-level realism for the covered Basic Skills command set.
