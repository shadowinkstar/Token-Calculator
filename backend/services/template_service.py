import json
import re
import time
from pathlib import Path
from jinja2 import Environment, BaseLoader, ChainableUndefined, TemplateSyntaxError


def get_chat_template(model_id: str, source: str, cache_dir: Path) -> dict:
    dest_dir = cache_dir / source / model_id.replace("/", "--")
    config_path = dest_dir / "tokenizer_config.json"

    if not config_path.exists():
        alt = list(dest_dir.glob("**/tokenizer_config.json"))
        if alt:
            config_path = alt[0]
        else:
            return {"model_id": model_id, "has_template": False}

    try:
        config = json.loads(config_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, IOError):
        return {"model_id": model_id, "has_template": False}

    template_str = config.get("chat_template", "")
    if not template_str:
        # Try to synthesize a template from the tokenizer's special tokens
        synthetic = _synthesize_template(model_id, source, cache_dir)
        if synthetic:
            return synthetic

    if not template_str:
        return {"model_id": model_id, "has_template": False}

    has_tools = bool(re.search(r"tools|function", template_str, re.IGNORECASE))
    has_multimodal = bool(re.search(r"image|audio|video|vision|visual", template_str, re.IGNORECASE))
    has_thinking = bool(re.search(r"think|reasoning", template_str, re.IGNORECASE))

    return {
        "model_id": model_id,
        "has_template": True,
        "template": template_str,
        "format": "jinja",
        "has_tools_support": has_tools,
        "has_multimodal_support": has_multimodal,
        "has_thinking_support": has_thinking,
    }


def _synthesize_template(model_id: str, source: str, cache_dir: Path) -> dict | None:
    """Auto-generate a chat template from detected special tokens."""
    try:
        from services.tokenizer_service import tokenizer_cache
        tokenizer = tokenizer_cache.get(model_id, source, cache_dir)

        # Try to find BOS/EOS by token ID 0/1 (DeepSeek convention) or config
        bos = tokenizer.id_to_token(0) if tokenizer.id_to_token(0) else ''
        eos = tokenizer.id_to_token(1) if tokenizer.id_to_token(1) else ''
        if hasattr(tokenizer, 'bos_token_id') and tokenizer.bos_token_id is not None:
            bos = tokenizer.id_to_token(tokenizer.bos_token_id) or bos
        if hasattr(tokenizer, 'eos_token_id') and tokenizer.eos_token_id is not None:
            eos = tokenizer.id_to_token(tokenizer.eos_token_id) or eos

        # Scan for role tokens from high IDs down (special tokens placed at end)
        user_token = ''
        assistant_token = ''
        system_token = ''
        tool_token = ''
        vocab_size = getattr(tokenizer, 'get_vocab_size', lambda: 0)()

        for tid in range(vocab_size - 1, -1, -1):
            t = tokenizer.id_to_token(tid)
            if not t:
                continue
            if not user_token and 'User' in t:
                user_token = t
            if not assistant_token and 'Assistant' in t:
                assistant_token = t
            if not system_token and 'System' in t and 'User' not in t:
                system_token = t
            if not tool_token and 'Tool' in t and 'Assistant' not in t:
                tool_token = t
            if all([user_token, assistant_token]):
                break

        if not user_token or not assistant_token:
            return None

        pieces = []
        if bos and 'begin' in bos.lower():
            pieces.append(bos)

        pieces.append("{% for message in messages %}")
        pieces.append("{% if message['role'] == 'system' %}")
        pieces.append(system_token + "{{ message['content'] }}" if system_token else "{{ message['content'] }}")
        pieces.append("{% endif %}")
        pieces.append("{% endfor %}")

        pieces.append("{% for message in messages %}")
        pieces.append("{% if message['role'] == 'user' %}")
        pieces.append(user_token + "{{ message['content'] }}")
        pieces.append("{% elif message['role'] == 'assistant' %}")
        pieces.append(assistant_token + "{{ message['content'] }}")
        if tool_token:
            pieces.append("{% elif message['role'] == 'tool' %}")
            pieces.append(tool_token + "{{ message['content'] }}")
        pieces.append("{% endif %}")
        pieces.append("{% endfor %}")

        pieces.append("{% if add_generation_prompt %}")
        pieces.append(assistant_token)
        pieces.append("{% endif %}")

        template_str = '\n'.join(pieces)
        return {
            "model_id": model_id,
            "has_template": True,
            "template": template_str,
            "format": "jinja",
            "has_tools_support": bool(tool_token),
            "has_multimodal_support": False,
            "has_thinking_support": False,
        }
    except Exception:
        return None


def _make_template_env() -> Environment:
    return Environment(
        loader=BaseLoader(),
        undefined=ChainableUndefined,
        autoescape=False,
        trim_blocks=True,
        lstrip_blocks=True,
        extensions=["jinja2.ext.do"],
    )


