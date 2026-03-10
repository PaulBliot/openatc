import $ from 'jquery';
import AirportController from '../airport/AirportController';
import EventBus from '../lib/EventBus';
import { EVENT } from '../constants/eventNames';
import { SELECTORS } from '../constants/selectors';
import { STORAGE_KEY } from '../constants/storageKeys';

const RADIO_CHANNEL_KEYS = ['twr', 'app', 'dep'];

/**
 * Controller for the radio / comms panel.
 * Renders TWR, APP, DEP (and optional) channels with frequencies;
 * allows selecting the active channel (training context).
 *
 * @class RadioPanelController
 */
export default class RadioPanelController {
    /**
     * @constructor
     * @param $element {jQuery} root element containing the radio panel (e.g. body)
     */
    constructor($element) {
        this._eventBus = EventBus;
        this.$element = $element;
        this.$panel = null;
        this.$list = null;
        this._activeChannelKey = null;

        this._setupHandlers();
    }

    /**
     * Initialize the panel: find DOM nodes and build channel list.
     *
     * @for RadioPanelController
     * @method init
     * @chainable
     */
    init() {
        this.$panel = this.$element.find(`#${SELECTORS.IDS.RADIO_PANEL}`);
        this.$list = this.$panel.find(SELECTORS.DOM_SELECTORS.RADIO_PANEL_LIST);

        if (!this.$list.length) {
            return this;
        }

        this._buildList();
        this._restoreActiveChannel();
        this.enable();

        return this;
    }

    _setupHandlers() {
        this._onAirportChangeHandler = this._onAirportChange.bind(this);
        this._onChannelClickHandler = this._onChannelClick.bind(this);
    }

    enable() {
        this._eventBus.on(EVENT.AIRPORT_CHANGE, this._onAirportChangeHandler);
        if (this.$list && this.$list.length) {
            this.$list.on('click', '.js-radioPanel-item', this._onChannelClickHandler);
        }
        return this;
    }

    disable() {
        this._eventBus.off(EVENT.AIRPORT_CHANGE, this._onAirportChangeHandler);
        if (this.$list && this.$list.length) {
            this.$list.off('click', '.js-radioPanel-item', this._onChannelClickHandler);
        }
        return this;
    }

    _onAirportChange() {
        this._buildList();
        this._restoreActiveChannel();
    }

    _onChannelClick(event) {
        const $item = $(event.currentTarget);
        const channelKey = $item.data('channel');
        if (channelKey) {
            this.setActiveChannel(channelKey);
        }
    }

    /**
     * Build channel rows from airport radio data.
     *
     * @for RadioPanelController
     * @method _buildList
     * @private
     */
    _buildList() {
        if (!this.$list || !this.$list.length) {
            return;
        }

        this.$list.empty();

        const airport = AirportController.airport_get();
        if (!airport || !airport.radio) {
            return;
        }

        const radio = airport.radio;

        RADIO_CHANNEL_KEYS.forEach((key) => {
            const label = radio[key];
            const freqKey = `${key}_frequency`;
            const frequency = radio[freqKey] || '—';

            if (!label) {
                return;
            }

            const $li = $('<li class="radioPanel-item js-radioPanel-item"></li>');
            $li.attr('data-channel', key);
            $li.data('channel', key);
            $li.append($('<span class="radioPanel-itemLabel"></span>').text(label));
            $li.append($('<span class="radioPanel-itemFreq"></span>').text(frequency));
            this.$list.append($li);
        });
    }

    /**
     * Set the active channel and update UI / persistence.
     *
     * @for RadioPanelController
     * @method setActiveChannel
     * @param channelKey {string} one of 'twr', 'app', 'dep'
     */
    setActiveChannel(channelKey) {
        this._activeChannelKey = channelKey;

        try {
            localStorage.setItem(STORAGE_KEY.RADIO_ACTIVE_CHANNEL, channelKey);
        } catch (e) {
            // ignore
        }

        if (this.$list) {
            this.$list.find('.js-radioPanel-item').removeClass(SELECTORS.CLASSNAMES.RADIO_PANEL_ITEM_ACTIVE);
            this.$list.find(`.js-radioPanel-item[data-channel="${channelKey}"]`).addClass(SELECTORS.CLASSNAMES.RADIO_PANEL_ITEM_ACTIVE);
        }
    }

    /**
     * Restore active channel from localStorage if valid for current airport.
     *
     * @for RadioPanelController
     * @method _restoreActiveChannel
     * @private
     */
    _restoreActiveChannel() {
        let saved = null;
        try {
            saved = localStorage.getItem(STORAGE_KEY.RADIO_ACTIVE_CHANNEL);
        } catch (e) {
            // ignore
        }
        if (saved && RADIO_CHANNEL_KEYS.indexOf(saved) !== -1) {
            this.setActiveChannel(saved);
        } else if (RADIO_CHANNEL_KEYS.length > 0) {
            this.setActiveChannel(RADIO_CHANNEL_KEYS[0]);
        }
    }

    /**
     * Get the currently selected channel key.
     *
     * @for RadioPanelController
     * @method getActiveChannelKey
     * @return {string|null}
     */
    getActiveChannelKey() {
        return this._activeChannelKey;
    }
}
