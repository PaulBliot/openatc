#!/usr/bin/env node

require('@babel/register');
require('../../test/testHelpers/setupBrowserEnv');
require('../../test/testHelpers/localStorage');
require('../../test/testHelpers/globalProps');

const fs = require('fs');
const path = require('path');
const sinon = require('sinon');

const CommandParser = require('../../src/assets/scripts/client/commands/parsers/CommandParser').default;
const AircraftCommander = require('../../src/assets/scripts/client/aircraft/AircraftCommander').default;
const AirportController = require('../../src/assets/scripts/client/airport/AirportController').default;
const GameController = require('../../src/assets/scripts/client/game/GameController').default;

GameController.game = {
    option: {
        getOptionByName: () => 'yes'
    }
};

AirportController.airport_get = () => ({
    getRunway: (name) => ({ name: name.toUpperCase() }),
    minAssignableAltitude: 1000
});

const CALLSIGN = 'EZY113';

function createHarnessAircraft() {
    const pilot = {
        maintainHeading: sinon.spy(() => [true, { log: 'ok', say: 'ok' }]),
        maintainAltitude: sinon.spy(() => [true, { log: 'ok', say: 'ok' }]),
        maintainSpeed: sinon.spy(() => [true, { log: 'ok', say: 'ok' }]),
        proceedDirect: sinon.spy(() => [true, { log: 'ok', say: 'ok' }]),
        applyPartialRouteAmendment: sinon.spy(() => [true, { log: 'ok', say: 'ok' }]),
        conductInstrumentApproach: sinon.spy(() => [true, { log: 'ok', say: 'ok' }]),
        cancelApproachClearance: sinon.spy(() => [true, { log: 'ok', say: 'ok' }])
    };

    const mcp = {
        setHeadingLnav: sinon.spy()
    };

    return {
        pilot,
        mcp,
        target: { turn: null },
        hasApproachClearance: false,
        isControllable: true,
        callsign: CALLSIGN,
        pilotVoice: 'male'
    };
}

const scenarioDefinitions = {
    S1: {
        title: 'Proceed Direct',
        command: `${CALLSIGN} proceed direct STEGE`,
        check: ({ aircraft }) => aircraft.pilot.proceedDirect.calledWithExactly('STEGE')
    },
    S2: {
        title: 'Resume Own Navigation Direct',
        command: `${CALLSIGN} resume own navigation direct STEGE`,
        check: ({ aircraft }) => aircraft.pilot.proceedDirect.calledWithExactly('STEGE')
    },
    S3: {
        title: 'Fly Heading',
        command: `${CALLSIGN} fly heading 080`,
        check: ({ aircraft }) => aircraft.pilot.maintainHeading.calledWithExactly(aircraft, 80, null, false)
    },
    S4: {
        title: 'Turn Left Heading',
        command: `${CALLSIGN} turn left heading 080`,
        check: ({ aircraft }) => aircraft.pilot.maintainHeading.calledWithExactly(aircraft, 80, 'left', false)
    },
    S5: {
        title: 'Turn Right Heading',
        command: `${CALLSIGN} turn right heading 080`,
        check: ({ aircraft }) => aircraft.pilot.maintainHeading.calledWithExactly(aircraft, 80, 'right', false)
    },
    S6: {
        title: 'Leave Fix Heading',
        command: `${CALLSIGN} leave CRONA heading 205`,
        check: ({ aircraft }) => {
            return aircraft.pilot.applyPartialRouteAmendment.calledWithExactly('CRONA..#205') &&
                aircraft.mcp.setHeadingLnav.calledOnce;
        }
    },
    S7: {
        title: 'Climb to FL',
        command: `${CALLSIGN} climb to FL190`,
        check: ({ aircraft }) => {
            const call = aircraft.pilot.maintainAltitude.firstCall;
            return call && call.args[0] === 19000 && call.args[1] === false;
        }
    },
    S8: {
        title: 'Descend to Feet',
        command: `${CALLSIGN} descend to 2500 ft`,
        check: ({ aircraft }) => {
            const call = aircraft.pilot.maintainAltitude.firstCall;
            return call && call.args[0] === 2500 && call.args[1] === false;
        }
    },
    S9: {
        title: 'Maintain Speed',
        command: `${CALLSIGN} maintain 250 knots`,
        check: ({ aircraft }) => aircraft.pilot.maintainSpeed.calledWithExactly(250, aircraft)
    },
    S10: {
        title: 'Reduce Speed',
        command: `${CALLSIGN} reduce speed to 230 knots`,
        check: ({ aircraft }) => aircraft.pilot.maintainSpeed.calledWithExactly(230, aircraft)
    },
    S11: {
        title: 'Reduce Speed Or Less',
        command: `${CALLSIGN} reduce speed to 210 knots or less`,
        check: ({ aircraft }) => aircraft.pilot.maintainSpeed.calledWithExactly(210, aircraft)
    },
    S12: {
        title: 'Cleared ILS Approach',
        command: `${CALLSIGN} ils approach rwy 09 report established`,
        check: ({ aircraft }) => {
            const call = aircraft.pilot.conductInstrumentApproach.firstCall;
            return call && call.args[1] === 'ils' && call.args[2] && call.args[2].name === '09';
        }
    }
};