def analyze_template(template_str: str) -> dict:
    """Deep-parse a Jinja2 chat template to extract variables, conditions, and features.

    Returns a structured analysis that the frontend can use to render dynamic options UI.
    """
    # Extract all {% if/elif condition %} blocks
    if_blocks = re.findall(r'\{%-?\s*(?:if|elif)\s+(.+?)\s*-?%\}', template_str)

    # Extract all {{ variable }} and {{ variable.key }} references
    var_refs = re.findall(r'\{\{-?\s*(\w+(?:\.\w+|\[[^\]]+\])*)\s*-?\}\}', template_str)

    # Extract variables used in conditions
    condition_vars = set()
    for cond in if_blocks:
        for var in re.findall(r'(\w+)', cond):
            if var not in {'and', 'or', 'not', 'in', 'is', 'true', 'false', 'none', 'True', 'False', 'None', 'eq', 'ne', 'lt', 'gt', 'le', 'ge', 'loop', 'length'}:
                condition_vars.add(var)

    # Classify detected features
    features = []
    options = {}

    # Detect thinking / reasoning control
    thinking_keywords = ['thinking', 'enable_thinking', 'think', 'reasoning', 'reasoning_effort', 'thinking_mode']
    thinking_vars = [v for v in condition_vars if any(kw in v.lower() for kw in thinking_keywords)]
    if thinking_vars or any('think' in cond.lower() or 'reasoning' in cond.lower() for cond in if_blocks):
        features.append({
            'id': 'thinking',
            'name': 'Thinking / Reasoning Control',
            'description': 'This template supports toggling thinking/reasoning mode',
            'variables': thinking_vars or ['enable_thinking'],
        })
        options['enable_thinking'] = {'type': 'bool', 'default': True, 'label': 'Enable Thinking'}

    # Detect tool calling
    tool_patterns = [v for v in condition_vars if v in ('tools', 'functions', 'tool_calls')]
    has_tools_in_template = any('tool' in cond.lower() or 'function' in cond.lower() for cond in if_blocks) or bool(tool_patterns)
    if has_tools_in_template:
        features.append({
            'id': 'tools',
            'name': 'Tool / Function Calling',
            'description': 'Template formats tool definitions and function call responses',
            'variables': tool_patterns or ['tools'],
        })
        options['tools'] = {
            'type': 'tool_list',
            'default': [{
                'type': 'function',
                'function': {
                    'name': 'get_weather',
                    'description': 'Get current weather',
                    'parameters': '{"type":"object","properties":{"location":{"type":"string"}}}'
                }
            }],
            'label': 'Tools Definition'
        }

    # Detect system prompt injection
    system_patterns = [v for v in condition_vars if 'system' in v.lower() or 'sys' in v.lower()]
    has_system_check = any("system" in cond or "role" in cond for cond in if_blocks)
    system_msg_check = any("system" in v.lower() for v in var_refs)
    if has_system_check or system_msg_check:
        features.append({
            'id': 'system_prompt',
            'name': 'System Prompt Injection',
            'description': 'Template supports injecting a system prompt via the first message with role=system',
            'variables': ['messages[0].role', 'messages[0].content'],
        })
        options['use_system'] = {'type': 'bool', 'default': True, 'label': 'Add System Message'}

    # Detect multimodal
    multi_patterns = ['image', 'audio', 'video', 'vision', 'visual', 'img']
    if any(re.search(p, template_str, re.IGNORECASE) for p in multi_patterns):
        features.append({
            'id': 'multimodal',
            'name': 'Multimodal Support',
            'description': 'Template supports image/audio/video content alongside text',
            'variables': ['content.type'],
        })
        options['multimodal_type'] = {
            'type': 'select',
            'default': 'image',
            'options': ['image', 'audio', 'video'],
            'label': 'Media Type'
        }

    # Detect add_generation_prompt
    has_gen_prompt = bool(re.search(r'add_generation_prompt', template_str))
    if has_gen_prompt:
        options['add_generation_prompt'] = {'type': 'bool', 'default': True, 'label': 'Add Generation Prompt'}
        features.append({
            'id': 'gen_prompt',
            'name': 'Generation Prompt',
            'description': 'Template appends a generation prompt (e.g., assistant turn marker) when add_generation_prompt=true',
            'variables': ['add_generation_prompt'],
        })

    # Extract all distinct top-level variables
    top_level_vars = sorted(set(v.split('.')[0].split('[')[0] for v in var_refs + list(condition_vars)))

    # Collect condition strings
    conditions = []
    for cond in if_blocks:
        cond_clean = cond.strip()
        if cond_clean and cond_clean not in conditions:
            conditions.append(cond_clean)

    # Agent pattern note: detect if template follows agent-style injection
    is_agent_style = has_system_check and has_tools_in_template

    return {
        'template': template_str[:200],  # preview only
        'variables': top_level_vars,
        'conditions': conditions,
        'features': features,
        'options': options,
        'option_count': len(options),
        'is_agent_style': is_agent_style,
        'agent_note': 'This template supports agent-style injection (system prompt + tools). See Agent Patterns panel for how frameworks like Claude Code and OpenClaw inject context via CLAUDE.md and skills.' if is_agent_style else None,
    }


def render_chat_template(model_id: str, source: str, cache_dir: Path,
                          messages: list[dict], add_generation_prompt: bool = True,
                          tools: list[dict] | None = None,
                          extra_vars: dict | None = None) -> dict:
    start = time.time()

    template_info = get_chat_template(model_id, source, cache_dir)
    if not template_info["has_template"]:
        return {"rendered": "", "success": False, "elapsed_ms": 0, "error": "No chat template found"}

    env = _make_template_env()

    try:
        template = env.from_string(template_info["template"])
        render_kwargs = {
            "messages": messages,
            "add_generation_prompt": add_generation_prompt,
        }
        if tools:
            render_kwargs["tools"] = tools
        if extra_vars:
            for k, v in extra_vars.items():
                if k not in render_kwargs:
                    render_kwargs[k] = v

        rendered = template.render(**render_kwargs)
        elapsed_ms = (time.time() - start) * 1000

        return {
            "rendered": rendered,
            "success": True,
            "elapsed_ms": round(elapsed_ms, 3),
        }
    except TemplateSyntaxError as e:
        return {"rendered": "", "success": False, "elapsed_ms": 0, "error": f"Template syntax error: {e}"}
    except Exception as e:
        return {"rendered": "", "success": False, "elapsed_ms": 0, "error": f"Render error: {e}"}
