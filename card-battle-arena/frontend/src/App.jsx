import { useEffect, useState, useRef } from "react";
import "./App.css";

const CARD_POOL = [
  {
    id: 1,
    name: "Fire Dragon",
    emoji: "🐉",
    attack: 25,
    defense: 10,
    energy: 4,
  },
  {
    id: 2,
    name: "Ice Wizard",
    emoji: "🧙",
    attack: 18,
    defense: 15,
    energy: 3,
  },
  {
    id: 3,
    name: "Thunder Beast",
    emoji: "⚡",
    attack: 30,
    defense: 8,
    energy: 5,
  },
  {
    id: 4,
    name: "Stone Golem",
    emoji: "🗿",
    attack: 15,
    defense: 25,
    energy: 4,
  },
  {
    id: 5,
    name: "Forest Elf",
    emoji: "🧝",
    attack: 12,
    defense: 12,
    energy: 2,
  },
  {
    id: 6,
    name: "Dark Knight",
    emoji: "🛡️",
    attack: 22,
    defense: 18,
    energy: 4,
  },
  {
    id: 7,
    name: "Phoenix",
    emoji: "🔥",
    attack: 28,
    defense: 12,
    energy: 5,
  },
  {
    id: 8,
    name: "Frost Mage",
    emoji: "❄️",
    attack: 20,
    defense: 10,
    energy: 3,
  },
  {
    id: 9,
    name: "Shadow Assassin",
    emoji: "👤",
    attack: 32,
    defense: 5,
    energy: 4,
  },
  {
    id: 10,
    name: "Holy Priest",
    emoji: "🙏",
    attack: 10,
    defense: 20,
    energy: 3,
  },
  {
    id: 11,
    name: "Sea Dragon",
    emoji: "🐲",
    attack: 24,
    defense: 14,
    energy: 4,
  },
  {
    id: 12,
    name: "Storm Mage",
    emoji: "⛈️",
    attack: 26,
    defense: 11,
    energy: 4,
  },
  {
    id: 13,
    name: "Nature Spirit",
    emoji: "🌿",
    attack: 16,
    defense: 19,
    energy: 3,
  },
  {
    id: 14,
    name: "Demon Lord",
    emoji: "😈",
    attack: 35,
    defense: 10,
    energy: 6,
  },
  {
    id: 15,
    name: "Angel Guardian",
    emoji: "👼",
    attack: 18,
    defense: 22,
    energy: 4,
  },
];


