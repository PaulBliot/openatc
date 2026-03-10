import _has from 'lodash/has';
import _isEmpty from 'lodash/isEmpty';
import _isNaN from 'lodash/isNaN';
import _padEnd from 'lodash/padEnd';
import EventBus from '../lib/EventBus';
import { round } from '../math/core';
import { vadd } from '../math/vector';
import { leftPad } from '../utilities/generalUtilities';
import { EVENT } from '../constants/eventNames';
import { INVALID_NUMBER } from '../constants/globalConstants';
import { DECIMAL_RADIX } from '../utilities/unitConverters';
import {
    DATA_BLOCK_DIRECTION_LENGTH_SEPARATOR,
    DATA_BLOCK_POSITION_MAP
} from '../constants/scopeConstants';
import { THEME } from '../constants/themes';
import { WAKE_TURBULENCE_CATEGORY } from '../constants/aircraftConstants';

/**
 * A single radar target observed by the radar system and shown on the scope
 * Contains references to the full aircraft model, though only some of that
 * information will be made available to the controller through the scope.
 *
 * @class RadarTargetModel
 */
export default class RadarTargetModel {
    /**
     * @for RadarTargetModel
     * @constructor
     * @param theme {object}
     * @param aircraftModel {AircraftModel}
     */
    constructor(theme, aircraftModel) {
        /**
         * The full aircraft model object that this radar target corresponds to
         *
         * @for RadarTargetModel
         * @property aircraftModel
         * @type {AircraftModel}
         */
        this.aircraftModel = null;

        /**
         * Track assumed state — ICAO Doc 4444 §8.2.7
         * 'non-assumed' | 'assumed' | 'handoff'
         *
         * @for RadarTargetModel
         * @property _assumedState
         * @type {string}
         */
        this._assumedState = 'non-assumed';

        /**
         * Controller-set CFL override (hundreds of feet).
         * When set, overrides mcp.altitude in the Row 2 display.
         * INVALID_NUMBER means "use MCP value".
         *
         * @for RadarTargetModel
         * @property _cflOverride
         * @type {number}
         */
        this._cflOverride = INVALID_NUMBER;

        /**
         * The cruise altitude (hard) assigned in the data block
         *
         * @for RadarTargetModel
         * @property _cruiseAltitude
         * @type {number}
         */
        this._cruiseAltitude = INVALID_NUMBER;

        /**
         * Direction the data block is extended away from the radar target.
         * A value of -1 means to leave at default position.
         *
         * @for RadarTargetModel
         * @property _dataBlockLeaderDirection
         * @type {number}
         */
        this._dataBlockLeaderDirection = INVALID_NUMBER;

        /**
         * Length of the leader line extending away from the radar target and
         * connecting to the data block.
         *
         * @for RadarTargetModel
         * @property _dataBlockLeaderLength
         * @type {number}
         */
        this._dataBlockLeaderLength = theme.DATA_BLOCK.LEADER_LENGTH;

        /**
         * Event Bus reference
         *
         * @for RadarTargetModel
         * @property _eventBus
         * @type {EventBus}
         */
        this._eventBus = EventBus;

        // TODO: This will later be expanded upon such that aircraft may exist in
        // the simulation without necessarily having full data blocks. An example
        // of this would be VFR traffic with a partial or altitude-only data block.
        // For now, assuming all aircraft in existence have an editable data block.
        /**
         * Boolean value representing whether the aircraft has a full data block.
         * This is opposed to a partial (PDB), limited (LDB), or other non-full state.
         *
         * @for RadarTargetModel
         * @property _hasFullDataBlock
         * @type {boolean}
         */
        this._hasFullDataBlock = true;

        /**
         * Radius of the halo to be drawn around the radar taget
         *
         * If no halo is to be drawn, the value will be INVALID_NUMBER
         *
         * @for RadarTargetModel
         * @property _haloRadius
         * @type {number}
         * @default INVALID_NUMBER
         */
        this._haloRadius = INVALID_NUMBER;

        /**
         * Boolean value representing whether the full data block is being suppressed
         * on this particular scope.
         *
         * @for RadarTargetModel
         * @property _hasSuppressedDataBlock
         * @type {boolean}
         */
        this._hasSuppressedDataBlock = false;

        /**
         * The altitude (soft) assigned in the data block
         *
         * @for RadarTargetModel
         * @property _interimAltitude
         * @type {number}
         */
        this._interimAltitude = INVALID_NUMBER;

        // TODO: This will be replaced with `this._sectorInControl` or something
        // when handoffs become possible. For now, just marking whether or not "we"
        // are the sector with control of the track.
        /**
         * Boolean value representing whether the track of this target is under
         * control of this particular scope.
         *
         * @for RadarTargetModel
         * @property _isUnderOurControl
         * @type {boolean}
         */
        this._isUnderOurControl = true;

        // TODO: Store the aircraft's initial route here. Yes, we want to intentionally
        // make a copy of the route and store it here, not point to the aircraft's route.
        // When the aircraft is told to fly a new route, this property should still show
        // the old route, until the controller updates it in the scope.
        /**
         * The flight plan route for the aircraft associated with this radar target
         *
         * @for RadarTargetModel
         * @property _routeString
         * @type {string}
         */
        this._routeString = '';

        /**
         * A 3 character (or less) alphanumeric string that is shown in the data block
         * The scratchpad is used for controller shorthand notes and other purposes
         *
         * @for RadarTargetModel
         * @property _scratchPadText
         * @type {string}
         */
        this._scratchPadText = '';

        /**
         * Active theme
         *
         * @for RadarTargetModel
         * @property _theme
         * @type {object}
         */
        this._theme = theme;

        this._init(aircraftModel)
            .enable();
    }

