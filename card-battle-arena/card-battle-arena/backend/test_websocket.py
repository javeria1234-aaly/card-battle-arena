import asyncio
import websockets


async def test():
    uri = "ws://127.0.0.1:8000/ws"

    async with websockets.connect(uri) as websocket:
        print("Connected to server!")

        message = await websocket.recv()
        print("Server response:", message)


asyncio.run(test())