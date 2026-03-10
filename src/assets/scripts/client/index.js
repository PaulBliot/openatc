import $ from 'jquery';
import App from './App';

require('raf').polyfill();

// Mark desktop (Electron) so layout/CSS can ensure radar view is visible
if (typeof window !== 'undefined' && window.location.search.indexOf('desktop=1') !== -1) {
    document.documentElement.classList.add('desktop');
    document.body.classList.add('desktop');
}

/**
 * Entry point for the application.
 *
 * Provides a way to grab the `body` element of the document and pass it to the app.
 */
export default (() => {
    const $body = $('body');
    // eslint-disable-next-line no-unused-vars
    const app = new App($body);
})();
