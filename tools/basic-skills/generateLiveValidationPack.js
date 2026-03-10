#!/usr/bin/env node

require('@babel/register');
require('../../test/testHelpers/setupBrowserEnv');
require('../../test/testHelpers/localStorage');
require('../../test/testHelpers/globalProps');

const fs = require('fs');
const path = require('path');

const AircraftCommander = require('../../src/assets/scripts/client/aircraft/AircraftCommander').default;
const AircraftModel = require('../../src/assets/scripts/client/aircraft/AircraftModel').default;
const AircraftTypeDefinitionModel = require('../../src/assets/scripts/client/aircraft/AircraftTypeDefinitionModel').default;
const AirportController = require('../../src/assets/scripts/client/airport/AirportController').default;
const CommandParser = require('../../src/assets/scripts/client/commands/parsers/CommandParser').default;
const DynamicPositionModel = require('../../src/assets/scripts/client/base/DynamicPositionModel').default;
const GameController = require('../../src/assets/scripts/client/game/GameController').default;
const NavigationLibrary = require('../../src/assets/scripts/client/navigationLibrary/NavigationLibrary').default;
const TimeKeeper = require('../../src/assets/scripts/client/engine/TimeKeeper').default;
const UiController = require('../../src/assets/scripts/client/ui/UiController').default;
const { MCP_MODE } = require('../../src/assets/scripts/client/aircraft/ModeControl/modeControlConstants');
const { radiansToDegrees } = require('../../src/assets/scripts/client/utilities/unitConverters');

const AIRCRAFT_DEFINITION = {
    name: 'Boeing 737-700',
    icao: 'B737',
    engines: { number: 2, type: 'J' },
    weightClass: 'L',
    category: { srs: 3, lahso: 8, recat: 'D' },
    ceiling: 41000,
    rate: { climb: 3000, descent: 3000, accelerate: 7, decelerate: 3 },
    runway: { takeoff: 2.042, landing: 1.372 },
    speed: { min: 110, landing: 125, cruise: 460, cruiseM: null, max: 525, maxM: null },
    capability: { ils: true, fix: true }
};

const ESHH_DATA_RAW = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../../assets/airports/eshh.json'), 'utf8')
);
const AIRPORT_LOAD_LIST = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../../assets/airports/airportLoadList.json'), 'utf8')
);

function initializeWorld() {
    const eshhData = Object.assign({}, ESHH_DATA_RAW);
    const hasMaps = Array.isArray(eshhData.maps) && eshhData.maps.length > 0;
    const hasDefaultMaps = Array.isArray(eshhData.defaultMaps) && eshhData.defaultMaps.length > 0;

    if (!hasMaps) {
        eshhData.maps = [
            {
                name: 'Base Map',
                lines: [
                    ['N57.8400', 'E16.0400', 'N57.8400', 'E16.1200']
                ]
            }
        ];
    }

    if (!hasDefaultMaps) {
        eshhData.defaultMaps = ['Base Map'];
    }

    AirportController.reset();
    TimeKeeper.reset();
    TimeKeeper._isPaused = false;

    GameController.game = {
        focused: true,
        option: {
            getOptionByName: (optionName) => {
                if (optionName === 'softCeiling') {
                    return 'yes';
                }

                return 'no';
            }
        }
    };
    GameController.game_speedup = () => 1;
    TimeKeeper.getDeltaTimeForGameStateAndTimewarp = () => 1;
    UiController.ui_log = () => {};
    global.prop.speech = { synthesis: null, enabled: false };

    AirportController.init('eshh', eshhData, AIRPORT_LOAD_LIST);
    const navigationJson = {
        position: eshhData.position,
        magnetic_north: eshhData.magnetic_north,
        fixes: eshhData.fixes,
        airways: {},
        holds: {},
        sids: {},
        stars: {}
    };

    NavigationLibrary.reset();
    NavigationLibrary.init(navigationJson);
}