    /**
     * Angle away from the radar target to draw the leader line and data block
     *
     * @for RadarTargetModel
     * @property dataBlockLeaderDirection
     * @type {number}
     */
    get dataBlockLeaderDirection() {
        return this._dataBlockLeaderDirection;
    }

    /**
     * Length of leader line connecting radar target and data block
     *
     * @for RadarTargetModel
     * @property dataBlockLeaderLength
     * @type {number}
     */
    get dataBlockLeaderLength() {
        return this._dataBlockLeaderLength;
    }

    /**
     * Get the `PositionModel` for the aircraft associated with the radar target
     *
     * @for RadarTargetModel
     * @property positionModel
     * @type {PositionModel}
     */
    get positionModel() {
        return this.aircraftModel.positionModel;
    }

    /**
     * Get the latest known altitude for the aircraft associated with the radar target
     *
     * @for RadarTargetModel
     * @property positionModel
     * @type {PositionModel}
     */
    get indicatedAltitude() {
        return this.aircraftModel.altitude;
    }

    /**
     * @for RadarTargetModel
     * @property scratchPadText
     * @type {string}
     */
    get scratchPadText() {
        return this._scratchPadText;
    }

    set scratchPadText(text) {
        this._scratchPadText = text.slice(0, 5).toUpperCase();
    }

    /**
     * Track assumed state ('non-assumed' | 'assumed' | 'handoff')
     * ICAO Doc 4444 §8.2.7
     *
     * @for RadarTargetModel
     * @property assumedState
     * @type {string}
     */
    get assumedState() {
        return this._assumedState;
    }

    /**
     * Controller CFL override (hundreds of feet), or INVALID_NUMBER
     *
     * @for RadarTargetModel
     * @property cflOverride
     * @type {number}
     */
    get cflOverride() {
        return this._cflOverride;
    }

    set cflOverride(val) {
        this._cflOverride = val;
    }

    /**
     * @for RadarTargetModel
     * @property haloRadius
     * @type {number}
     */
    get haloRadius() {
        return this._haloRadius;
    }

