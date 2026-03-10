import ava from 'ava';
import sinon from 'sinon';
import AircraftCommander from '../../src/assets/scripts/client/aircraft/AircraftCommander';
import AircraftModel from '../../src/assets/scripts/client/aircraft/AircraftModel';
import {
    AIRCRAFT_MOCK_BASE,
    AIRCRAFT_MOCK_WITH_NE_HEADING,
    AIRCRAFT_MOCK_WITH_NORTH_HEADING,
    AIRCRAFT_MOCK_WITH_POSITIVE_SW_HEADING,
    AIRCRAFT_MOCK_WITH_NEGATIVE_SW_HEADING,
    RUN_SAY_HEADING_RESULT_NE,
    RUN_SAY_HEADING_RESULT_NORTH,
    RUN_SAY_HEADING_RESULT_SW,
    SQUAWK_RESPONSE_SUCCESS,
    SQUAWK_RESPONSE_FAILURE
} from './_mocks/aircraftCommanderMocks';

const sandbox = sinon.createSandbox();
let onChangeTransponderCodeFixture;
let findAircraftByIdFixture;

ava.beforeEach(() => {
    onChangeTransponderCodeFixture = () => true;
    findAircraftByIdFixture = () => new AircraftModel(AIRCRAFT_MOCK_WITH_NORTH_HEADING);
});

ava.afterEach(() => {
    sandbox.restore();
});

ava('.runSayHeading() returns correct when heading north', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_WITH_NORTH_HEADING);
    const result = commander.runSayHeading(aircraft);

    t.deepEqual(result, RUN_SAY_HEADING_RESULT_NORTH);
});

ava('.runSayHeading() returns correct when heading has two digits', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_WITH_NE_HEADING);
    const result = commander.runSayHeading(aircraft);

    t.deepEqual(result, RUN_SAY_HEADING_RESULT_NE);
});

ava('.runSayHeading() returns correct when heading is positive', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_WITH_POSITIVE_SW_HEADING);
    const result = commander.runSayHeading(aircraft);

    t.deepEqual(result, RUN_SAY_HEADING_RESULT_SW);
});

ava('.runSayHeading() returns correct when heading is negative', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_WITH_NEGATIVE_SW_HEADING);
    const result = commander.runSayHeading(aircraft);

    t.deepEqual(result, RUN_SAY_HEADING_RESULT_SW);
});

ava('.runSquawk() returns a success response when _onChangeTransponderCode() succeeds', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    const result = commander.runSquawk(aircraft, ['3377']);

    t.deepEqual(result, SQUAWK_RESPONSE_SUCCESS);
});

ava('.runSquawk() returns a failure response when _onChangeTransponderCode() fails', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);

    sandbox.stub(commander, '_onChangeTransponderCode').returns(false);

    const result = commander.runSquawk(aircraft, ['3377']);

    t.deepEqual(result, SQUAWK_RESPONSE_FAILURE);
});

ava('.runProceed() proxies to .runDirect()', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    const runDirectStub = sandbox.stub(commander, 'runDirect').returns([true, 'ok']);
    const result = commander.runProceed(aircraft, ['STEGE']);

    t.true(runDirectStub.calledWithExactly(aircraft, ['STEGE']));
    t.deepEqual(result, [true, 'ok']);
});

ava('.runMaintain() and .runReduce() proxy to .runSpeed()', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    const runSpeedStub = sandbox.stub(commander, 'runSpeed').returns([true, 'ok']);

    t.deepEqual(commander.runMaintain(aircraft, [220]), [true, 'ok']);
    t.deepEqual(commander.runReduce(aircraft, [210]), [true, 'ok']);
    t.true(runSpeedStub.firstCall.calledWithExactly(aircraft, [220]));
    t.true(runSpeedStub.secondCall.calledWithExactly(aircraft, [210]));
});

ava('.runResume() returns phraseology readback when direct succeeds', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    sandbox.stub(commander, 'runDirect').returns([true, { log: 'proceed direct STEGE', say: 'proceed direct stege' }]);
    const result = commander.runResume(aircraft, ['stege']);

    t.deepEqual(result, [
        true,
        {
            log: 'resume own navigation direct STEGE',
            say: 'resume own navigation direct stege'
        }
    ]);
});

ava('.runResume() forwards failure from .runDirect()', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    sandbox.stub(commander, 'runDirect').returns([false, 'unable']);
    const result = commander.runResume(aircraft, ['stege']);

    t.deepEqual(result, [false, 'unable']);
});

ava('.runLeave() applies route amendment and sets LNAV', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    const applyRouteStub = sandbox.stub(aircraft.pilot, 'applyPartialRouteAmendment').returns([true, 'ok']);
    const lnavSpy = sandbox.spy(aircraft.mcp, 'setHeadingLnav');

    const result = commander.runLeave(aircraft, ['CRONA', 205]);

    t.true(applyRouteStub.calledWithExactly('CRONA..#205'));
    t.true(lnavSpy.calledOnce);
    t.deepEqual(result, [
        true,
        {
            log: 'leave CRONA heading 205',
            say: 'leave crona heading two zero five'
        }
    ]);
});

ava('.runLeave() forwards route amendment failure', (t) => {
    const commander = new AircraftCommander(onChangeTransponderCodeFixture, findAircraftByIdFixture);
    const aircraft = new AircraftModel(AIRCRAFT_MOCK_BASE);
    sandbox.stub(aircraft.pilot, 'applyPartialRouteAmendment').returns([false, 'failed']);
    const lnavSpy = sandbox.spy(aircraft.mcp, 'setHeadingLnav');
    const result = commander.runLeave(aircraft, ['CRONA', 205]);

    t.deepEqual(result, [false, 'failed']);
    t.true(lnavSpy.notCalled);
});
