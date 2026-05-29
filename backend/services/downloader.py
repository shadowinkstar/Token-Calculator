import json
import os
import re
import time
from pathlib import Path
from huggingface_hub import snapshot_download, HfApi, list_repo_files
from huggingface_hub.utils import RepositoryNotFoundError


TOKENIZER_FILE_PATTERNS = [
    "tokenizer.json", "**/tokenizer.json",
    "tokenizer_config.json", "**/tokenizer_config.json",
    "vocab.json", "**/vocab.json",
    "merges.txt", "**/merges.txt",
    "special_tokens_map.json", "**/special_tokens_map.json",
    "added_tokens.json", "**/added_tokens.json",
    "chat_template.jinja", "**/chat_template.jinja",
    "tokenizer.model", "**/tokenizer.model",
]

IGNORE_PATTERNS = ["*.safetensors", "*.bin", "*.pt", "*.h5", "*.pth", "*.gguf", "*.msgpack", "*.onnx"]


def sanitize_model_id(model_id: str) -> str:
    if not re.match(r'^[a-zA-Z0-9\-_./]+$', model_id):
        raise ValueError(f"Invalid model ID: {model_id}")
    if '..' in model_id or model_id.startswith('/'):
        raise ValueError(f"Invalid model ID: {model_id}")
    return model_id


def resolve_model(model_id: str, source: str) -> dict:
    model_id = sanitize_model_id(model_id)
    if source == "huggingface":
        try:
            files = list(list_repo_files(model_id))
            base_names = {p.split("/")[-1] for p in TOKENIZER_FILE_PATTERNS if not p.startswith("**")}
            tokenizer_files = [
                f for f in files
                if f in base_names or any(f.endswith("/" + bn) for bn in base_names)
            ]
            return {"exists": True, "tokenizer_files": tokenizer_files}
        except RepositoryNotFoundError:
            return {"exists": False, "tokenizer_files": [], "error": f"Model '{model_id}' not found on HuggingFace"}
        except Exception as e:
            return {"exists": False, "tokenizer_files": [], "error": str(e)}
    elif source == "modelscope":
        try:
            from modelscope.hub.api import HubApi
            api = HubApi()
            files = api.get_model_files(model_id)
            if files:
                base_names = {p.split("/")[-1].replace("*", "") for p in TOKENIZER_FILE_PATTERNS if not p.startswith("**")}
                tokenizer_files = [
                    f["Path"] for f in files
                    if f["Path"].split("/")[-1] in base_names
                ]
                return {"exists": True, "tokenizer_files": tokenizer_files}
            return {"exists": False, "tokenizer_files": [], "error": f"Model '{model_id}' not found on ModelScope"}
        except Exception as e:
            return {"exists": False, "tokenizer_files": [], "error": str(e)}
    else:
        return {"exists": False, "tokenizer_files": [], "error": f"Unknown source: {source}"}


def download_tokenizer(model_id: str, source: str, cache_root: Path, force: bool = False) -> dict:
    model_id = sanitize_model_id(model_id)
    dest_dir = cache_root / source / model_id.replace("/", "--")
    start = time.time()

    if dest_dir.exists() and not force:
        files = [str(p.relative_to(dest_dir)) for p in dest_dir.rglob("*") if p.is_file()]
        if any(f == "tokenizer.json" or f.endswith("/tokenizer.json") for f in files):
            elapsed_ms = (time.time() - start) * 1000
            return _build_download_result(model_id, source, dest_dir, files, elapsed_ms)

    dest_dir.mkdir(parents=True, exist_ok=True)

    if source == "huggingface":
        snapshot_download(
            repo_id=model_id,
            allow_patterns=TOKENIZER_FILE_PATTERNS,
            ignore_patterns=IGNORE_PATTERNS,
            local_dir=str(dest_dir),
            local_dir_use_symlinks=False,
        )
        _cleanup_empty_dirs(dest_dir)
    elif source == "modelscope":
        from modelscope.hub.snapshot_download import snapshot_download as ms_snapshot
        ms_snapshot(
            model_id,
            cache_dir=str(dest_dir),
            allow_patterns=TOKENIZER_FILE_PATTERNS,
            ignore_patterns=IGNORE_PATTERNS,
        )

    elapsed_ms = (time.time() - start) * 1000
    files = [str(p.relative_to(dest_dir)) for p in dest_dir.rglob("*") if p.is_file()]
    return _build_download_result(model_id, source, dest_dir, files, elapsed_ms)


