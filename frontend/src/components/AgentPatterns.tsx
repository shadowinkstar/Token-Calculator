export function AgentPatterns() {
  return (
    <div className="agent-patterns">
      <h3 className="token-viz__subtitle">Agent Framework Injection Patterns</h3>
      <p className="hint">
        How major AI coding frameworks inject project context into the model prompt.
        These patterns show the real prompt structure models receive.
      </p>

      <div className="agent-patterns__grid">
        <div className="pattern-card">
          <div className="pattern-card__header">
            <span className="pattern-card__icon">&#x25C8;</span>
            <strong>Claude Code</strong>
            <span className="badge badge--purple">system + user</span>
          </div>
          <p className="hint" style={{ margin: '6px 0' }}>
            CLAUDE.md files loaded as user messages after system prompt. Skills injected on-demand via tool calls.
          </p>
          <pre className="pattern-card__code">{[
            'System Prompt (~4200 tokens)',
            '├── Core behavior instructions',
            '├── Tool definitions',
            '└── Environment info (OS, shell, git)',
            '',
            'User Message: CLAUDE.md (autoloaded)',
            '├── ~/.claude/CLAUDE.md      (personal)',
            '├── ./CLAUDE.md              (project)',
            '├── @AGENTS.md               (imported)',
            '└── ./CLAUDE.local.md        (local, gitignored)',
            '',
            'On-Demand (via Skill tool):',
            '└── skills/my-skill/SKILL.md  (full body injected)',
          ].join('\n')}</pre>
        </div>

        <div className="pattern-card">
          <div className="pattern-card__header">
            <span className="pattern-card__icon">&#x2B21;</span>
            <strong>OpenClaw / Agent Skills Standard</strong>
            <span className="badge badge--green">standard</span>
          </div>
          <p className="hint" style={{ margin: '6px 0' }}>
            Progressive disclosure: name+description at startup, full instructions loaded when skill is invoked.
          </p>
          <pre className="pattern-card__code">{[
            'Stage 1 - Discovery (~100 tokens/skill)',
            '├── skill.name: "security-review"',
            '└── skill.description: "Complete a..."',
            '',
            'Stage 2 - Activation (on invocation)',
            '├── Full SKILL.md body (<5000 tokens)',
            '└── ``!command`` placeholders preprocessed',
            '',
            'Stage 3 - Resources',
            '├── scripts/    (executable tools)',
            '├── references/ (loaded on demand)',
            '└── assets/     (templates, images)',
          ].join('\n')}</pre>
        </div>

        <div className="pattern-card">
          <div className="pattern-card__header">
            <span className="pattern-card__icon">&#x2B26;</span>
            <strong>Generic Agent Prompt Structure</strong>
            <span className="badge badge--orange">universal</span>
          </div>
          <p className="hint" style={{ margin: '6px 0' }}>
            The standard 3-layer prompt architecture used by most AI coding agents.
          </p>
          <pre className="pattern-card__code">{[
            'Layer 1 — System Prompt (stable, cached)',
            '  Role definition + constraints + tool defs',
            '',
            'Layer 2 — Project Context (per-session)',
            '  File tree, CLAUDE.md/AGENTS.md, rules,',
            '  memory, skill descriptions',
            '',
            'Layer 3 — Conversation (grows per turn)',
            '  User messages + assistant responses',
            '  + tool results + loaded skill bodies',
          ].join('\n')}</pre>
        </div>
      </div>
    </div>
  );
}