    /**
     * @for RadarTargetModel
     * @property hasHalo
     * @type {boolean}
     */
    get hasHalo() {
        return this._haloRadius > 0;
    }

    /**
     * Complete initialization tasks
     *
     * @for RadarTargetModel
     * @method _init
     * @param theme {object}
     * @param aircraftModel {AircraftModel}
     * @private
     * @chainable
     */
    _init(aircraftModel) {
        this.aircraftModel = aircraftModel;
        this._cruiseAltitude = aircraftModel.fms.flightPlanAltitude;
        this._dataBlockLeaderDirection = this._theme.DATA_BLOCK.LEADER_DIRECTION;
        this._dataBlockLeaderLength = this._theme.DATA_BLOCK.LEADER_LENGTH;
        this._routeString = aircraftModel.fms.getRouteString();

        this.setDefaultScratchpad();

        return this;
    }

    /**
    * Disable handlers
    *
    * @for RadarTargetModel
    * @method enable
    * @chainable
    */
    enable() {
        this._eventBus.on(EVENT.SET_THEME, this._setTheme);

        return this;
    }

    /**
    * Enable handlers
    *
    * @for RadarTargetModel
    * @method disable
    * @chainable
    */
    disable() {
        this._eventBus.off(EVENT.SET_THEME, this._setTheme);

        return this;
    }

    /**
    * Reset all properties to their default state
    *
    * @for RadarTargetModel
    * @method reset
    * @chainable
    */
    reset() {
        this.aircraftModel = null;
        this._cruiseAltitude = INVALID_NUMBER;
        this._dataBlockLeaderDirection = INVALID_NUMBER;
        this._dataBlockLeaderLength = this._theme.DATA_BLOCK.LEADER_LENGTH;
        this._hasFullDataBlock = true;
        this._haloRadius = INVALID_NUMBER;
        this._hasSuppressedDataBlock = false;
        this._interimAltitude = INVALID_NUMBER;
        this._isUnderOurControl = true;
        this._routeString = '';

        return this;
    }

    /**
     * Cycle track assumed state: non-assumed → assumed → handoff → non-assumed
     * ICAO Doc 4444 §8.2.7 track ownership model
     *
     * @for RadarTargetModel
     * @method cycleAssumedState
     */
    cycleAssumedState() {
        const states = ['non-assumed', 'assumed', 'handoff'];
        const idx = states.indexOf(this._assumedState);

        this._assumedState = states[(idx + 1) % states.length];
    }

    /**
     * Set assumed state directly
     *
     * @for RadarTargetModel
     * @method setAssumedState
     * @param state {'non-assumed'|'assumed'|'handoff'}
     */
    setAssumedState(state) {
        if (['non-assumed', 'assumed', 'handoff'].includes(state)) {
            this._assumedState = state;
        }
    }

    /**
     * Assign a new "hard" altitude
     *
     * @for RadarTargetModel
     * @param altitude {number}
     * @return {array} [success of operation, system's response]
     */
    amendAltitude(altitude) {
        this._cruiseAltitude = altitude;

        return [true, 'AMEND ALTITUDE'];
    }

    /**
     * Generate a string to be used for the first row of a datablock
     *
     * @for RadarTargetModel
     * @method buildDataBlockRowOne
     * @returns {string}
     */
    buildDataBlockRowOne() {
        // ICAO Doc 4444 §8.2.8: Row 1 = identity (callsign only)
        return this.aircraftModel.callsign;
    }