const exerciseScenarioMap = {
    'RST 01': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 02': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 03': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 04': ['S1', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
    'RST 05': ['S1', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
    'RST 06': ['S1', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
    'RST 07': ['S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 08': ['S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 09': ['S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 10': ['S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 11': ['S1', 'S2', 'S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 12': ['S1', 'S2', 'S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 13': ['S1', 'S2', 'S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 14': ['S1', 'S2', 'S3', 'S4', 'S5', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 15': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 16': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 17': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 18': ['S3', 'S4', 'S5', 'S7', 'S8'],
    'RST 19': ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 20': ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
    'RST 21': ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12']
};

function runScenario(def) {
    const commander = new AircraftCommander(() => true, () => null);
    const aircraft = createHarnessAircraft();

    try {
        const parsed = new CommandParser(def.command.toLowerCase()).parse();
        const [rootCommand, ...args] = parsed.args[0];
        const retval = commander.run(aircraft, rootCommand, args);
        const commandSucceeded = Array.isArray(retval) && retval[0] === true;
        const behaviorOk = def.check({ aircraft, retval, parsed });

        return {
            command: def.command,
            pass: commandSucceeded && behaviorOk,
            parsedRoot: rootCommand,
            notes: commandSucceeded && behaviorOk ? 'ok' : 'parse/behavior mismatch'
        };
    } catch (error) {
        return {
            command: def.command,
            pass: false,
            parsedRoot: null,
            notes: error && error.message ? error.message : String(error)
        };
    }
}

const scenarioResults = Object.entries(scenarioDefinitions).reduce((acc, [id, def]) => {
    acc[id] = {
        id,
        title: def.title,
        ...runScenario(def)
    };

    return acc;
}, {});

const exerciseRows = Object.entries(exerciseScenarioMap).map(([exercise, scenarioIds]) => {
    const failedIds = scenarioIds.filter((id) => !scenarioResults[id].pass);
    return {
        exercise,
        scenarioIds,
        pass: failedIds.length === 0,
        failedIds
    };
});

const summary = {
    totalExercises: exerciseRows.length,
    passedExercises: exerciseRows.filter((row) => row.pass).length,
    failedExercises: exerciseRows.filter((row) => !row.pass).length,
    totalScenarios: Object.keys(scenarioResults).length,
    passedScenarios: Object.values(scenarioResults).filter((row) => row.pass).length
};

const reportLines = [];
reportLines.push('# Basic Skills Command Matrix (Parser + Commander Execution)');
reportLines.push('');
reportLines.push(`Generated: ${new Date().toISOString()}`);
reportLines.push('');
reportLines.push('## Summary');
reportLines.push('');
reportLines.push(`- Exercises passed: ${summary.passedExercises}/${summary.totalExercises}`);
reportLines.push(`- Scenarios passed: ${summary.passedScenarios}/${summary.totalScenarios}`);
reportLines.push('');
reportLines.push('Note: exercise-to-scenario mapping is inferred from RST 01-21 exercise aims and Basic Skills phraseology examples in OCR text.');
reportLines.push('');
reportLines.push('## Exercise Matrix');
reportLines.push('');
reportLines.push('| Exercise | Scenarios | Result | Failed Scenarios |');
reportLines.push('|---|---|---|---|');

for (const row of exerciseRows) {
    reportLines.push(`| ${row.exercise} | ${row.scenarioIds.join(', ')} | ${row.pass ? 'PASS' : 'FAIL'} | ${row.failedIds.join(', ') || '-'} |`);
}

reportLines.push('');
reportLines.push('## Scenario Details');
reportLines.push('');
reportLines.push('| ID | Scenario | Command | Parsed Root | Result | Notes |');
reportLines.push('|---|---|---|---|---|---|');

for (const scenario of Object.values(scenarioResults)) {
    reportLines.push(`| ${scenario.id} | ${scenario.title} | \`${scenario.command}\` | ${scenario.parsedRoot || '-'} | ${scenario.pass ? 'PASS' : 'FAIL'} | ${scenario.notes} |`);
}

const reportPath = path.resolve(__dirname, '../../documentation/reports/basic-skills-exercise-command-matrix.md');
fs.writeFileSync(reportPath, `${reportLines.join('\n')}\n`, 'utf8');

console.log(`Report written: ${reportPath}`);
console.log(`Exercises passed: ${summary.passedExercises}/${summary.totalExercises}`);
console.log(`Scenarios passed: ${summary.passedScenarios}/${summary.totalScenarios}`);

if (summary.failedExercises > 0 || summary.passedScenarios < summary.totalScenarios) {
    process.exitCode = 1;
}
