const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const qrcode = require('qrcode');
const { WebSocketServer } = require('ws');

const PORT = 3000;
const HOST = '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');

// Room management
const roomCodes = new Map();        // code -> pcSocket
const pcToCode = new Map();        // pcSocket -> code
const mobileToPc = new Map();      // mobileSocket -> pcSocket

function generateRoomCode() {
    return crypto.randomBytes(3).toString('hex').toUpperCase().substring(0, 6).padStart(6, '0');
}

const server = http.createServer((req, res) => {
    let relativePath = req.url === '/' ? 'pc.html' : req.url;
    let filePath = path.join(PUBLIC_DIR, relativePath);

    if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(404);
            return res.end('404 Not Found');
        }

        const ext = path.extname(filePath);
        let contentType = 'text/plain';
        if (ext === '.html') contentType = 'text/html';
        if (ext === '.css') contentType = 'text/css';
        if (ext === '.js') contentType = 'application/javascript';

        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
    });
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');

    ws.on('message', async (data) => {
        try {
            const message = JSON.parse(data);

            // PC Registration
            if (message.type === 'register' && message.role === 'pc') {
                const code = generateRoomCode();
                roomCodes.set(code, ws);
                pcToCode.set(ws, code);

                // Generate QR code (data URL) for the room code
                // Note: The QR code should just contain the room code string
                const qrImage = await qrcode.toDataURL(code);

                ws.send(JSON.stringify({
                    type: 'roomCode',
                    code: code,
                    qr: qrImage
                }));
                console.log(`PC registered. Room Code: ${code}`);
            }
            // Mobile Join
            else if (message.type === 'join' && message.code) {
                const pcSocket = roomCodes.get(message.code);
                if (pcSocket && pcSocket.readyState === 1) {
                    mobileToPc.set(ws, pcSocket);
                    ws.send(JSON.stringify({ type: 'joined', success: true }));

                    // Notify the PC that a mobile device has joined
                    pcSocket.send(JSON.stringify({ type: 'mobileJoined' }));

                    console.log(`Mobile client joined room: ${message.code}`);
                } else {
                    ws.send(JSON.stringify({ type: 'error', message: 'Invalid or expired code' }));
                    console.log(`Join attempt failed for code: ${message.code}`);
                }
            }
            // Text Relay
            else if (message.type === 'text') {
                const targetPc = mobileToPc.get(ws);
                if (targetPc && targetPc.readyState === 1) {
                    targetPc.send(JSON.stringify(message));
                } else {
                    ws.send(JSON.stringify({ type: 'error', message: 'Not linked to a valid PC' }));
                }
            }
        } catch (e) {
            console.error('Invalid message format received:', data.toString());
        }
    });

    ws.on('close', () => {
        if (pcToCode.has(ws)) {
            const code = pcToCode.get(ws);
            roomCodes.delete(code);
            pcToCode.delete(ws);

            for (const [mobileWs, pcWs] of mobileToPc.entries()) {
                if (pcWs === ws) {
                    mobileToPc.delete(mobileWs);
                }
            }
            console.log(`PC disconnected. Room ${code} destroyed.`);
        }
        else {
            mobileToPc.delete(ws);
            console.log('Mobile client disconnected.');
        }
    });
});

server.listen(PORT, HOST, () => {
    console.log(`\nSingleSpot server started on port ${PORT}`);
    console.log('--------------------------------------------------');

    const interfaces = os.networkInterfaces();
    console.log('Local IPv4 Addresses:');

    Object.keys(interfaces).forEach((name) => {
        const networkInterface = interfaces[name];
        networkInterface.forEach((details) => {
            if (details.family === 'IPv4') {
                console.log(`  ${name}: ${details.address}`);
            }
        });
    });

    console.log('--------------------------------------------------');
    console.log(`PC View: http://localhost:${PORT}/`);
    console.log(`Mobile View: http://localhost:${PORT}/mobile.html`);
    console.log('--------------------------------------------------\n');
});