function createAircraft(options = {}) {
    const airportModel = AirportController.airport_get('ESHH');
    const model = new AircraftTypeDefinitionModel(AIRCRAFT_DEFINITION);
    const position = options.position || [58.49, 15.82];
    const initProps = {
        transponderCode: 3377,
        callsign: '113',
        destination: 'ESHH',
        origin: '',
        fleet: 'default',
        airline: 'sas',
        airlineCallsign: 'scandinavian',
        altitude: options.altitude || 10000,
        speed: options.speed || 260,
        category: 'arrival',
        icao: 'b737',
        model,
        heading: options.heading || 200 * (Math.PI / 180),
        positionModel: new DynamicPositionModel(position, airportModel.positionModel, airportModel.magneticNorth),
        routeString: options.routeString || 'CRONA..STEGE..ROX'
    };

    return new AircraftModel(initProps);
}

function runTicks(aircraft, seconds = 1) {
    for (let i = 0; i < seconds; i += 1) {
        TimeKeeper._accumulatedDeltaTime += 1;
        aircraft.update();
    }
}

function executeCommand(aircraft, commandText) {
    const commander = new AircraftCommander(() => true, () => aircraft);
    const parsed = new CommandParser(commandText.toLowerCase()).parse();

    if (!parsed || !Array.isArray(parsed.args) || parsed.args.length === 0) {
        throw new Error(`Unable to parse command: ${commandText}`);
    }

    const [rootCommand, ...args] = parsed.args[0];
    const result = commander.run(aircraft, rootCommand, args);

    return {
        rootCommand,
        args,
        result
    };
}

function round(value) {
    return Math.round(value * 100) / 100;
}

function headingDegrees(aircraft) {
    let deg = radiansToDegrees(aircraft.heading);

    while (deg < 0) {
        deg += 360;
    }

    return round(deg % 360);
}

function scenarioProceedDirect() {
    const aircraft = createAircraft();
    const beforeDistance = round(aircraft.positionModel.distanceToPosition(aircraft.fms.findWaypoint('STEGE').positionModel));
    const execution = executeCommand(aircraft, 'SAS113 proceed direct STEGE');
    runTicks(aircraft, 45);
    const afterDistance = round(aircraft.positionModel.distanceToPosition(aircraft.fms.findWaypoint('STEGE').positionModel));

    const pass = execution.result[0] === true &&
        aircraft.fms.currentWaypoint.name === 'STEGE' &&
        aircraft.mcp.headingMode === MCP_MODE.HEADING.LNAV &&
        afterDistance < beforeDistance;

    return {
        id: 'L1',
        title: 'Proceed direct engages LNAV and closes on STEGE',
        command: 'SAS113 proceed direct STEGE',
        pass,
        evidence: `distance_to_STEGE_km ${beforeDistance} -> ${afterDistance}; current_waypoint=${aircraft.fms.currentWaypoint.name}; heading_mode=${aircraft.mcp.headingMode}`
    };
}

function scenarioResumeDirect() {
    const aircraft = createAircraft();
    const execution = executeCommand(aircraft, 'SAS113 resume own navigation direct STEGE');
    runTicks(aircraft, 30);

    const pass = execution.result[0] === true &&
        aircraft.fms.currentWaypoint.name === 'STEGE' &&
        aircraft.mcp.headingMode === MCP_MODE.HEADING.LNAV;

    return {
        id: 'L2',
        title: 'Resume own navigation direct sets current waypoint',
        command: 'SAS113 resume own navigation direct STEGE',
        pass,
        evidence: `current_waypoint=${aircraft.fms.currentWaypoint.name}; heading_mode=${aircraft.mcp.headingMode}`
    };
}

function scenarioHeadingTurn() {
    const aircraft = createAircraft({ heading: 250 * (Math.PI / 180) });
    const before = headingDegrees(aircraft);
    const execution = executeCommand(aircraft, 'SAS113 turn left heading 080');
    const turnBiasAtCommand = aircraft.target.turn;
    runTicks(aircraft, 80);
    const after = headingDegrees(aircraft);
    const assigned = round(radiansToDegrees(aircraft.mcp.heading) % 360);

    const pass = execution.result[0] === true &&
        turnBiasAtCommand === 'left' &&
        aircraft.mcp.headingMode === MCP_MODE.HEADING.HOLD &&
        Math.abs(after - 80) < Math.abs(before - 80);

    return {
        id: 'L3',
        title: 'Heading command turns aircraft toward assigned heading',
        command: 'SAS113 turn left heading 080',
        pass,
        evidence: `heading_deg ${before} -> ${after}; assigned_heading_deg=${assigned}; turn_bias_at_command=${turnBiasAtCommand}`
    };
}

