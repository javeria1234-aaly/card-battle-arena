# ⚔️ Card Battle Arena

A real-time multiplayer card battle game built with React + Vite (frontend) and FastAPI (backend).

## Features ✨

- **15 Unique Cards** with different Attack, Defense, and Energy stats
- **Turn-Based Combat** system with AI opponent
- **Energy Management** - 10 energy per turn with regeneration
- **Beautiful UI** with dark theme and smooth animations
- **Real-Time WebSocket** connection for multiplayer
- **Responsive Design** - Works on desktop and mobile
- **Game Log** showing last 5 actions
- **Winner Detection** with Game Over modal

## Cards Included 🃏

- 🐉 Fire Dragon
- 🧙 Ice Wizard
- ⚡ Thunder Beast
- 🗿 Stone Golem
- 🧝 Forest Elf
- 🛡️ Dark Knight
- 🔥 Phoenix
- ❄️ Frost Mage
- 👤 Shadow Assassin
- 🙏 Holy Priest
- 🐲 Sea Dragon
- ⛈️ Storm Mage
- 🌿 Nature Spirit
- 😈 Demon Lord
- 👼 Angel Guardian

## Tech Stack 🛠️

### Frontend
- React 19.2.8
- Vite 8.2.0
- CSS3 with Animations
- WebSocket (browser)

### Backend
- FastAPI
- WebSocket (server)
- Python 3.10+

## Installation 📦

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:5173`

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Backend runs on: `http://localhost:8000`
WebSocket: `ws://localhost:8000/ws`

## How to Play 🎮

1. Open `http://localhost:5173` in your browser
2. Click on a card to play it
3. Cost Energy based on card
4. Damage = Card Attack - (Opponent Energy / 2) + Random(0-4)
5. Game ends when either player HP reaches 0
6. Click "New Game" to reset

## Game Mechanics ⚙️

- Each player starts with **100 HP**
- Each turn grants **10 energy** (max 10)
- Each card costs **2-6 energy**
- Energy regenerates **+3 per turn** after playing
- AI opponent plays **random cards**
- Game ends when **HP ≤ 0**

## Deployment 🚀

### Frontend (Vercel/Netlify)
1. Push code to GitHub
2. Connect Vercel/Netlify to your repo
3. Deploy automatically

### Backend (Render/Railway)
1. Create account on Render.com
2. New Web Service → Select GitHub repo
3. Set start command: `uvicorn main:app --host 0.0.0.0`
4. Deploy

## Environment Variables 🔐

Create `.env` file in backend:
```
API_URL=https://your-backend-url.com
```

Update frontend WebSocket URL in `src/App.jsx`:
```javascript
const ws = new WebSocket("wss://your-backend-url.com/ws");
```

## File Structure 📁

```
card-battle-arena/
├── frontend/
│   ├── src/
│   │   ├── App.jsx (Main game component)
│   │   ├── App.css (Styling + animations)
│   │   ├── index.css (Global styles)
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
├── backend/
│   ├── main.py (FastAPI server + WebSocket)
│   └── requirements.txt
├── .gitignore
└── README.md
```

## API Endpoints 🔌

### REST
- `GET /` - Server status
- `GET /stats` - Active games & players

### WebSocket
- `ws://localhost:8000/ws` - Main game connection

### Messages
```json
{
  "type": "attack",
  "damage": 25,
  "card": {"name": "Fire Dragon", "emoji": "🐉"}
}
```

## License 📜

Free to use and modify!

## Author ✍️

Built with ❤️ using React + FastAPI

---

**Enjoy the game! 🎮⚔️**
