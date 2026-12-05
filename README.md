# Voxa

Voxa is a real-time meeting app for small groups, with authenticated rooms, browser-based audio and video, screen sharing, chat, a collaborative whiteboard, and peer-to-peer file sharing. Meetings use Socket.io for room coordination and signaling, while WebRTC carries live media and shared files directly between participants.

## Features

- Account registration and login with protected meetings.
- Room creation and joining with participant presence.
- WebRTC audio/video calls and screen sharing, including a presenter spotlight.
- In-meeting chat with unread message counts.
- Collaborative whiteboard with drawing tools and room history for late joiners.
- Peer-to-peer file sharing with transfer progress.

## Tech stack

- Next.js App Router, React, and Tailwind CSS v4.
- Express, Socket.io, MongoDB, and Mongoose.
- JWT authentication and bcryptjs password hashing.
- WebRTC, RTCPeerConnection, and RTCDataChannel.

## Architecture

Each meeting uses a peer-to-peer WebRTC mesh: participants establish a connection with each of the other participants, with rooms capped at six people. Socket.io authenticates connections, manages room membership, and routes WebRTC offer, answer, and ICE-candidate signaling to participants in the same room.

Files are transferred over RTCDataChannel in chunks rather than through the application server. Whiteboard stroke-start, stroke-points, and clear events are relayed through Socket.io; the server keeps strokes in memory per room and returns them to participants who request the board state when joining.

## Security and encryption

WebRTC encrypts media with DTLS-SRTP and data channels with DTLS. Socket.io connections are JWT-authenticated; account passwords are hashed with bcrypt. The server uses Helmet, HTTP and per-socket rate limits, and input validation for authentication and media state. Run production deployments behind HTTPS/WSS and configure the allowed client origin and production secrets securely.

## Setup

### Prerequisites

- Node.js 20.19 or newer and npm.
- MongoDB, either locally or through a hosted deployment.

### Server

In PowerShell:

```powershell
cd server
Copy-Item .env.example .env
npm install
```

Set `MONGO_URI` and `JWT_SECRET` in `server/.env`, and set `CLIENT_URL` to the client origin if it differs from `http://localhost:3000`. Start the server with:

```powershell
node server.js
```

The server listens on port `5001` by default.

### Client

In a second terminal:

```powershell
cd client
Copy-Item .env.example .env.local
npm install
npm run dev
```

The client listens on port `3000` by default. `NEXT_PUBLIC_SERVER_URL` should point to the server, which defaults to `http://localhost:5001`.

## Project structure

```text
client/
  app/                 Next.js routes and meeting page
  components/          Meeting, UI, and shared components
  context/             Authentication context
  hooks/               Media, WebRTC, file transfer, and whiteboard hooks
  lib/                 API, socket, and meeting helpers
server/
  config/              Database connection
  controllers/         HTTP controllers
  middleware/          HTTP and socket authentication
  models/              Mongoose models
  routes/              Express routes
  scripts/             Socket test scripts
  sockets/             Room, signaling, chat, media, and board handlers
  utils/               Shared socket utilities
```

## Known limitations

- Mesh topology increases connection and bandwidth requirements as group size grows; rooms are limited to six participants.
- The server uses public STUN servers only. Some restrictive networks require a TURN server.
- Rooms and whiteboard state are stored in server memory and reset on restart.
- Shared files are limited to 25 MB and are held in browser memory during transfer.

## Screenshots

_Screenshots will be added here._