    /**
     * Generate a string to be used for the second row of a datablock.
     * Format (ICAO Doc 4444 §8.2.8 style):
     *   FL[AFL][trend][→CFL]  GS
     * Examples:
     *   "FL007↑→060 115"  — climbing FL007 cleared FL060, GS 115 kt
     *   "FL180     362"   — level at FL180, GS 362 kt
     *
     * @for RadarTargetModel
     * @method buildDataBlockRowTwoPrimaryInfo
     * @returns {string}
     */
    buildDataBlockRowTwoPrimaryInfo() {
        const currentFL = round(this.aircraftModel.altitude / 100);
        const gs = round(this.aircraftModel.groundSpeed);
        const gsStr = leftPad(gs, 3);

        // Trend arrow — computed from CFL vs AFL
        const hasCflOverride = this._cflOverride !== INVALID_NUMBER && this._cflOverride > 0;
        const mcpAlt = this.aircraftModel.mcp ? this.aircraftModel.mcp.altitude : INVALID_NUMBER;
        const hasMcpAlt = !hasCflOverride && mcpAlt && mcpAlt !== INVALID_NUMBER && mcpAlt > 100;

        let altDiff;

        if (hasCflOverride) {
            altDiff = this.aircraftModel.altitude - (this._cflOverride * 100);
        } else if (hasMcpAlt) {
            altDiff = this.aircraftModel.altitude - mcpAlt;
        } else {
            altDiff = 0;
        }

        const trend = altDiff < -50 ? '\u2191' : altDiff > 50 ? '\u2193' : ' ';
        const aflStr = `FL${leftPad(currentFL, 3)}`;

        // CFL is now shown on its own separate row (buildDataBlockCflRow)
        return `${aflStr}${trend}     ${gsStr}`;
    }

    /**
     * CFL row — shown only when the cleared FL differs from the actual FL.
     * Format: "C→180"  (hidden = empty string when AFL ≈ CFL)
     *
     * @for RadarTargetModel
     * @method buildDataBlockCflRow
     * @returns {string}
     */
    buildDataBlockCflRow() {
        const currentFL = round(this.aircraftModel.altitude / 100);
        const hasCflOverride = this._cflOverride !== INVALID_NUMBER && this._cflOverride > 0;
        const mcpAlt = this.aircraftModel.mcp ? this.aircraftModel.mcp.altitude : INVALID_NUMBER;
        const hasMcpAlt = !hasCflOverride && mcpAlt && mcpAlt !== INVALID_NUMBER && mcpAlt > 100;

        let clearedFL;

        if (hasCflOverride) {
            clearedFL = this._cflOverride;
        } else if (hasMcpAlt) {
            clearedFL = round(mcpAlt / 100);
        } else {
            return '';
        }

        if (Math.abs(currentFL - clearedFL) <= 2) {
            return '';
        }

        return `C\u2192${leftPad(clearedFL, 3)}`;
    }

    /**
     * XFL row — shows the coordinated exit/transfer FL stored in the
     * controller state overlay (_eshhTrackStates).
     * Format: "X→200"  (empty string when no XFL is set)
     *
     * @for RadarTargetModel
     * @method buildDataBlockXflRow
     * @returns {string}
     */
    buildDataBlockXflRow() {
        try {
            const ts = window._eshhTrackStates &&
                window._eshhTrackStates[this.aircraftModel.callsign];

            if (!ts || !ts.xfl || ts.xfl <= 0) {
                return '';
            }

            return `X\u2192${leftPad(ts.xfl, 3)}`;
        } catch (e) {
            return '';
        }
    }

    /**
     * Generate a string to be used for the second row of a datablock
     * when the timeshare section is active
     *
     * @for RadarTargetModel
     * @method buildDataBlockRowTwoSecondaryInfo
     * @returns {string}
     */
    buildDataBlockRowTwoSecondaryInfo() {
        const paddedScratchPadText = _padEnd(
            this.scratchPadText,
            this._theme.DATA_BLOCK.SCRATCHPAD_CHARACTER_LIMIT,
            ' '
        );
        const paddedAircraftModelIcao = _padEnd(
            this.aircraftModel.model.icao.toUpperCase(),
            this._theme.DATA_BLOCK.AIRCRAFT_MODEL_ICAO_CHARACTER_LIMIT,
            ' '
        );
        const scratchPadText = paddedScratchPadText.slice(0, this._theme.DATA_BLOCK.SCRATCHPAD_CHARACTER_LIMIT);
        const aircraftModelIcao = paddedAircraftModelIcao.slice(0, this._theme.DATA_BLOCK.AIRCRAFT_MODEL_ICAO_CHARACTER_LIMIT);

        return `${scratchPadText} ${aircraftModelIcao}`;
    }

