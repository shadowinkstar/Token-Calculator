from pathlib import Path
from fastapi import APIRouter, HTTPException

from schemas import (
    TokenizeRequest, TokenizeResponse,
    PromptTokenizeRequest, PromptTokenizeResponse,
    SpecialTokensResponse,
)
from services.tokenizer_service import tokenize_text, prompt_tokenize, get_special_tokens
from services.template_service import render_chat_template

router = APIRouter(tags=["tokenize"])

CACHE_ROOT = Path(__file__).parent.parent / "cache"


@router.post("/api/tokenize", response_model=TokenizeResponse)
def tokenize(req: TokenizeRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    try:
        result = tokenize_text(req.model_id, req.source, req.text, CACHE_ROOT, req.add_special_tokens)
        return TokenizeResponse(**result)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/prompt-tokenize", response_model=PromptTokenizeResponse)
def prompt_tokenize_endpoint(req: PromptTokenizeRequest):
    template_result = render_chat_template(
        req.model_id, req.source, CACHE_ROOT,
        req.messages, req.add_generation_prompt, req.tools, req.extra_vars,
    )
    if not template_result["success"]:
        return PromptTokenizeResponse(
            rendered_prompt="",
            tokens=[],
            num_tokens=0,
            num_chars=0,
            render_elapsed_ms=template_result["elapsed_ms"],
            tokenize_elapsed_ms=0,
            success=False,
            error=template_result.get("error", "Template render failed"),
        )

    rendered_prompt = template_result["rendered"]
    tokenize_result = prompt_tokenize(req.model_id, req.source, rendered_prompt, CACHE_ROOT)

    return PromptTokenizeResponse(
        rendered_prompt=rendered_prompt,
        tokens=tokenize_result["tokens"],
        num_tokens=tokenize_result["num_tokens"],
        num_chars=tokenize_result["num_chars"],
        render_elapsed_ms=template_result["elapsed_ms"],
        tokenize_elapsed_ms=tokenize_result["elapsed_ms"],
        success=True,
    )


@router.get("/api/models/{model_id}/special-tokens", response_model=SpecialTokensResponse)
def special_tokens(model_id: str, source: str = "huggingface"):
    if "/" not in model_id:
        model_id = model_id.replace("--", "/")
    try:
        result = get_special_tokens(model_id, source, CACHE_ROOT)
        return SpecialTokensResponse(**result)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
