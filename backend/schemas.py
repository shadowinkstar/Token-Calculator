from pydantic import BaseModel, Field
from typing import Optional, Any


class ResolveRequest(BaseModel):
    model_id: str = Field(..., description="Model ID on HuggingFace or ModelScope")
    source: str = Field(default="huggingface", pattern="^(huggingface|modelscope)$")


class ResolveResponse(BaseModel):
    model_id: str
    source: str
    exists: bool
    tokenizer_files: list[str] = []
    error: Optional[str] = None


class DownloadRequest(BaseModel):
    model_id: str
    source: str = "huggingface"
    force: bool = False


class DownloadResponse(BaseModel):
    status: str
    model_id: str
    source: str
    files: list[str] = []
    tokenizer_type: Optional[str] = None
    vocab_size: Optional[int] = None
    has_chat_template: bool = False
    elapsed_ms: float = 0
    error: Optional[str] = None


class TokenizeRequest(BaseModel):
    model_id: str
    source: str = "huggingface"
    text: str = Field(..., max_length=50000)
    add_special_tokens: bool = True


class TokenData(BaseModel):
    id: int
    text: str
    offset: list[int]
    is_special: bool = False
    category: Optional[str] = None


class TokenizeResponse(BaseModel):
    tokens: list[TokenData]
    num_tokens: int
    num_chars: int
    model_id: str
    elapsed_ms: float = 0
    error: Optional[str] = None


class SpecialTokensResponse(BaseModel):
    model_id: str
    multimodal: dict[str, list[dict]] = {}
    thinking: list[dict] = []
    tool_calling: list[dict] = []
    other_special: list[dict] = []


class ChatTemplateResponse(BaseModel):
    model_id: str
    has_template: bool
    template: Optional[str] = None
    format: Optional[str] = None
    has_tools_support: bool = False
    has_multimodal_support: bool = False
    has_thinking_support: bool = False


class RenderTemplateRequest(BaseModel):
    model_id: str
    source: str = "huggingface"
    messages: list[dict]
    add_generation_prompt: bool = True
    tools: Optional[list[dict]] = None
    extra_vars: Optional[dict] = None


class RenderTemplateResponse(BaseModel):
    rendered: str
    success: bool
    elapsed_ms: float = 0
    error: Optional[str] = None


class PromptTokenizeRequest(BaseModel):
    model_id: str
    source: str = "huggingface"
    messages: list[dict]
    add_generation_prompt: bool = True
    tools: Optional[list[dict]] = None
    extra_vars: Optional[dict] = None


class PromptTokenizeResponse(BaseModel):
    rendered_prompt: str
    tokens: list[TokenData]
    num_tokens: int
    num_chars: int
    render_elapsed_ms: float = 0
    tokenize_elapsed_ms: float = 0
    success: bool = True
    error: Optional[str] = None


class CachedModel(BaseModel):
    model_id: str
    source: str
    tokenizer_type: Optional[str] = None
    vocab_size: Optional[int] = None
    has_chat_template: bool = False


class CachedModelsResponse(BaseModel):
    models: list[CachedModel] = []


class TrendingModel(BaseModel):
    model_id: str
    downloads: int = 0
    likes: int = 0
    task: str = ""


class TrendingModelsResponse(BaseModel):
    models: list[TrendingModel] = []


class TemplateAnalyzeRequest(BaseModel):
    template: str


class TemplateFeature(BaseModel):
    id: str
    name: str
    description: str
    variables: list[str] = []


class TemplateOption(BaseModel):
    type: str
    default: Any = None
    label: str = ""
    options: Optional[list[str]] = None


class TemplateAnalyzeResponse(BaseModel):
    template: str = ""
    variables: list[str] = []
    conditions: list[str] = []
    features: list[TemplateFeature] = []
    options: dict[str, TemplateOption] = {}
    option_count: int = 0
    is_agent_style: bool = False
    agent_note: Optional[str] = None