    /**
     * Generate the third row of a datablock (always present — ICAO §8.2.7).
     *
     * Per ICAO Doc 4444 §8.2.7 and real COOPANS/TopSky practice:
     *   Row 3 = aircraft type [WTC]   [assigned speed when speed restriction active]
     *
     * Format: "A359/H  250"  (type/wake + assigned speed when speed hold)
     *         "A359/H"       (type/wake only when no speed restriction)
     *
     * @for RadarTargetModel
     * @method buildDataBlockRowThree
     * @returns {string}
     */
    buildDataBlockRowThree() {
        // Aircraft type with wake turbulence category (e.g. "A359/H", "B738/M")
        const typeStr = this.aircraftModel.model.icao.toUpperCase().slice(0, 4);
        const wtc = Object.values(WAKE_TURBULENCE_CATEGORY).find(
            (WTC) => WTC.LETTER === this.aircraftModel.model.weightClass
        );
        const acType = wtc && wtc.APPEND ? `${typeStr}/${wtc.LETTER}` : typeStr;

        // Speed restriction check (HOLD = controller-issued speed)
        const mcp = this.aircraftModel.mcp;
        const speedHold = mcp &&
            mcp.speedMode === 'HOLD' &&
            mcp.speed && mcp.speed !== INVALID_NUMBER && mcp.speed > 0;

        if (speedHold) {
            return `${acType}  ${leftPad(round(mcp.speed), 3)}`;
        }

        return acType;
    }

    /**
     * Abstracts the math from the `CanvasController` used to determine
     * where the center of a datablock should be located
     *
     * @param {number} leaderIntersectionWithBlock
     */
    calculateDataBlockCenter(leaderIntersectionWithBlock) {
        const blockCenterOffset = {
            ctr: [0, 0],
            360: [0, -this._theme.DATA_BLOCK.HALF_HEIGHT],
            45: [this._theme.DATA_BLOCK.HALF_WIDTH, -this._theme.DATA_BLOCK.HALF_HEIGHT],
            90: [this._theme.DATA_BLOCK.HALF_WIDTH, 0],
            135: [this._theme.DATA_BLOCK.HALF_WIDTH, this._theme.DATA_BLOCK.HALF_HEIGHT],
            180: [0, this._theme.DATA_BLOCK.HALF_HEIGHT],
            225: [-this._theme.DATA_BLOCK.HALF_WIDTH, this._theme.DATA_BLOCK.HALF_HEIGHT],
            270: [-this._theme.DATA_BLOCK.HALF_WIDTH, 0],
            315: [-this._theme.DATA_BLOCK.HALF_WIDTH, -this._theme.DATA_BLOCK.HALF_HEIGHT]
        };
        const leaderEndToBlockCenter = blockCenterOffset[this.dataBlockLeaderDirection];

        return vadd(leaderIntersectionWithBlock, leaderEndToBlockCenter);
    }

    /**
    * Mark this radar target as NOT being controlled by "our" ScopeModel
    * Note that this will eventually be reworked so we can specify which
    * scope has control, not just whether or not "we" do.
    *
    * @for RadarTargetModel
    * @method markAsNotOurControl
    */
    markAsNotOurControl() {
        this._isUnderOurControl = false;
    }

    /**
     * Mark this radar target as being controlled by "our" ScopeModel
     * Note that this will eventually be reworked so we can specify which
     * scope has control, not just whether or not "we" do.
     *
     * @for RadarTargetModel
     * @method markAsOurControl
     */
    markAsOurControl() {
        this._isUnderOurControl = true;
    }

