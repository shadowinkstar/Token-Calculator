import sys
import os
from pathlib import Path

# Set HF_ENDPOINT env var to use a mirror (e.g. https://hf-mirror.com)
# If unset, uses direct HuggingFace connection (more reliable for downloads)

sys.path.insert(0, str(Path(__file__).parent))

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import models, tokenize, chat_template


@asynccontextmanager
async def lifespan(app: FastAPI):
    cache_dir = Path(__file__).parent / "cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="Token Calculator API",
    description="Download tokenizers from HuggingFace/ModelScope and compute token counts",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(models.router)
app.include_router(tokenize.router)
app.include_router(chat_template.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0"}
