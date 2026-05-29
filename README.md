# Token Calculator

A web-based token calculator that downloads tokenizers from HuggingFace and ModelScope to compute token counts and visualize chat templates.

## Features

- **Token Counting** — Input text and see exact token breakdown with per-token highlighting
- **Multi-Source** — Download tokenizers from HuggingFace or ModelScope
- **Chat Template Viewer** — Render and analyze Jinja2 chat templates for any model
- **Special Tokens Panel** — Inspect BOS, EOS, PAD, and other special tokens
- **Timing Stats** — Tokenization latency and download timing per model

## Tech Stack

- **Backend**: FastAPI + HuggingFace Hub + ModelScope + tokenizers
- **Frontend**: React 18 + TypeScript + Vite

## Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## API

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health check |
| `POST /api/models/download` | Download tokenizer from HuggingFace/ModelScope |
| `GET /api/models/cached` | List locally cached models |
| `GET /api/models/trending` | Trending models from HuggingFace |
| `POST /api/tokenize` | Tokenize text with a loaded model |
| `GET /api/chat-template` | Fetch and parse a model's chat template |

## License

MIT