    /**
     * Change the direction and/or length of the data block leader line
     *
     * @for RadarTargetModel
     * @method moveDataBlock
     * @param commandArguments {string}
     * @return {array} [success of operation, system's response]
     */
    moveDataBlock(commandArguments) {
        if (_isEmpty(commandArguments)) {
            return [false, 'ERR: BAD SYNTAX'];
        }

        let desiredDirection = commandArguments;
        let desiredLength = '';

        if (commandArguments.indexOf(DATA_BLOCK_DIRECTION_LENGTH_SEPARATOR) !== INVALID_NUMBER) {
            const argumentPieces = commandArguments.split(DATA_BLOCK_DIRECTION_LENGTH_SEPARATOR);
            desiredDirection = parseInt(argumentPieces[0], DECIMAL_RADIX);
            desiredLength = parseInt(argumentPieces[1], DECIMAL_RADIX);

            if (_isEmpty(argumentPieces[0])) {
                desiredDirection = '';
            }
        }

        if (desiredLength > 6 || desiredLength < 0) {
            return [false, 'ERR: LEADER LENGTH 0-6 ONLY'];
        }

        if (desiredDirection !== '' && !_isNaN(desiredDirection)) {
            if (!_has(DATA_BLOCK_POSITION_MAP, desiredDirection)) {
                return [false, 'ERR: BAD SYNTAX'];
            }

            this._dataBlockLeaderDirection = DATA_BLOCK_POSITION_MAP[desiredDirection];
        }

        if (desiredLength !== '' && !_isNaN(desiredLength)) {
            this._dataBlockLeaderLength = desiredLength;
        }

        return [true, 'ADJUST DATA BLOCK'];
    }

    /**
     * Clear any existing halo
     *
     * @for RadarTargetModel
     * @method removeHalo
     * @return {array} [success of operation, system's response]
     */
    removeHalo() {
        if (!this.hasHalo) {
            return;
        }

        this._haloRadius = INVALID_NUMBER;

        return [true, 'TOGGLE HALO'];
    }

    /**
     * Set the radius of the halo
     *
     * @for RadarTargetModel
     * @method setHalo
     * @param radius {number}
     * @return {array} [success of operation, system's response]
     */
    setHalo(radius) {
        if (!this.hasHalo) {
            this._haloRadius = radius;

            return [true, 'TOGGLE HALO'];
        }

        if (radius === this._haloRadius) {
            return this.removeHalo();
        }

        this._haloRadius = radius;

        return [true, 'ADJUST HALO'];
    }

    /**
     * Set default value of the scratchpad
     *
     * @for RadarTargetModel
     * @method setDefaultScratchpad
     * @return {array} [success of operation, system's response]
     */
    setDefaultScratchpad() {
        if (this.aircraftModel.isDeparture()) {
            this.scratchPadText = this.aircraftModel.fms.getFlightPlanEntry();

            return [true, 'RESET SCRATCHPAD'];
        }

        this.scratchPadText = this.aircraftModel.destination.substr(1, 3);

        return [true, 'RESET SCRATCHPAD'];
    }

    /**
     * Set the value of the scratchpad
     *
     * @for RadarTargetModel
     * @method setScratchpad
     * @param scratchPadText {string}
     * @return {array} [success of operation, system's response]
     */
    setScratchpad(scratchPadText) {
        this.scratchPadText = scratchPadText;

        return [true, 'SET SCRATCHPAD'];
    }

    /**
     * Change theme to the specified name
     *
     * This should ONLY be called through the EventBus during a `SET_THEME` event,
     * thus ensuring that the same theme is always in use by all app components.
     *
     * This method must remain an arrow function in order to preserve the scope
     * of `this`, since it is being invoked by an EventBus callback.
     *
     * @for RadarTargetModel
     * @method _setTheme
     * @param themeName {string}
     */
    _setTheme = (themeName) => {
        if (!_has(THEME, themeName)) {
            console.error(`Expected valid theme to change to, but received '${themeName}'`);

            return;
        }

        this._theme = THEME[themeName];
    };
}