def get_cached_models(cache_root: Path) -> list[dict]:
    models = []
    if not cache_root.exists():
        return models
    for source_dir in cache_root.iterdir():
        if not source_dir.is_dir():
            continue
        source = source_dir.name
        for model_dir in source_dir.iterdir():
            if not model_dir.is_dir():
                continue
            model_id = model_dir.name.replace("--", "/")
            config_path = model_dir / "tokenizer_config.json"
            if not config_path.exists():
                alt = list(model_dir.glob("**/tokenizer_config.json"))
                config_path = alt[0] if alt else None
            if config_path and config_path.exists():
                try:
                    config = json.loads(config_path.read_text(encoding="utf-8"))
                    models.append({
                        "model_id": model_id,
                        "source": source,
                        "tokenizer_type": config.get("tokenizer_class", "Unknown"),
                        "vocab_size": config.get("vocab_size"),
                        "has_chat_template": "chat_template" in config and bool(config["chat_template"]),
                    })
                except (json.JSONDecodeError, IOError):
                    models.append({"model_id": model_id, "source": source})
            else:
                models.append({"model_id": model_id, "source": source})
    return models


def get_trending_models(source: str, limit: int = 20) -> list[dict]:
    if source == "huggingface":
        try:
            api = HfApi()
            models = list(api.list_models(sort="trendingScore", limit=limit))
            return [
                {"model_id": m.modelId, "downloads": getattr(m, "downloads", 0), "likes": getattr(m, "likes", 0)}
                for m in models
            ]
        except Exception as e:
            return [{"error": str(e)}]
    elif source == "modelscope":
        return _get_modelscope_trending(limit)
    return []


def _get_modelscope_trending(limit: int) -> list[dict]:
    """Fetch trending/latest models from ModelScope global list.

    ModelScope's HubApi.list_models('') with empty owner returns the global
    model list (200k+ models) sorted by CreatedTime (newest first) by default.
    We fetch a batch and sort by downloads to simulate "trending".
    """
    try:
        from modelscope.hub.api import HubApi
        api = HubApi()
        # Fetch more than needed since we'll sort by downloads ourselves
        result = api.list_models('', page_number=1, page_size=min(limit * 3, 60))
        if not isinstance(result, dict) or 'Models' not in result:
            return [{"error": "Unexpected ModelScope API response"}]
        models = []
        for m in result['Models']:
            if not isinstance(m, dict):
                continue
            name = m.get('Name', m.get('Id', ''))
            if not name:
                continue
            models.append({
                "model_id": name,
                "downloads": m.get('Downloads', 0),
                "likes": m.get('Likes', 0) or 0,
                "task": m.get('Task', ''),
            })
        models.sort(key=lambda x: x["downloads"], reverse=True)
        return models[:limit] if models else [{"error": "Unable to fetch models from ModelScope"}]
    except Exception as e:
        return [{"error": str(e)}]

def _cleanup_non_tokenizer_files(directory: Path):
    allowed_extensions = {".json", ".txt", ".model", ".jinja"}
    for f in directory.rglob("*"):
        if f.is_file() and f.suffix not in allowed_extensions:
            f.unlink()
    _cleanup_empty_dirs(directory)


def _cleanup_empty_dirs(directory: Path):
    for d in sorted(directory.rglob("*"), reverse=True):
        if d.is_dir() and not any(d.iterdir()):
            try:
                d.rmdir()
            except OSError:
                pass


def _build_download_result(model_id: str, source: str, dest_dir: Path,
                           files: list[str], elapsed_ms: float) -> dict:
    tokenizer_type = None
    vocab_size = None
    has_chat_template = False

    config_path = dest_dir / "tokenizer_config.json"
    if not config_path.exists():
        alt = list(dest_dir.glob("**/tokenizer_config.json"))
        config_path = alt[0] if alt else None

    if config_path and config_path.exists():
        try:
            config = json.loads(config_path.read_text(encoding="utf-8"))
            tokenizer_type = config.get("tokenizer_class", "Unknown")
            vocab_size = config.get("vocab_size")
            has_chat_template = "chat_template" in config and bool(config["chat_template"])
        except (json.JSONDecodeError, IOError):
            pass

    return {
        "status": "success",
        "model_id": model_id,
        "source": source,
        "files": files,
        "tokenizer_type": tokenizer_type,
        "vocab_size": vocab_size,
        "has_chat_template": has_chat_template,
        "elapsed_ms": round(elapsed_ms, 2),
    }
