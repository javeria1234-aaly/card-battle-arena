# Card Battle Arena

Card Battle Arena is a real-time, two-player card battle game. The React/Vite frontend communicates with a FastAPI backend over WebSockets. Players are placed in a matchmaking queue and take turns attacking until one player's HP reaches zero.

## Features

- Real-time two-player matchmaking
- Turn-based combat over WebSockets
- 15 cards with attack, defense, and energy stats
- Random six-card deck for each browser session
- 100 HP and 10 starting energy per player
- Energy cost validation and +3 energy regeneration after a turn
- Battle log, round counter, responsive layout, and game-over state
- REST endpoints for backend health and server statistics

## Card Pool

Fire Dragon, Ice Wizard, Thunder Beast, Stone Golem, Forest Elf, Dark Knight, Phoenix, Frost Mage, Shadow Assassin, Holy Priest, Sea Dragon, Storm Mage, Nature Spirit, Demon Lord, and Angel Guardian.

## Tech Stack

- Frontend: React 19, Vite 8, CSS, browser WebSocket API
- Backend: Python 3.10+, FastAPI, Uvicorn
- Deployment configuration: Railway/Nixpacks

## Local Development

### 1. Start the backend

From the repository root:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS/Linux
source .venv/bin/activate
```

Install dependencies and start FastAPI:

```bash
pip install -r requirements.txt
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend is available at `http://localhost:8000` and its WebSocket endpoint is `ws://localhost:8000/ws`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Open the page in two browser windows or tabs to test matchmaking and play against another connected player.

## How to Play

1. Wait for the frontend to connect to the backend.
2. Select **Find Match** in two browser sessions.
3. Player 1 starts the match and takes the first turn.
4. Play a card when it is your turn and you have enough energy.
5. The server calculates damage as `card attack + random value from 0 to 4`.
6. The opponent's turn begins, and the active player's energy is increased by 3, up to 10.
7. The first player whose HP reaches 0 loses. Use **Play Again** to return to the lobby.

## Game Rules

- Both players start with 100 HP and 10 energy.
- Card energy costs range from 2 to 6.
- Damage has a minimum of 5.
- Defense matters: each player's "active defense" is the defense stat of the last card they played. It blocks 30% of the next incoming hit before the 5-damage floor is applied.
- The backend validates the game room, player membership, turn order, and available energy.
- If a player disconnects, the opponent is notified and the active game is removed.

## Backend API

### REST endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Backend status and connected-player summary |
| `GET` | `/stats` | Connected players, waiting players, active games, and timestamp |

### WebSocket messages

Connect to `ws://localhost:8000/ws`. The frontend sends:

```json
{"type":"find_match"}
```

```json
{"type":"cancel_match"}
```

```json
{
  "type": "attack",
  "game_id": "game-id",
  "card": {
    "id": 1,
    "name": "Fire Dragon",
    "emoji": "dragon",
    "attack": 25,
    "defense": 10,
    "energy": 4
  }
}
```

The server emits `connection`, `waiting`, `match_found`, `game_state`, `game_over`, `opponent_disconnected`, and `error` messages.

## Deployment

### Backend on Railway

The repository includes `railway.json` and `Procfile`. Railway uses:

```bash
cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT
```

After deployment, verify the service at `https://your-backend-domain/` and use `wss://your-backend-domain/ws` for the WebSocket connection.

### Frontend

Build the frontend for Vercel, Netlify, or another static host:

```bash
cd frontend
npm run build
```

The production files are generated in `frontend/dist`.

For a deployed frontend, create `frontend/.env.production` with the Railway WebSocket URL before building:

```env
VITE_WS_URL=wss://your-backend-domain/ws
```

Without `VITE_WS_URL`, the frontend uses `ws://localhost:8000/ws` locally and automatically uses the current host with `wss://` when served over HTTPS.

## Project Structure

```text
card-battle-arena/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── test_websocket.py
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── Procfile
├── railway.json
└── README.md
```

## License

Free to use and modify.
