const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const joinScreen = document.getElementById('join-screen');
const senderScreen = document.getElementById('sender-screen');
const manualCodeInput = document.getElementById('manual-code');
const joinError = document.getElementById('join-error');

const btnScan = document.getElementById('btn-scan');
const btnJoinManual = document.getElementById('btn-join-manual');
const scannerOverlay = document.getElementById('scanner-overlay');
const btnCloseScanner = document.getElementById('btn-close-scanner');
const videoFeed = document.getElementById('video-feed');

const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const sendConfirmation = document.getElementById('send-confirmation');

let socket;
let reconnectTimeout = null;
let scanning = false;
let stream = null;

function connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    const host = window.location.host;
    socket = new WebSocket(`${protocol}${host}`);

    socket.onopen = () => {
        console.log('Connected to server');
        statusDot.classList.add('connected');
        statusText.textContent = 'Connected';
    };

    socket.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);

            if (data.type === 'joined') {
                toggleView('sender');
            } else if (data.type === 'error') {
                showError(data.message);
            }
        } catch (e) {
            console.error('Failed to parse message:', event.data);
        }
    };

    socket.onclose = () => {
        console.log('Disconnected from server');
        statusDot.classList.remove('connected');
        statusText.textContent = 'Disconnected. Retrying...';

        if (!joinScreen.classList.contains('hidden')) {
            // Still on join screen, just wait
        } else {
            // Was joined, go back to join screen
            toggleView('join');
        }

        clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(connect, 3000);
    };

    socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        socket.close();
    };
}

function toggleView(view) {
    if (view === 'sender') {
        joinScreen.classList.add('hidden');
        senderScreen.classList.remove('hidden');
    } else {
        joinScreen.classList.remove('hidden');
        senderScreen.classList.add('hidden');
    }
}

function showError(msg) {
    joinError.textContent = msg;
    joinError.classList.remove('hidden');
    setTimeout(() => {
        joinError.classList.add('hidden');
    }, 4000);
}

function joinRoom(code) {
    if (!code) return;
    if (socket && socket.readyState === 1) {
        socket.send(JSON.stringify({
            type: 'join',
            code: code.toUpperCase()
        }));
    } else {
        alert('Not connected to server. Please wait...');
    }
}

// QR Scanner Implementation
async function startScanner() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }
        });
        videoFeed.srcObject = stream;
        videoFeed.setAttribute('playsinline', true); // required to auto-play on iOS
        videoFeed.play();

        scannerOverlay.classList.remove('hidden');
        scanning = true;
        requestAnimationFrame(tick);
    } catch (err) {
        console.error('Camera access denied or unavailable:', err);
        showError('Camera access denied. Please enter code manually.');
    }
}

function stopScanner() {
    scanning = false;
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }
    scannerOverlay.classList.add('hidden');
}

function tick() {
    if (!scanning) return;

    if (videoFeed.readyState === videoFeed.HAVE_ENOUGH_DATA) {
        const canvas = document.createElement('canvas');
        canvas.width = videoFeed.videoWidth;
        canvas.height = videoFeed.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoFeed, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code) {
            console.log('QR Code detected:', code.data);
            joinRoom(code.data);
            stopScanner();
            return;
        }
    }
    requestAnimationFrame(tick);
}

function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    if (socket && socket.readyState === 1) {
        socket.send(JSON.stringify({
            type: 'text',
            text: text
        }));
        messageInput.value = '';
        showConfirmation();
    }
}

function showConfirmation() {
    sendConfirmation.classList.add('show');
    setTimeout(() => {
        sendConfirmation.classList.remove('show');
    }, 1500);
}

// Event Listeners
btnScan.addEventListener('click', startScanner);
btnCloseScanner.addEventListener('click', stopScanner);
btnJoinManual.addEventListener('click', () => joinRoom(manualCodeInput.value));

messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

sendBtn.addEventListener('click', sendMessage);

connect();
