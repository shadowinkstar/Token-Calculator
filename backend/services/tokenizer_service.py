import json
import re
import time
from collections import OrderedDict
from pathlib import Path

from tokenizers import Tokenizer


MULTIMODAL_PATTERNS = {
    "image": re.compile(r"<\|?image[_-]?\d*\|?>|<image>|<img[^>]*>|\[IMG\d*\]|<vision[^>]*>", re.IGNORECASE),
    "audio": re.compile(r"<\|?audio[_-]?\d*\|?>|<audio>|<sound[^>]*>", re.IGNORECASE),
    "video": re.compile(r"<\|?video[_-]?\d*\|?>|<video>", re.IGNORECASE),
}

THINKING_PATTERNS = re.compile(
    r"<\|?think\|?>|<\|\s*/\s*think\s*\|?>|<\|\s*reasoning\s*\|?>|<\|\s*/\s*reasoning\s*\|?>|"
    r"<\|startofthink\|>|<\|endofthink\|>| response",
    re.IGNORECASE
)

TOOL_PATTERNS = re.compile(
    r"<\|?tool[_-]?calls?\s*\|?>|<\|\s*/\s*tool[_-]?calls?\s*\|?>|"
    r"<\|?function[_-]?call\s*\|?>|<\|\s*/\s*function[_-]?call\s*\|?>|"
    r"<\|?action\s*\|?>|tooll_call",
    re.IGNORECASE
)


class TokenizerCache:
    def __init__(self, max_size: int = 5):
        self._cache: OrderedDict[str, Tokenizer] = OrderedDict()
        self._max_size = max_size

    def get(self, model_id: str, source: str, cache_dir: Path) -> Tokenizer:
        key = f"{source}/{model_id}"
        if key in self._cache:
            self._cache.move_to_end(key)
            return self._cache[key]
        tokenizer = _load_tokenizer(model_id, source, cache_dir)
        self._put(key, tokenizer)
        return tokenizer

    def _put(self, key: str, tokenizer: Tokenizer):
        if key in self._cache:
            self._cache.move_to_end(key)
        self._cache[key] = tokenizer
        if len(self._cache) > self._max_size:
            self._cache.popitem(last=False)

    def invalidate(self, model_id: str, source: str):
        key = f"{source}/{model_id}"
        self._cache.pop(key, None)


tokenizer_cache = TokenizerCache()


def _find_tokenizer_json(dest_dir: Path) -> Path | None:
    """Recursively search for tokenizer.json, preferring root level."""
    root = dest_dir / "tokenizer.json"
    if root.exists():
        return root
    matches = list(dest_dir.glob("**/tokenizer.json"))
    return matches[0] if matches else None


def _find_config_json(dest_dir: Path) -> Path | None:
    root = dest_dir / "tokenizer_config.json"
    if root.exists():
        return root
    matches = list(dest_dir.glob("**/tokenizer_config.json"))
    return matches[0] if matches else None


def _load_tokenizer(model_id: str, source: str, cache_dir: Path) -> Tokenizer:
    dest_dir = cache_dir / source / model_id.replace("/", "--")
    tj = _find_tokenizer_json(dest_dir)
    if not tj:
        raise FileNotFoundError(f"tokenizer.json not found for {model_id}")
    return Tokenizer.from_file(str(tj))


