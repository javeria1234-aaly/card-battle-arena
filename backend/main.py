from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from typing import Dict
import uuid
import random

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

players: Dict[str, WebSocket] = {}
matchmaking_queue: list[str] = []
games: Dict[str, dict] = {}


@app.get("/")
async def home():
    return {
        "message": "Card Battle Arena Backend is Running!",
        "status": "online",
        "connected_players": len(players),
        "waiting_players": len(matchmaking_queue),
        "active_games": len(games),
    }


@app.get("/stats")
async def stats():
    return {
        "connected_players": len(players),
        "waiting_players": len(matchmaking_queue),
        "active_games": len(games),
        "timestamp": datetime.now().isoformat(),
    }


async def send_to_player(player_id: str, message: dict):
    websocket = players.get(player_id)

    if websocket:
        try:
            await websocket.send_json(message)
        except Exception:
            pass


async def send_game_state(
    game_id: str,
    attacker: str,
    damage: int,
    card: dict,
    defense_reduction: int = 0,
):
    game = games.get(game_id)

    if not game:
        return

    log_message = f"⚔️ {card.get('name', 'Card')} dealt {damage} damage!"

    if defense_reduction > 0:
        log_message += f" (🛡️ blocked {defense_reduction})"

    message = {
        "type": "game_state",
        "game_id": game_id,
        "player1_hp": game["player1_hp"],
        "player2_hp": game["player2_hp"],
        "player1_energy": game["player1_energy"],
        "player2_energy": game["player2_energy"],
        "player1_defense": game["player1_defense"],
        "player2_defense": game["player2_defense"],
        "turn": game["turn"],
        "attacker": attacker,
        "damage": damage,
        "defense_reduction": defense_reduction,
        "card": card,
        "round": game["round"],
        "message": log_message,
    }

    await send_to_player(game["player1"], message)
    await send_to_player(game["player2"], message)


async def create_match(player1_id: str, player2_id: str):

    game_id = str(uuid.uuid4())[:8]

    games[game_id] = {
        "game_id": game_id,

        "player1": player1_id,
        "player2": player2_id,

        "player1_hp": 100,
        "player2_hp": 100,

        "player1_energy": 10,
        "player2_energy": 10,

        "player1_defense": 0,
        "player2_defense": 0,

        "turn": player1_id,

        "round": 1,
    }

    print(
        f"Match created: {game_id} "
        f"({player1_id} vs {player2_id})"
    )

    await send_to_player(
        player1_id,
        {
            "type": "match_found",
            "game_id": game_id,
            "opponent_id": player2_id,
            "role": "player1",
            "turn": player1_id,
            "message": "🎮 Match found! You are Player 1.",
        },
    )

    await send_to_player(
        player2_id,
        {
            "type": "match_found",
            "game_id": game_id,
            "opponent_id": player1_id,
            "role": "player2",
            "turn": player1_id,
            "message": "🎮 Match found! You are Player 2.",
        },
    )


