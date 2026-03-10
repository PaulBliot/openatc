const express = require('express');
const http = require('http');
const path = require('path');
const colors = require('ansi-colors');

const app = express();
const server = http.Server(app);

// App root = public/ (index.html lives here); assets/ is sibling of public/
const appRoot = path.join(__dirname, '/../../../');
const assetsRoot = path.join(appRoot, '..', 'assets');
const indexHtml = path.join(appRoot, 'index.html');

app.use('/assets', express.static(assetsRoot));

app.get('/', (req, res) => {
    res.sendFile(indexHtml);
});

/**
 * Start the HTTP server (used by Electron desktop app and by CLI).
 * @param {number} [port] - Port to listen on (default: process.env.PORT || 3003)
 * @returns {Promise<number>} Resolves with the port when listening
 */
function startServer(port) {
    const requestedPort = Number(port || process.env.PORT || 3003);

    return new Promise((resolve, reject) => {
        server.listen(requestedPort, () => {
            console.log(colors.green.bold(`\nListening on PORT ${requestedPort}`));
            resolve(requestedPort);
        });
        server.on('error', reject);
    });
}

module.exports = { server, startServer };

// When run directly with node (e.g. npm start), start the server
if (require.main === module) {
    startServer().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}