function scenarioLeaveFixHeading() {
    const aircraft = createAircraft({
        routeString: 'MARCO..CRONA..STEGE..ROX',
        position: [58.45, 15.45]
    });
    const execution = executeCommand(aircraft, 'SAS113 leave CRONA heading 205');
    runTicks(aircraft, 20);
    const routeNames = aircraft.fms.waypoints.map((waypoint) => waypoint.name).slice(0, 4).join('>');
    const hasHeadingWaypoint = aircraft.fms.waypoints.some((waypoint) => waypoint.name === '#205');
    const resultLog = execution.result[1] && execution.result[1].log ? execution.result[1].log : execution.result[1];

    const pass = execution.result[0] === true &&
        aircraft.mcp.headingMode === MCP_MODE.HEADING.LNAV &&
        hasHeadingWaypoint;

    return {
        id: 'L4',
        title: 'Leave fix heading injects heading leg in route',
        command: 'SAS113 leave CRONA heading 205',
        pass,
        evidence: `result=${resultLog}; heading_mode=${aircraft.mcp.headingMode}; has_#205=${hasHeadingWaypoint}; route_head=${routeNames}`
    };
}

function scenarioClimb() {
    const aircraft = createAircraft({ altitude: 12000, speed: 290 });
    const before = round(aircraft.altitude);
    const execution = executeCommand(aircraft, 'SAS113 climb to FL190');
    runTicks(aircraft, 80);
    const after = round(aircraft.altitude);

    const pass = execution.result[0] === true &&
        aircraft.mcp.altitude === 19000 &&
        aircraft.mcp.altitudeMode === MCP_MODE.ALTITUDE.HOLD &&
        after > before;

    return {
        id: 'L5',
        title: 'Climb command changes MCP and climbs over time',
        command: 'SAS113 climb to FL190',
        pass,
        evidence: `altitude_ft ${before} -> ${after}; assigned_altitude=${aircraft.mcp.altitude}; altitude_mode=${aircraft.mcp.altitudeMode}`
    };
}

function scenarioDescendFeet() {
    const aircraft = createAircraft({ altitude: 9000, speed: 250 });
    const before = round(aircraft.altitude);
    const execution = executeCommand(aircraft, 'SAS113 descend to 2500 ft');
    runTicks(aircraft, 80);
    const after = round(aircraft.altitude);

    const pass = execution.result[0] === true &&
        aircraft.mcp.altitude === 2500 &&
        aircraft.mcp.altitudeMode === MCP_MODE.ALTITUDE.HOLD &&
        after < before;

    return {
        id: 'L6',
        title: 'Feet descent phraseology descends toward assigned altitude',
        command: 'SAS113 descend to 2500 ft',
        pass,
        evidence: `altitude_ft ${before} -> ${after}; assigned_altitude=${aircraft.mcp.altitude}`
    };
}

function scenarioSpeedControl() {
    const aircraft = createAircraft({ altitude: 11000, speed: 300 });
    const maintain = executeCommand(aircraft, 'SAS113 maintain 250 knots');
    runTicks(aircraft, 40);
    const afterMaintain = round(aircraft.speed);
    const reduce = executeCommand(aircraft, 'SAS113 reduce speed to 210 knots or less');
    runTicks(aircraft, 70);
    const afterReduce = round(aircraft.speed);

    const pass = maintain.result[0] === true &&
        reduce.result[0] === true &&
        afterMaintain < 300 &&
        aircraft.mcp.speed === 210 &&
        afterReduce <= afterMaintain;

    return {
        id: 'L7',
        title: 'Maintain/reduce speed phraseology drives speed trend',
        command: 'SAS113 maintain 250 knots; SAS113 reduce speed to 210 knots or less',
        pass,
        evidence: `speed_kt 300 -> ${afterMaintain} -> ${afterReduce}; assigned_speed=${aircraft.mcp.speed}; speed_mode=${aircraft.mcp.speedMode}`
    };
}

