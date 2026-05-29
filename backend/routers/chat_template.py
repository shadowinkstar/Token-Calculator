from pathlib import Path
from fastapi import APIRouter, HTTPException

from schemas import (
    ChatTemplateResponse, RenderTemplateRequest, RenderTemplateResponse,
    TemplateAnalyzeRequest, TemplateAnalyzeResponse,
)
from services.template_service import get_chat_template, render_chat_template, analyze_template

router = APIRouter(tags=["chat-template"])

CACHE_ROOT = Path(__file__).parent.parent / "cache"


@router.get("/api/models/{model_id}/chat-template", response_model=ChatTemplateResponse)
def chat_template(model_id: str, source: str = "huggingface"):
    if "/" not in model_id:
        model_id = model_id.replace("--", "/")
    try:
        result = get_chat_template(model_id, source, CACHE_ROOT)
        return ChatTemplateResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/chat-template/render", response_model=RenderTemplateResponse)
def render_template(req: RenderTemplateRequest):
    try:
        result = render_chat_template(
            req.model_id, req.source, CACHE_ROOT,
            req.messages, req.add_generation_prompt, req.tools, req.extra_vars,
        )
        return RenderTemplateResponse(**result)
    except Exception as e:
        return RenderTemplateResponse(
            rendered="", success=False, elapsed_ms=0, error=str(e)
        )


@router.post("/api/template/analyze", response_model=TemplateAnalyzeResponse)
def analyze_template_endpoint(req: TemplateAnalyzeRequest):
    try:
        result = analyze_template(req.template)
        return TemplateAnalyzeResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