def get_special_tokens(model_id: str, source: str, cache_dir: Path) -> dict:
    dest_dir = cache_dir / source / model_id.replace("/", "--")
    tokenizer = tokenizer_cache.get(model_id, source, cache_dir)
    all_special_ids = set()
    if hasattr(tokenizer, 'all_special_ids'):
        all_special_ids = set(tokenizer.all_special_ids)

    special_tokens = []
    for tid in sorted(all_special_ids):
        token_text = tokenizer.id_to_token(tid) if hasattr(tokenizer, 'id_to_token') else str(tid)
        if token_text is None:
            token_text = f"<id:{tid}>"
        special_tokens.append({"id": tid, "text": token_text})

    added_tokens_path = dest_dir / "added_tokens.json"
    if not added_tokens_path.exists():
        alt = list(dest_dir.glob("**/added_tokens.json"))
        if alt:
            added_tokens_path = alt[0]
    if added_tokens_path.exists():
        try:
            added = json.loads(added_tokens_path.read_text(encoding="utf-8"))
            for item in added if isinstance(added, list) else added.values():
                tid = item.get("id") if isinstance(item, dict) else item
                text = item.get("content", "") if isinstance(item, dict) else ""
                if tid not in {t["id"] for t in special_tokens}:
                    special_tokens.append({"id": tid, "text": str(text)})
        except (json.JSONDecodeError, IOError):
            pass

    multimodal = {"image": [], "audio": [], "video": []}
    thinking = []
    tool_calling = []
    other_special = []

    for t in special_tokens:
        text = t["text"]
        categorized = False
        for modality, pattern in MULTIMODAL_PATTERNS.items():
            if pattern.search(text):
                multimodal[modality].append(t)
                categorized = True
                break
        if not categorized:
            if THINKING_PATTERNS.search(text):
                thinking.append(t)
            elif TOOL_PATTERNS.search(text):
                tool_calling.append(t)
            else:
                other_special.append(t)

    return {
        "model_id": model_id,
        "multimodal": multimodal,
        "thinking": thinking,
        "tool_calling": tool_calling,
        "other_special": other_special,
    }


def _build_token_data(encoding, i: int, original_text: str, tokenizer: Tokenizer) -> dict:
    """Build a single token dict with human-readable text.

    Uses offset-based substring extraction for accurate text display.
    Falls back to decode for special tokens (offset = [0,0]).
    """
    tid = encoding.ids[i]
    offset = list(encoding.offsets[i]) if i < len(encoding.offsets) else [0, 0]

    if offset[0] < offset[1]:
        token_text = original_text[offset[0]:offset[1]]
    else:
        token_text = tokenizer.decode([tid], skip_special_tokens=False)

    all_special_ids = set(getattr(tokenizer, 'all_special_ids', []))
    is_special = tid in all_special_ids
    category = _categorize_token(token_text)

    return {
        "id": tid,
        "text": token_text,
        "offset": offset,
        "is_special": is_special,
        "category": category,
    }


def tokenize_text(model_id: str, source: str, text: str, cache_dir: Path,
                  add_special_tokens: bool = True) -> dict:
    start = time.time()
    tokenizer = tokenizer_cache.get(model_id, source, cache_dir)
    encoding = tokenizer.encode(text, add_special_tokens=add_special_tokens)

    tokens = [_build_token_data(encoding, i, text, tokenizer) for i in range(len(encoding.ids))]
    elapsed_ms = (time.time() - start) * 1000

    return {
        "tokens": tokens,
        "num_tokens": len(tokens),
        "num_chars": len(text),
        "model_id": model_id,
        "elapsed_ms": round(elapsed_ms, 3),
    }


def prompt_tokenize(model_id: str, source: str, rendered_prompt: str,
                    cache_dir: Path, add_special_tokens: bool = True) -> dict:
    """Tokenize a rendered chat prompt and return tokens + stats."""
    start = time.time()
    tokenizer = tokenizer_cache.get(model_id, source, cache_dir)
    encoding = tokenizer.encode(rendered_prompt, add_special_tokens=add_special_tokens)

    tokens = [_build_token_data(encoding, i, rendered_prompt, tokenizer) for i in range(len(encoding.ids))]
    elapsed_ms = (time.time() - start) * 1000

    return {
        "tokens": tokens,
        "num_tokens": len(tokens),
        "num_chars": len(rendered_prompt),
        "elapsed_ms": round(elapsed_ms, 3),
    }


def _categorize_token(text: str) -> str | None:
    for modality, pattern in MULTIMODAL_PATTERNS.items():
        if pattern.search(text):
            return modality
    if THINKING_PATTERNS.search(text):
        return "thinking"
    if TOOL_PATTERNS.search(text):
        return "tool"
    return None
