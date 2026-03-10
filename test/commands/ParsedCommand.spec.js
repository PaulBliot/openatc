import _isEqual from 'lodash/isEqual';
import ava from 'ava';
import CommandParser from '../../src/assets/scripts/client/commands/parsers/CommandParser';

const TIMEWARP_50_MOCK = 'timewarp 50';
const CALLSIGN_MOCK = 'AAL777';
const FH_COMMAND_MOCK = 'fh 180';
const D_COMMAND_MOCK = 'd 030';
const STAR_MOCK = 'star quiet7';

const buildCommandString = (...args) => `${CALLSIGN_MOCK} ${args.join(' ')}`;

ava('#args returns one item when a system command is present', t => {
    const parser = new CommandParser(TIMEWARP_50_MOCK);
    const cmd = parser.parse();
    t.true(_isEqual(cmd.args, [50]));
});

ava('#args an array for each command with arg values when a transmit command is present', t => {
    const commandStringMock = buildCommandString(FH_COMMAND_MOCK, D_COMMAND_MOCK, STAR_MOCK);
    const parser = new CommandParser(commandStringMock);
    const cmd = parser.parse();
    t.true(cmd.args.length === 3);
});

// specific use case tests
ava('when passed hold LAM it creates the correct command with the correct arguments', t => {
    const commandStringMock = buildCommandString('hold', 'LAM');
    const parser = new CommandParser(commandStringMock);
    const cmd = parser.parse();
    t.true(cmd.args[0][0] === 'hold');
    t.true(cmd.args[0][1] === null);
    t.true(cmd.args[0][2] === null);
    t.true(cmd.args[0][3] === 'lam');
});

ava('when passed dct WHAMY it creates the correct command with the correct arguments', t => {
    const commandStringMock = buildCommandString('dct', 'WHAMY');
    const parser = new CommandParser(commandStringMock);
    const cmd = parser.parse();
    t.true(cmd.args[0][0] === 'direct');
    t.true(cmd.args[0][1] === 'whamy');
});

ava('when passed dct TOU it creates the correct command with the correct arguments', t => {
    const commandStringMock = buildCommandString('dct', 'TOU');
    const parser = new CommandParser(commandStringMock);
    const cmd = parser.parse();
    t.true(cmd.args[0][0] === 'direct');
    t.true(cmd.args[0][1] === 'tou');
});

ava('provides a default value for the timewarp command when no args are passed', (t) => {
    const parser = new CommandParser('timewarp');
    const cmd = parser.parse();
    t.true(cmd.args[0] === 1);
});

ava('parses "proceed direct FIX" phraseology', (t) => {
    const parser = new CommandParser(buildCommandString('proceed', 'direct', 'STEGE'));
    const cmd = parser.parse();

    t.true(cmd.args[0][0] === 'proceed');
    t.true(cmd.args[0][1] === 'stege');
});

ava('parses "resume own navigation direct FIX" phraseology', (t) => {
    const parser = new CommandParser(buildCommandString('resume', 'own', 'navigation', 'direct', 'STEGE'));
    const cmd = parser.parse();

    t.true(cmd.args[0][0] === 'resume');
    t.true(cmd.args[0][1] === 'stege');
});

ava('parses "leave FIX heading XXX" phraseology', (t) => {
    const parser = new CommandParser(buildCommandString('leave', 'CRONA', 'heading', '205'));
    const cmd = parser.parse();

    t.true(cmd.args[0][0] === 'leave');
    t.true(cmd.args[0][1] === 'crona');
    t.true(cmd.args[0][2] === 205);
});

ava('parses heading phraseology forms', (t) => {
    let parser = new CommandParser(buildCommandString('fly', 'heading', '080'));
    let cmd = parser.parse();

    t.true(cmd.args[0][0] === 'heading');
    t.true(cmd.args[0][1] === null);
    t.true(cmd.args[0][2] === 80);
    t.false(cmd.args[0][3]);

    parser = new CommandParser(buildCommandString('turn', 'left', 'heading', '080'));
    cmd = parser.parse();

    t.true(cmd.args[0][0] === 'heading');
    t.true(cmd.args[0][1] === 'left');
    t.true(cmd.args[0][2] === 80);
    t.false(cmd.args[0][3]);
});

ava('parses maintain/reduce speed phraseology forms', (t) => {
    let parser = new CommandParser(buildCommandString('maintain', '250', 'knots'));
    let cmd = parser.parse();

    t.true(cmd.args[0][0] === 'maintain');
    t.true(cmd.args[0][1] === 250);

    parser = new CommandParser(buildCommandString('reduce', 'speed', 'to', '210', 'knots', 'or', 'less'));
    cmd = parser.parse();

    t.true(cmd.args[0][0] === 'reduce');
    t.true(cmd.args[0][1] === 210);
});

ava('parses ILS phraseology with report-established suffix', (t) => {
    const parser = new CommandParser(buildCommandString('ils', 'approach', 'rwy', '09', 'report', 'established'));
    const cmd = parser.parse();

    t.true(cmd.args[0][0] === 'ils');
    t.true(cmd.args[0][2] === '09');
});