async def try_matchmake():

    while len(matchmaking_queue) >= 2:

        player1_id = matchmaking_queue.pop(0)
        player2_id = matchmaking_queue.pop(0)

        if player1_id not in players:
            continue

        if player2_id not in players:
            continue

        await create_match(
            player1_id,
            player2_id,
        )


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):

    await websocket.accept()

    player_id = str(uuid.uuid4())[:8]

    players[player_id] = websocket

    print(
        f"[{datetime.now()}] "
        f"Player connected: {player_id}"
    )

    await send_to_player(
        player_id,
        {
            "type": "connection",
            "player_id": player_id,
            "message": "🟢 Connected to Card Battle Arena!",
        },
    )

    try:

        while True:

            data = await websocket.receive_json()

            message_type = data.get("type")

            print(
                f"[{datetime.now()}] "
                f"{player_id}: {data}"
            )

            # -------------------------
            # FIND MATCH
            # -------------------------

            if message_type == "find_match":

                if player_id not in matchmaking_queue:

                    matchmaking_queue.append(player_id)

                    await send_to_player(
                        player_id,
                        {
                            "type": "waiting",
                            "message": "⏳ Waiting for another player...",
                            "queue_position":
                                matchmaking_queue.index(player_id) + 1,
                        },
                    )

                    await try_matchmake()

            # -------------------------
            # CANCEL MATCH
            # -------------------------

            elif message_type == "cancel_match":

                if player_id in matchmaking_queue:

                    matchmaking_queue.remove(player_id)

                    await send_to_player(
                        player_id,
                        {
                            "type": "cancelled",
                            "message": "❌ Matchmaking cancelled.",
                        },
                    )

            # -------------------------
            # ATTACK
            # -------------------------

            elif message_type == "attack":

                game_id = data.get("game_id")

                game = games.get(game_id)

                if not game:

                    await send_to_player(
                        player_id,
                        {
                            "type": "error",
                            "message": "Game room not found.",
                        },
                    )

                    continue

                # Check player belongs to game

                if player_id not in (
                    game["player1"],
                    game["player2"],
                ):

                    await send_to_player(
                        player_id,
                        {
                            "type": "error",
                            "message": "You are not part of this game.",
                        },
                    )

                    continue

                # -------------------------
                # TURN VALIDATION
                # -------------------------

                if game["turn"] != player_id:

                    await send_to_player(
                        player_id,
                        {
                            "type": "error",
                            "message": "❌ It is not your turn.",
                        },
                    )

                    continue

                # -------------------------
                # CARD DATA
                # -------------------------

                card = data.get("card") or {}

                card_name = card.get(
                    "name",
                    "Unknown Card"
                )

                card_attack = int(
                    card.get("attack", 10)
                )

                card_defense = int(
                    card.get("defense", 0)
                )

                card_energy = int(
                    card.get("energy", 1)
                )

                # -------------------------
                # ENERGY CHECK
                # -------------------------

                if player_id == game["player1"]:

                    current_energy = game[
                        "player1_energy"
                    ]

                else:

                    current_energy = game[
                        "player2_energy"
                    ]

                if current_energy < card_energy:

                    await send_to_player(
                        player_id,
                        {
                            "type": "error",
                            "message": (
                                f"⚡ Not enough energy "
                                f"for {card_name}!"
                            ),
                        },
                    )

                    continue

                # -------------------------
                # DEFENDER'S ACTIVE DEFENSE
                # -------------------------
                # Each player's "active defense" is the defense
                # stat of the last card they played. It reduces
                # 30% of incoming damage, representing their
                # current defensive stance.

                if player_id == game["player1"]:

                    defender_defense = game["player2_defense"]

                else:

                    defender_defense = game["player1_defense"]

                defense_reduction = int(
                    defender_defense * 0.3
                )

                # -------------------------
                # CALCULATE DAMAGE
                # -------------------------

                raw_damage = (
                    card_attack +
                    random.randint(0, 4)
                )

                damage = max(
                    5,
                    raw_damage - defense_reduction
                )

                # -------------------------
                # PLAYER 1 ATTACKS
                # -------------------------

                if player_id == game["player1"]:

                    game["player1_energy"] = max(
                        0,
                        game["player1_energy"]
                        - card_energy
                    )

                    game["player1_defense"] = card_defense

                    game["player2_hp"] = max(
                        0,
                        game["player2_hp"]
                        - damage
                    )

                    target_hp = game["player2_hp"]

                    next_turn = game["player2"]

                # -------------------------
                # PLAYER 2 ATTACKS
                # -------------------------

                else:

                    game["player2_energy"] = max(
                        0,
                        game["player2_energy"]
                        - card_energy
                    )

                    game["player2_defense"] = card_defense

                    game["player1_hp"] = max(
                        0,
                        game["player1_hp"]
                        - damage
                    )

                    target_hp = game["player1_hp"]

                    next_turn = game["player1"]

                # -------------------------
                # GAME OVER
                # -------------------------

                if target_hp <= 0:

                    winner = player_id

                    await send_game_state(
                        game_id,
                        player_id,
                        damage,
                        card,
                        defense_reduction,
                    )

                    await send_to_player(
                        game["player1"],
                        {
                            "type": "game_over",
                            "winner": winner,
                            "game_id": game_id,
                        },
                    )

                    await send_to_player(
                        game["player2"],
                        {
                            "type": "game_over",
                            "winner": winner,
                            "game_id": game_id,
                        },
                    )

                    continue

                # -------------------------
                # NEXT TURN
                # -------------------------

                game["turn"] = next_turn

                game["round"] += 1

                # Give some energy back

                if next_turn == game["player1"]:

                    game["player1_energy"] = min(
                        10,
                        game["player1_energy"] + 3
                    )

                else:

                    game["player2_energy"] = min(
                        10,
                        game["player2_energy"] + 3
                    )

                # -------------------------
                # SEND UPDATED STATE
                # -------------------------

                await send_game_state(
                    game_id,
                    player_id,
                    damage,
                    card,
                    defense_reduction,
                )

            # -------------------------
            # UNKNOWN MESSAGE
            # -------------------------

            else:

                await send_to_player(
                    player_id,
                    {
                        "type": "error",
                        "message": "Unknown message type.",
                    },
                )

    except WebSocketDisconnect:

        print(
            f"[{datetime.now()}] "
            f"Player disconnected: {player_id}"
        )

    finally:

        players.pop(
            player_id,
            None
        )

        if player_id in matchmaking_queue:

            matchmaking_queue.remove(
                player_id
            )

        # Find active game

        for game_id, game in list(games.items()):

            if player_id in (
                game["player1"],
                game["player2"],
            ):

                opponent_id = (
                    game["player2"]
                    if player_id == game["player1"]
                    else game["player1"]
                )

                await send_to_player(
                    opponent_id,
                    {
                        "type": "opponent_disconnected",
                        "message": "⚠️ Opponent disconnected.",
                    },
                )

                del games[game_id]

                break