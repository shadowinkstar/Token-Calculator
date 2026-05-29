from pathlib import Path
from fastapi import APIRouter, HTTPException, Query

from schemas import (
    ResolveRequest, ResolveResponse,
    DownloadRequest, DownloadResponse,
    CachedModelsResponse,
    TrendingModelsResponse,
)
from services.downloader import resolve_model, download_tokenizer, get_cached_models, get_trending_models

router = APIRouter(tags=["models"])

CACHE_ROOT = Path(__file__).parent.parent / "cache"


@router.post("/api/models/resolve", response_model=ResolveResponse)
def resolve(req: ResolveRequest):
    try:
        result = resolve_model(req.model_id, req.source)
        return ResolveResponse(
            model_id=req.model_id,
            source=req.source,
            exists=result["exists"],
            tokenizer_files=result.get("tokenizer_files", []),
            error=result.get("error"),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/api/tokenizer/download", response_model=DownloadResponse)
def download(req: DownloadRequest):
    try:
        result = download_tokenizer(req.model_id, req.source, CACHE_ROOT, req.force)
        return DownloadResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        return DownloadResponse(
            status="error",
            model_id=req.model_id,
            source=req.source,
            error=str(e),
        )


@router.get("/api/models/cached", response_model=CachedModelsResponse)
def cached_models():
    models = get_cached_models(CACHE_ROOT)
    return CachedModelsResponse(models=models)


@router.get("/api/models/trending", response_model=TrendingModelsResponse)
def trending_models(
    source: str = Query("huggingface", pattern="^(huggingface|modelscope)$"),
    limit: int = Query(20, ge=5, le=50),
):
    models = get_trending_models(source, limit)
    return TrendingModelsResponse(models=models)
