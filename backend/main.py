"""
Main entry point for ASGI servers (Render, Uvicorn, Gunicorn).
Re-exports the existing FastAPI application instance from app.main.
"""
from app.main import app

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)
