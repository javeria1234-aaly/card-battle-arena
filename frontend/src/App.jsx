import { useEffect, useRef, useState } from "react";
import "./App.css";

const CARD_POOL = [
  { id: 1, name: "Fire Dragon", emoji: "🐉", attack: 25, defense: 10, energy: 4 },
  { id: 2, name: "Ice Wizard", emoji: "🧙", attack: 18, defense: 15, energy: 3 },
  { id: 3, name: "Thunder Beast", emoji: "⚡", attack: 30, defense: 8, energy: 5 },
  { id: 4, name: "Stone Golem", emoji: "🗿", attack: 15, defense: 25, energy: 4 },
  { id: 5, name: "Forest Elf", emoji: "🧝", attack: 12, defense: 12, energy: 2 },
  { id: 6, name: "Dark Knight", emoji: "🛡️", attack: 22, defense: 18, energy: 4 },
  { id: 7, name: "Phoenix", emoji: "🔥", attack: 28, defense: 12, energy: 5 },
  { id: 8, name: "Frost Mage", emoji: "❄️", attack: 20, defense: 10, energy: 3 },
  { id: 9, name: "Shadow Assassin", emoji: "👤", attack: 32, defense: 5, energy: 4 },
  { id: 10, name: "Holy Priest", emoji: "🙏", attack: 10, defense: 20, energy: 3 },
  { id: 11, name: "Sea Dragon", emoji: "🐲", attack: 24, defense: 14, energy: 4 },
  { id: 12, name: "Storm Mage", emoji: "⛈️", attack: 26, defense: 11, energy: 4 },
  { id: 13, name: "Nature Spirit", emoji: "🌿", attack: 16, defense: 19, energy: 3 },
  { id: 14, name: "Demon Lord", emoji: "😈", attack: 35, defense: 10, energy: 6 },
  { id: 15, name: "Angel Guardian", emoji: "👼", attack: 18, defense: 22, energy: 4 },
];

