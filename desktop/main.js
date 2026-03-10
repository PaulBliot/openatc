const path = require('path');
const { app, BrowserWindow, dialog } = require('electron');

const DEFAULT_PORT = Number(process.env.OPENSCOPE_PORT || 3003);

let mainWindow = null;
let serverRef = null;

function getServerPath() {
    return path.join(app.getAppPath(), 'public', 'assets', 'scripts', 'server', 'index.js');
}

function showError(message, detail) {
    console.error('Desktop startup failed:', message, detail || '');
    dialog.showErrorBox('OpenScope Horn APS', [message, detail].filter(Boolean).join('\n\n'));
}

function createWindow(port) {
    mainWindow = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 1100,
        minHeight: 700,
        title: 'OpenScope Horn APS',
        autoHideMenuBar: true,
        backgroundColor: '#0c1524',
        show: false,
        webPreferences: {
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadURL(`http://127.0.0.1:${port}/?desktop=1`);
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        mainWindow.focus();
    });
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

function tryPort(serverModule, port) {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Server listen timeout')), 5000);
        serverModule.server.once('error', (err) => {
            clearTimeout(timeout);
            reject(err);
        });
        serverModule.server.listen(port, () => {
            clearTimeout(timeout);
            resolve(port);
        });
    });
}

async function startDesktop() {
    // Tell the server where to find training scenarios.
    // In a packaged app they are bundled into Resources/scenarios/;
    // in dev mode they live two levels up in openscope-horn/scenarios/.
    const scenariosPath = app.isPackaged
        ? path.join(process.resourcesPath, 'scenarios')
        : path.join(__dirname, '..', '..', '..', 'openscope-horn', 'scenarios');
    process.env.ESHH_SCENARIOS_DIR = scenariosPath;

    const serverPath = getServerPath();
    let serverModule;

    try {
        serverModule = require(serverPath);
    } catch (err) {
        showError(
            'Could not load the server. Run from the project root and build first.',
            `npm run build:dev\nnpm run desktop:dev\n\n${err.message}`
        );
        app.quit();
        return;
    }

    if (typeof serverModule.startServer !== 'function') {
        showError(
            'Server module is outdated. Build the app first.',
            'Run: npm run build:dev\nThen: npm run desktop:dev'
        );
        app.quit();
        return;
    }

    let port = DEFAULT_PORT;
    const portsToTry = [DEFAULT_PORT, 3004, 3005, 3010];

    for (const p of portsToTry) {
        try {
            port = await serverModule.startServer(p);
            serverRef = serverModule.server;
            createWindow(port);
            return;
        } catch (err) {
            if (err.code === 'EADDRINUSE') {
                continue;
            }
            showError('Server failed to start.', err.message);
            app.quit();
            return;
        }
    }

    showError(
        `Could not start server: ports ${portsToTry.join(', ')} are in use.`,
        'Close other apps using these ports or set OPENSCOPE_PORT=3011'
    );
    app.quit();
}

app.on('window-all-closed', () => {
    if (serverRef && serverRef.listening) {
        serverRef.close();
    }

    app.quit();
});

app.whenReady()
    .then(startDesktop)
    .catch((error) => {
        showError('Desktop startup failed', error.message);
        app.quit();
    });