function App() {
  const socketRef = useRef(null);
  
  const [playerName, setPlayerName] = useState("");
  const [opponentName, setOpponentName] = useState("AI Opponent 🤖");
  const [playerHP, setPlayerHP] = useState(100);
  const [opponentHP, setOpponentHP] = useState(100);
  const [playerEnergy, setPlayerEnergy] = useState(10);
  const [opponentEnergy, setOpponentEnergy] = useState(10);
  const [currentTurn, setCurrentTurn] = useState("player");
  const [round, setRound] = useState(1);
  const [message, setMessage] = useState("🎮 Game Started! Play your first card!");
  const [connected, setConnected] = useState(false);
  const [gameState, setGameState] = useState("playing"); // connecting, waiting, playing, gameOver
  const [winner, setWinner] = useState(null);
  const [playerCards, setPlayerCards] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);
  const [gameLog, setGameLog] = useState([]);

  // Initialize cards randomly from pool
  useEffect(() => {
    const randomCards = CARD_POOL.sort(() => 0.5 - Math.random()).slice(0, 6);
    setPlayerCards(randomCards);
  }, []);

  // WebSocket connection (optional, game works without it)
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8000/ws");
    socketRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
      setConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log("Message received:", data);

      if (data.type === "attack") {
        const damage = data.damage;
        const card = data.card;
        
        setCurrentTurn("player");
        setOpponentHP((currentHP) =>
          Math.max(0, currentHP - damage)
        );

        addLog(`🎯 Opponent played ${card.name}! You took ${damage} damage!`);
        setMessage(`⚔️ Opponent attacked with ${card.name}! (-${damage} HP)`);

        setPlayerHP((prevHP) => {
          const newHP = Math.max(0, prevHP - damage);
          if (newHP <= 0) {
            setGameState("gameOver");
            setWinner("opponent");
            addLog("💀 You were defeated!");
          }
          return newHP;
        });
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setConnected(false);
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
      setConnected(false);
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  const addLog = (text) => {
    setGameLog((prev) => [text, ...prev].slice(0, 5));
  };

  const playCard = (card) => {
    if (gameState !== "playing") {
      setMessage("⏸️ Game is not active!");
      return;
    }

    if (currentTurn !== "player") {
      setMessage("❌ Wait for your turn!");
      return;
    }

    if (playerEnergy < card.energy) {
      setMessage(`⚡ Not enough energy! Need ${card.energy}, have ${playerEnergy}`);
      return;
    }

    // Calculate damage (attack - opponent defense/2 + randomness)
    const damage = Math.max(
      5,
      card.attack - Math.floor(opponentEnergy / 2) + Math.floor(Math.random() * 5)
    );

    setSelectedCard(card);
    setPlayerEnergy((prev) => Math.max(0, prev - card.energy));
    setOpponentHP((currentHP) => Math.max(0, currentHP - damage));
    setCurrentTurn("opponent");
    
    addLog(`🎮 You played ${card.name}! Dealt ${damage} damage!`);
    setMessage(`⚔️ You played ${card.name}! Dealt ${damage} damage!`);

    // Send attack to opponent via WebSocket if connected
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "attack",
          damage,
          card: { name: card.name, emoji: card.emoji },
          timestamp: new Date().toISOString(),
        })
      );
    }

    // Check for winner
    if (opponentHP - damage <= 0) {
      setGameState("gameOver");
      setWinner("player");
      addLog("🏆 You won!");
    } else {
      // Opponent's turn after 2 seconds
      setTimeout(() => {
        opponentTurn();
      }, 2000);
    }
  };

  const opponentTurn = () => {
    if (gameState !== "playing" || currentTurn !== "opponent") return;

    const randomCard = playerCards[Math.floor(Math.random() * playerCards.length)];
    const damage = Math.max(
      5,
      randomCard.attack - Math.floor(playerEnergy / 2) + Math.floor(Math.random() * 5)
    );

    setPlayerHP((currentHP) => Math.max(0, currentHP - damage));
    setOpponentEnergy((prev) => Math.max(0, prev - randomCard.energy));
    
    addLog(`🤖 Opponent played ${randomCard.name}! Dealt ${damage} damage!`);
    setMessage(`🤖 Opponent played ${randomCard.name}! (-${damage} HP)`);

    if (playerHP - damage <= 0) {
      setGameState("gameOver");
      setWinner("opponent");
      addLog("💀 You were defeated!");
    } else {
      setCurrentTurn("player");
      setPlayerEnergy((prev) => Math.min(prev + 3, 10));
    }
  };

  const resetGame = () => {
    setPlayerHP(100);
    setOpponentHP(100);
    setPlayerEnergy(10);
    setOpponentEnergy(10);
    setCurrentTurn("player");
    setRound(1);
    setGameState("playing");
    setWinner(null);
    setMessage("🟢 Game reset! New round starting!");
    setGameLog([]);
    
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "game_reset",
          timestamp: new Date().toISOString(),
        })
      );
    }
  };

  return (
    <div className="game">
      <header className="header">
        <h1>⚔️ Card Battle Arena</h1>
        <p>Real-Time Card Combat</p>
        <div className="connection">
          Connection: {connected ? "🟢 Online" : "🔴 Offline"}
        </div>
      </header>

      <main className="arena">
        {/* Game Over Screen */}
        {gameState === "gameOver" && (
          <div className="modal">
            <div className="modal-content">
              <h2>{winner === "player" ? "🏆 YOU WON!" : "💀 GAME OVER"}</h2>
              <p>
                {winner === "player"
                  ? "Congratulations! You defeated your opponent!"
                  : "Better luck next time!"}
              </p>
              <button className="btn-reset" onClick={resetGame}>
                Play Again
              </button>
            </div>
          </div>
        )}

        {/* Round and Turn Info */}
        <div className="game-info">
          <div className="round-badge">ROUND {round}</div>
          <div className="turn-badge">
            {currentTurn === "player" ? "Your Turn 🎮" : "Opponent's Turn 🤖"}
          </div>
        </div>

        {/* Opponent */}
        <section className="player opponent-section">
          <h2>👤 {opponentName}</h2>
          <div className="hp-container">
            <div className="hp-background">
              <div
                className="hp-bar"
                style={{
                  width: `${Math.max(0, opponentHP)}%`,
                }}
              />
            </div>
            <p className="hp-text">❤️ {Math.max(0, opponentHP)}/100 HP</p>
          </div>
          <p className="energy-text">⚡ Energy: {opponentEnergy}/10</p>
        </section>

        {/* Battle Area */}
        <section className="battle">
          <div className="versus">
            <div className="avatar">👤</div>
            <strong>VS</strong>
            <div className="avatar">🤖</div>
          </div>

          <p className="message">{message}</p>

          {selectedCard && (
            <div className="card-played">
              <span>{selectedCard.emoji}</span>
              <span>{selectedCard.name}</span>
            </div>
          )}

          <div className="game-log">
            {gameLog.map((log, idx) => (
              <p key={idx} className="log-entry">
                {log}
              </p>
            ))}
          </div>
        </section>

        {/* Cards */}
        <section className="cards">
          <h3>Your Deck:</h3>
          <div className="cards-grid">
            {playerCards.map((card) => (
              <button
                className={`card ${
                  playerEnergy >= card.energy ? "" : "disabled"
                } ${selectedCard?.id === card.id ? "selected" : ""}`}
                key={card.id}
                onClick={() => playCard(card)}
                disabled={
                  !connected ||
                  gameState !== "playing" ||
                  currentTurn !== "player" ||
                  playerEnergy < card.energy
                }
              >
                <div className="card-icon">{card.emoji}</div>
                <h4>{card.name}</h4>
                <div className="card-stats">
                  <span>⚔️ {card.attack}</span>
                  <span>🛡️ {card.defense}</span>
                </div>
                <p className="card-energy">⚡ {card.energy}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Player */}
        <section className="player player-section">
          <h2>🧑 You</h2>
          <div className="hp-container">
            <div className="hp-background">
              <div
                className="hp-bar"
                style={{
                  width: `${Math.max(0, playerHP)}%`,
                }}
              />
            </div>
            <p className="hp-text">❤️ {Math.max(0, playerHP)}/100 HP</p>
          </div>
          <p className="energy-text">⚡ Energy: {playerEnergy}/10</p>
        </section>

        {/* Reset Button */}
        {gameState === "playing" && (
          <button className="reset" onClick={resetGame}>
            🔄 New Game
          </button>
        )}
      </main>
    </div>
  );
}

export default App;