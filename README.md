<div align="center">

![PeerDrop Banner](assets/banner.png)

</div>

---

## Platform Preview

<div align="center">

![PeerDrop Preview](assets/preview.png)

</div>

---

## How It Works

1. Open PeerDrop and click **New Room** - a QR code appears
2. Scan QR with your phone - WebRTC connection established
3. Both devices can **send AND receive** files directly

> **Zero server storage.** Files never touch a server. The Flask backend only handles signaling. All file data flows directly between browsers over encrypted WebRTC data channels.

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + Vite 6 | UI and bundling |
| **Styling** | Tailwind CSS 3 | Utility-first styling |
| **Signaling** | Flask (Python) | Room management, long-polling + SSE |
| **Transfer** | WebRTC Data Channels | P2P file transfer (64KB chunks) |
| **QR Code** | qrcode.react | Room sharing via QR |
| **Pkg Manager** | pnpm | Fast, disk-efficient installs |

## Quick Start

### Prerequisites

- **Python 3.8+** with pip
- **Node.js 18+** with [pnpm](https://pnpm.io/installation)

### Setup

```bash
# Clone the repo
git clone https://github.com/yourusername/peerdrop.git
cd peerdrop

# Terminal 1 - Start the signaling server
cd server
pip install flask
python app.py

# Terminal 2 - Start the frontend
cd client
pnpm install
pnpm dev
```

Or use the run script:

```bash
chmod +x run.sh
./run.sh
```

> **Mobile Access:** Open `http://<YOUR-LAN-IP>:3000` (not localhost) so the QR code encodes your LAN IP. Vite prints the Network URL when it starts. Both devices must be on the same WiFi.

## Running Tests

```bash
# Server - 54 tests (unittest, zero deps)
cd server && python test_server.py

# Client - 57 tests (Node.js, zero deps)
cd client && node test_client.js
```

## Project Structure

```
peerdrop/
  server/
    app.py              # Flask signaling server
    requirements.txt    # Just flask
    test_server.py      # 54 unit tests
  client/
    public/
    src/
      components/       # Logo, StatusBadge, QRDisplay, FileDropZone,
                        # TransferProgress, TransferComplete
      hooks/            # useWebRTC - WebRTC + file chunking
      lib/              # signaling.js, utils.js
      pages/            # Home, Room (creator), Join (scanner)
      App.jsx           # Router
      main.jsx          # Entry point
      index.css         # Tailwind + global styles
    index.html
    package.json
    vite.config.js      # Dev server + Flask proxy
    tailwind.config.js
    postcss.config.js
    test_client.js      # 57 unit tests
  assets/
    banner.png          # README banner image
    preview.png         # Platform preview screenshot
  run.sh
  .gitignore
  README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server status + active room/client count |
| `POST` | `/api/room/create` | Create a new room, returns room_id + client_id |
| `POST` | `/api/room/:id/join` | Join existing room (max 2 peers) |
| `GET` | `/api/room/:id/status` | Room info (peer count, timestamps) |
| `POST` | `/api/room/:id/leave` | Leave room, notify peer |
| `POST` | `/api/signal` | Send offer/answer/ICE to peer |
| `GET` | `/api/signal/poll/:clientId` | Long-poll for signaling events |
| `GET` | `/api/signal/sse/:clientId` | SSE stream for signaling events |

## Security and Privacy

- **No server storage** - files transfer directly between browsers via WebRTC
- **Encrypted transport** - WebRTC data channels use DTLS encryption
- **Ephemeral rooms** - rooms auto-expire after 30 minutes of inactivity
- **No tracking** - no analytics, no cookies, no user accounts

## License

MIT

---

<div align="center">

**Built with love using WebRTC, React, and Flask**

</div>
