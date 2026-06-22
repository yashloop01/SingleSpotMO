# 📱 SingleSpot

SingleSpot is a lightweight, local-network clipboard share tool. It allows you to send text from your mobile phone to your PC instantly via a WebSocket connection, with automatic clipboard copying on the receiver end.

## 🚀 Features
- **Instant Relay**: No delay between sending on mobile and receiving on PC.
- **Auto-Copy**: Text is automatically copied to the PC's clipboard.
- **Room Codes**: Secure pairing using short room codes and QR codes.
- **Zero Installation (Frontend)**: No frameworks, no build tools—just vanilla HTML/JS.
- **Local Only**: Designed to work on your local network without needing internet access.

## 🛠️ Setup Instructions

### 1. Prerequisites
- Install [Node.js](https://nodejs.org/) on your laptop.

### 2. Start the Server
1. Download or clone this repository.
2. Open a terminal in the project folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   node server.js
   ```
5. **Important:** If you are on Windows, you may need to open port `3000` in your Windows Firewall to allow your phone to connect.

### 3. Connecting Your Devices
- **On your PC:** Open your browser to `http://localhost:3000`. You will see a QR code and a 6-character room code.
- **On your Phone:** Open the browser and go to `http://<your-local-ip>:3000/mobile.html`.
  - *(The server will print your local IP address in the terminal when it starts)*.
- **Pair:** Scan the QR code or enter the room code manually on your phone.

## 📁 Project Structure
- `server.js`: The Node.js WebSocket server (The "Brain").
- `public/`: Separate HTML, CSS, and JS files for PC and Mobile.
- `single-file/`: Combined single-file versions for easy sharing.
- `package.json`: Project dependencies.

## 📜 License
MIT
