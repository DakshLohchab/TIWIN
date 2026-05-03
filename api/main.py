from fastapi import FastAPI, WebSocket, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import keyring
import uvicorn

from core.config import Settings
from main import build_agent_from_settings, build_settings

app = FastAPI(title="Gemini CLI Backend")

# Enable CORS for Tauri frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AuthRequest(BaseModel):
    username: str
    password: str

class ConfigUpdate(BaseModel):
    provider: str
    api_key: str
    model: str

@app.post("/auth/login")
async def login(req: AuthRequest):
    # Local-only mock auth as per plan
    if req.username == "admin" and req.password == "admin":
        return {"status": "success", "user": req.username}
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.get("/config")
async def get_config():
    # Retrieve from secure storage (mocked for now)
    provider = keyring.get_password("gemini_cli", "provider")
    model = keyring.get_password("gemini_cli", "model")
    has_key = keyring.get_password("gemini_cli", "api_key") is not None
    return {
        "provider": provider,
        "model": model,
        "has_key": has_key
    }

@app.post("/config")
async def save_config(conf: ConfigUpdate):
    keyring.set_password("gemini_cli", "provider", conf.provider)
    keyring.set_password("gemini_cli", "api_key", conf.api_key)
    keyring.set_password("gemini_cli", "model", conf.model)
    return {"status": "saved"}

@app.post("/validate-key")
async def validate_key(conf: ConfigUpdate):
    # In a real app, we would try a simple list_models or similar call
    if conf.api_key.startswith("sk-") or conf.api_key == "valid":
        return {"valid": True}
    return {"valid": False}

@app.websocket("/chat")
async def chat_endpoint(websocket: WebSocket):
    await websocket.accept()
    
    try:
        settings = build_settings()
        # Load from keyring
        stored_provider = keyring.get_password("gemini_cli", "provider")
        stored_key = keyring.get_password("gemini_cli", "api_key")
        stored_model = keyring.get_password("gemini_cli", "model")
        
        if not stored_key:
            await websocket.send_json({"type": "error", "content": "LLM API Key missing. Please go to Setup."})
            await websocket.close()
            return

        settings.llm_provider = stored_provider or settings.llm_provider
        if settings.llm_provider == "openai":
            settings.openai_api_key = stored_key
            settings.openai_model = stored_model or settings.openai_model
        elif settings.llm_provider == "openrouter":
            settings.openrouter_api_key = stored_key
            settings.openrouter_model = stored_model or settings.openrouter_model
        elif settings.llm_provider == "anthropic":
            settings.anthropic_api_key = stored_key
            settings.anthropic_model = stored_model or settings.anthropic_model
        
        agent = build_agent_from_settings(settings)
        
        while True:
            data = await websocket.receive_text()
            # Placeholder for agent.run()
            # In a real implementation, we would iterate over agent steps
            await websocket.send_json({"type": "text", "content": f"Agent (using {settings.llm_provider}) says: I received '{data}'"})
            await websocket.send_json({"type": "done"})
    except Exception as e:
        print(f"WS Error: {e}")
        try:
            await websocket.send_json({"type": "error", "content": str(e)})
        except:
            pass
    finally:
        try:
            await websocket.close()
        except:
            pass

def run_server():
    uvicorn.run(app, host="127.0.0.1", port=8000)

if __name__ == "__main__":
    run_server()
