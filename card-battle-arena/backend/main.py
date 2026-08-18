from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json
from datetime import datetime
from typing import List, Dict
import uuid

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Game management
connected_players: List[WebSocket] = []
games: Dict[str, Dict] = {}

@app.get("/")
async def home():
    return {
        "message": "Card Battle Arena Backend is Running!",
        "status": "online",
        "players": len(connected_players),
        "active_games": len(games)
    }

@app.get("/stats")
async def stats():
    return {
        "connected_players": len(connected_players),
        "active_games": len(games),
        "timestamp": datetime.now().isoformat()
    }

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    print(f"[{datetime.now()}] WebSocket connection attempt...")
    
    await websocket.accept()
    print(f"[{datetime.now()}] WebSocket connected!")
    
    player_id = str(uuid.uuid4())[:8]
    connected_players.append(websocket)
    
    # Notify player of connection
    await websocket.send_json({
        "type": "connection",
        "message": "Connected to Card Battle Arena!",
        "player_id": player_id,
        "online_players": len(connected_players)
    })
    
    # Broadcast new player joined
    for player in connected_players:
        if player != websocket:
            await player.send_json({
                "type": "player_joined",
                "message": f"Player {player_id} joined!",
                "online_players": len(connected_players)
            })
    
    try:
        while True:
            data = await websocket.receive_json()
            print(f"[{datetime.now()}] Received from {player_id}: {data['type']}")
            
            # Broadcast to all other players
            for player in connected_players:
                if player != websocket:
                    await player.send_json(data)
    
    except WebSocketDisconnect:
        print(f"[{datetime.now()}] WebSocket disconnected: {player_id}")
        
        if websocket in connected_players:
            connected_players.remove(websocket)
        
        # Notify others of disconnection
        for player in connected_players:
            await player.send_json({
                "type": "player_disconnected",
                "player_id": player_id,
                "online_players": len(connected_players)
            })
    
    except Exception as e:
        print(f"[{datetime.now()}] Error: {str(e)}")
        if websocket in connected_players:
            connected_players.remove(websocket)