function scenarioIlsApproach() {
    const aircraft = createAircraft({ altitude: 7000, speed: 220, position: [57.93, 15.96] });
    executeCommand(aircraft, 'SAS113 descend to 3000 ft');
    runTicks(aircraft, 5);
    const execution = executeCommand(aircraft, 'SAS113 ils approach rwy 09 report established');
    runTicks(aircraft, 20);

    const pass = execution.result[0] === true &&
        aircraft.pilot.hasApproachClearance === true &&
        aircraft.fms.arrivalRunwayModel &&
        aircraft.fms.arrivalRunwayModel.name === '09' &&
        aircraft.mcp.headingMode === MCP_MODE.HEADING.VOR_LOC &&
        aircraft.mcp.altitudeMode === MCP_MODE.ALTITUDE.APPROACH;

    return {
        id: 'L8',
        title: 'ILS phraseology clears approach and configures approach modes',
        command: 'SAS113 ils approach rwy 09 report established',
        pass,
        evidence: `approach_clearance=${aircraft.pilot.hasApproachClearance}; runway=${aircraft.fms.arrivalRunwayModel && aircraft.fms.arrivalRunwayModel.name}; heading_mode=${aircraft.mcp.headingMode}; altitude_mode=${aircraft.mcp.altitudeMode}`
    };
}

function buildReport(results) {
    const passed = results.filter((row) => row.pass).length;
    const failed = results.length - passed;
    const lines = [];

    lines.push('# Basic Skills Live Validation Pack (ESHH)');
    lines.push('');
    lines.push(`Generated: ${new Date().toISOString()}`);
    lines.push('');
    lines.push('## Scope');
    lines.push('');
    lines.push('- Executes command phraseology through `CommandParser` + `AircraftCommander`');
    lines.push('- Uses real `AircraftModel`, `Pilot`, `FMS`, and `ESHH` airport data');
    lines.push('- Advances simulation ticks and validates aircraft state trends (heading/altitude/speed/route/ILS)');
    lines.push('');
    lines.push('## Summary');
    lines.push('');
    lines.push(`- Live scenarios passed: ${passed}/${results.length}`);
    lines.push(`- Live scenarios failed: ${failed}`);
    lines.push('');
    lines.push('## Scenario Results');
    lines.push('');
    lines.push('| ID | Scenario | Command | Result | Evidence |');
    lines.push('|---|---|---|---|---|');

    for (const row of results) {
        lines.push(`| ${row.id} | ${row.title} | \`${row.command}\` | ${row.pass ? 'PASS' : 'FAIL'} | ${row.evidence} |`);
    }

    lines.push('');
    lines.push('## Interpretation');
    lines.push('');
    lines.push('- PASS means parser accepted phraseology, command execution succeeded, and aircraft state changed as expected after live updates.');
    lines.push('- This pack validates OpenScope behavior-level realism for the covered Basic Skills command set.');

    return {
        lines,
        passed,
        failed
    };
}

function main() {
    initializeWorld();

    const scenarios = [
        scenarioProceedDirect,
        scenarioResumeDirect,
        scenarioHeadingTurn,
        scenarioLeaveFixHeading,
        scenarioClimb,
        scenarioDescendFeet,
        scenarioSpeedControl,
        scenarioIlsApproach
    ];

    const results = scenarios.map((scenario) => {
        try {
            return scenario();
        } catch (error) {
            return {
                id: 'ERR',
                title: scenario.name,
                command: '-',
                pass: false,
                evidence: error && error.stack ? error.stack.split('\n')[0] : String(error)
            };
        }
    });

    const report = buildReport(results);
    const reportPath = path.resolve(__dirname, '../../documentation/reports/basic-skills-live-validation-pack.md');

    fs.writeFileSync(reportPath, `${report.lines.join('\n')}\n`, 'utf8');
    console.log(`Report written: ${reportPath}`);
    console.log(`Live scenarios passed: ${report.passed}/${results.length}`);

    if (report.failed > 0) {
        process.exitCode = 1;
    }
}

main();