function App() {
  const socketRef = useRef(null);

  const [playerName] = useState(
    () => `Player-${Math.floor(Math.random() * 9000) + 1000}`
  );

  const [playerId, setPlayerId] = useState(null);
  const [gameId, setGameId] = useState(null);

  const [connected, setConnected] = useState(false);
  const [gameState, setGameState] = useState("connecting");

  const [playerHP, setPlayerHP] = useState(100);
  const [opponentHP, setOpponentHP] = useState(100);

  const [playerEnergy, setPlayerEnergy] = useState(10);
  const [opponentEnergy, setOpponentEnergy] = useState(10);

  const [playerDefense, setPlayerDefense] = useState(0);
  const [opponentDefense, setOpponentDefense] = useState(0);

  const [currentTurn, setCurrentTurn] = useState(null);

  const [round, setRound] = useState(1);

  const [message, setMessage] = useState(
    "Connecting to game server..."
  );

  const [winner, setWinner] = useState(null);

  const [playerCards, setPlayerCards] = useState([]);

  const [selectedCard, setSelectedCard] = useState(null);

  const [gameLog, setGameLog] = useState([]);

  const [opponentName, setOpponentName] = useState(
    "Waiting for opponent..."
  );

  // -------------------------
  // CREATE PLAYER DECK
  // -------------------------

  useEffect(() => {
    const cards = [...CARD_POOL]
      .sort(() => Math.random() - 0.5)
      .slice(0, 6);

    setPlayerCards(cards);
  }, []);

  // -------------------------
  // WEBSOCKET CONNECTION
  // -------------------------

  useEffect(() => {
    const configuredWebSocketUrl = import.meta.env.VITE_WS_URL;
    const defaultProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    const defaultHost = isLocalHost
      ? `${window.location.hostname}:8000`
      : window.location.host;
    const ws = new WebSocket(
      configuredWebSocketUrl || `${defaultProtocol}//${defaultHost}/ws`
    );

    socketRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");

      setConnected(true);
      setGameState("lobby");
      setMessage("🟢 Connected! Find an opponent.");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        console.log("SERVER:", data);

        // Connection
        if (data.type === "connection") {
          if (data.player_id) {
            setPlayerId(data.player_id);
          }

          return;
        }

        // Waiting
        if (data.type === "waiting") {
          setGameState("waiting");
          setMessage("⏳ Waiting for another player...");

          addLog("🔎 Searching for opponent...");

          return;
        }

        // Match found
        if (data.type === "match_found") {
          setGameId(data.game_id || null);

          setOpponentName(
            data.opponent_name || "Opponent 👤"
          );

          setGameState("playing");

          setPlayerHP(100);
          setOpponentHP(100);

          setPlayerEnergy(10);
          setOpponentEnergy(10);

          setPlayerDefense(0);
          setOpponentDefense(0);

          setRound(1);
          setWinner(null);
          setSelectedCard(null);

          if (data.turn) {
            setCurrentTurn(data.turn);
          }

          setMessage("🎉 Match found! Battle begins!");

          addLog("🎮 Match found!");

          return;
        }

        // Game state
        if (data.type === "game_state") {
          console.log("GAME STATE:", data);

          if (typeof data.player1_hp === "number") {
            setPlayerHP(data.player1_hp);
          }

          if (typeof data.player2_hp === "number") {
            setOpponentHP(data.player2_hp);
          }

          if (typeof data.player1_energy === "number") {
            setPlayerEnergy(data.player1_energy);
          }

          if (typeof data.player2_energy === "number") {
            setOpponentEnergy(data.player2_energy);
          }

          if (typeof data.player1_defense === "number") {
            setPlayerDefense(data.player1_defense);
          }

          if (typeof data.player2_defense === "number") {
            setOpponentDefense(data.player2_defense);
          }

          if (data.turn) {
            setCurrentTurn(data.turn);
          }

          if (data.round) {
            setRound(data.round);
          }

          if (data.card) {
            setSelectedCard(data.card);
          }

          if (data.damage !== undefined) {
            const blockedText =
              data.defense_reduction > 0
                ? ` (🛡️ blocked ${data.defense_reduction})`
                : "";

            addLog(
              `⚔️ ${data.card?.name || "Card"} dealt ${data.damage} damage.${blockedText}`
            );
          }

          setMessage(
            data.message || "⚔️ Game state updated."
          );

          return;
        }

        // Game over
        if (data.type === "game_over") {
          setGameState("gameOver");

          if (
            data.winner === playerId ||
            data.winner === "player"
          ) {
            setWinner("player");
            setMessage("🏆 YOU WON!");
            addLog("🏆 Victory!");
          } else {
            setWinner("opponent");
            setMessage("💀 YOU LOST!");
            addLog("💀 Defeat.");
          }

          return;
        }

        // Opponent disconnected
        if (data.type === "opponent_disconnected") {
          setGameState("lobby");

          setGameId(null);

          setOpponentName("Waiting for opponent...");

          setMessage("⚠️ Opponent disconnected.");

          addLog("⚠️ Opponent left the game.");

          return;
        }

        // Error
        if (data.type === "error") {
          setMessage(
            `❌ ${data.message || "Server error"}`
          );

          addLog(
            `❌ ${data.message || "Server error"}`
          );
        }
      } catch (error) {
        console.error(
          "Invalid server message:",
          error
        );
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);

      setConnected(false);
      setGameState("connecting");
      setMessage("🔴 WebSocket connection error.");
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");

      setConnected(false);
    };

    return () => {
      ws.close();
    };
  }, []);

  // -------------------------
  // GAME LOG
  // -------------------------

  const addLog = (text) => {
    setGameLog((previous) => [
      text,
      ...previous,
    ].slice(0, 6));
  };

  // -------------------------
  // FIND MATCH
  // -------------------------

  const findMatch = () => {
    if (
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      setMessage("❌ Server is not connected.");
      return;
    }

    setGameState("waiting");

    setMessage(
      "⏳ Searching for opponent..."
    );

    addLog(
      "🔎 Searching for opponent..."
    );

    socketRef.current.send(
      JSON.stringify({
        type: "find_match",
        player_name: playerName,
      })
    );
  };

  // -------------------------
  // CANCEL MATCH
  // -------------------------

  const cancelMatch = () => {
    if (
      socketRef.current &&
      socketRef.current.readyState === WebSocket.OPEN
    ) {
      socketRef.current.send(
        JSON.stringify({
          type: "cancel_match",
        })
      );
    }

    setGameState("lobby");

    setMessage(
      "Matchmaking cancelled."
    );

    addLog(
      "❌ Matchmaking cancelled."
    );
  };

  // -------------------------
  // PLAY CARD
  // -------------------------

  const playCard = (card) => {
    console.log("CARD CLICKED:", card);

    if (gameState !== "playing") {
      setMessage(
        "⏸️ Game is not active."
      );
      return;
    }

    if (!gameId) {
      setMessage(
        "❌ Game room not found."
      );
      return;
    }

    if (playerEnergy < card.energy) {
      setMessage(
        `⚡ Not enough energy! Need ${card.energy}.`
      );
      return;
    }

    if (
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      setMessage(
        "❌ Server connection lost."
      );
      return;
    }

    // Show selected card immediately
    setSelectedCard(card);

    setMessage(
      `⚔️ You played ${card.name}!`
    );

    addLog(
      `🎮 You played ${card.name}.`
    );

    // Send card to server
    socketRef.current.send(
      JSON.stringify({
        type: "attack",
        game_id: gameId,
        card: {
          id: card.id,
          name: card.name,
          emoji: card.emoji,
          attack: card.attack,
          defense: card.defense,
          energy: card.energy,
        },
      })
    );
  };

  // -------------------------
  // RESET
  // -------------------------

  const resetGame = () => {
    setGameState("lobby");

    setGameId(null);

    setPlayerHP(100);
    setOpponentHP(100);

    setPlayerEnergy(10);
    setOpponentEnergy(10);

    setPlayerDefense(0);
    setOpponentDefense(0);

    setCurrentTurn(null);

    setRound(1);

    setWinner(null);

    setSelectedCard(null);

    setOpponentName(
      "Waiting for opponent..."
    );

    setMessage(
      "🎮 Ready for a new match!"
    );

    setGameLog([]);
  };

  // -------------------------
  // CONNECTING
  // -------------------------

  if (gameState === "connecting") {
    return (
      <div className="game">
        <div className="modal">
          <div className="modal-content">
            <h2>
              ⚔️ Card Battle Arena
            </h2>

            <p>
              Connecting to game server...
            </p>

            <p>
              🔄 Please wait
            </p>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------
  // LOBBY
  // -------------------------

  if (
    gameState === "lobby" ||
    gameState === "waiting"
  ) {
    return (
      <div className="game">

        <header className="header">

          <h1>
            ⚔️ Card Battle Arena
          </h1>

          <p>
            Real-Time Multiplayer Card Combat
          </p>

          <div className="connection">
            Connection:{" "}
            {connected
              ? "🟢 Online"
              : "🔴 Offline"}
          </div>

        </header>

        <main className="arena">

          <section className="battle">

            <div className="avatar">
              👤
            </div>

            <h2>
              Welcome, {playerName}!
            </h2>

            <p className="message">
              {message}
            </p>

            {gameState === "lobby" && (
              <button
                className="reset"
                onClick={findMatch}
              >
                🔎 Find Match
              </button>
            )}

            {gameState === "waiting" && (
              <>
                <div className="round-badge">
                  ⏳ WAITING FOR OPPONENT
                </div>

                <button
                  className="reset"
                  onClick={cancelMatch}
                >
                  ❌ Cancel
                </button>
              </>
            )}

          </section>

          <section className="cards">

            <h3>
              🎴 Your Cards
            </h3>

            <div className="cards-grid">

              {playerCards.map((card) => (

                <div
                  className="card"
                  key={card.id}
                >

                  <div className="card-icon">
                    {card.emoji}
                  </div>

                  <h4>
                    {card.name}
                  </h4>

                  <div className="card-stats">

                    <span>
                      ⚔️ {card.attack}
                    </span>

                    <span>
                      🛡️ {card.defense}
                    </span>

                  </div>

                  <p className="card-energy">
                    ⚡ {card.energy}
                  </p>

                </div>

              ))}

            </div>

          </section>

        </main>

      </div>
    );
  }

  // -------------------------
  // GAME OVER
  // -------------------------

  if (gameState === "gameOver") {
    return (
      <div className="game">

        <header className="header">

          <h1>
            ⚔️ Card Battle Arena
          </h1>

          <p>
            Real-Time Multiplayer Card Combat
          </p>

          <div className="connection">
            Connection:{" "}
            {connected
              ? "🟢 Online"
              : "🔴 Offline"}
          </div>

        </header>

        <main className="arena">

          <div className="modal">

            <div className="modal-content">

              <h2>
                {winner === "player"
                  ? "🏆 YOU WON!"
                  : "💀 GAME OVER"}
              </h2>

              <p>
                {message}
              </p>

              <button
                className="btn-reset"
                onClick={resetGame}
              >
                Play Again
              </button>

            </div>

          </div>

        </main>

      </div>
    );
  }

  // -------------------------
  // BATTLE SCREEN
  // -------------------------

  return (
    <div className="game">

      <header className="header">

        <h1>
          ⚔️ Card Battle Arena
        </h1>

        <p>
          Real-Time Multiplayer Card Combat
        </p>

        <div className="connection">
          Connection:{" "}
          {connected
            ? "🟢 Online"
            : "🔴 Offline"}
        </div>

      </header>

      <main className="arena">

        <div className="game-info">

          <div className="round-badge">
            ROUND {round}
          </div>

          <div
            className={`turn-badge ${
              currentTurn === playerId
                ? "your-turn"
                : "opponent-turn"
            }`}
            aria-live="polite"
          >
            <span className="turn-label">
              {currentTurn === playerId
                ? "YOUR TURN"
                : "OPPONENT'S TURN"}
            </span>
            <span className="turn-hint">
              {currentTurn === playerId
                ? "Choose a card to attack"
                : "Wait for your opponent"}
            </span>
          </div>

        </div>

        {/* OPPONENT */}

        <section className="player opponent-section">

          <h2>
            👤 {opponentName}
          </h2>

          <div className="hp-container">

            <div className="hp-background">

              <div
                className="hp-bar"
                style={{
                  width: `${Math.max(
                    0,
                    opponentHP
                  )}%`,
                }}
              />

            </div>

            <p className="hp-text">
              ❤️ {Math.max(
                0,
                opponentHP
              )}/100 HP
            </p>

          </div>

          <p className="energy-text">
            ⚡ Energy:{" "}
            {opponentEnergy}/10
          </p>

          <p className="defense-text">
            🛡️ Defense: {opponentDefense}
          </p>

        </section>

        {/* BATTLE AREA */}

        <section className="battle">

          <div className="versus">

            <div className="avatar">
              👤
            </div>

            <strong>
              VS
            </strong>

            <div className="avatar">
              👤
            </div>

          </div>

          <p className="message">
            {message}
          </p>

          {selectedCard && (
            <div className="card-played">

              <span>
                {selectedCard.emoji}
              </span>

              <span>
                {selectedCard.name}
              </span>

            </div>
          )}

          <div className="game-log">

            {gameLog.map(
              (log, index) => (

                <p
                  key={index}
                  className="log-entry"
                >
                  {log}
                </p>

              )
            )}

          </div>

        </section>

        {/* PLAYER CARDS */}

        <section className="cards">

          <h3>
            🎴 Your Deck:
          </h3>

          <div className="cards-grid">

            {playerCards.map((card) => (

              <button
                key={card.id}
                className={`card ${
                  playerEnergy >= card.energy
                    ? ""
                    : "disabled"
                } ${
                  selectedCard?.id === card.id
                    ? "selected"
                    : ""
                }`}
                onClick={() =>
                  playCard(card)
                }
                disabled={
                  !connected ||
                  currentTurn !== playerId ||
                  playerEnergy <
                    card.energy
                }
              >

                <div className="card-icon">
                  {card.emoji}
                </div>

                <h4>
                  {card.name}
                </h4>

                <div className="card-stats">

                  <span>
                    ⚔️ {card.attack}
                  </span>

                  <span>
                    🛡️ {card.defense}
                  </span>

                </div>

                <p className="card-energy">
                  ⚡ {card.energy}
                </p>

              </button>

            ))}

          </div>

        </section>

        {/* PLAYER */}

        <section className="player player-section">

          <h2>
            🧑 You
          </h2>

          <div className="hp-container">

            <div className="hp-background">

              <div
                className="hp-bar"
                style={{
                  width: `${Math.max(
                    0,
                    playerHP
                  )}%`,
                }}
              />

            </div>

            <p className="hp-text">
              ❤️ {Math.max(
                0,
                playerHP
              )}/100 HP
            </p>

          </div>

          <p className="energy-text">
            ⚡ Energy:{" "}
            {playerEnergy}/10
          </p>

          <p className="defense-text">
            🛡️ Defense: {playerDefense}
          </p>

        </section>

        <button
          className="reset"
          onClick={resetGame}
        >
          🔄 Leave Match
        </button>

      </main>

    </div>
  );
}

export default App;