# Security Policy

This project controls files, shells, browsers, and optional deployment tools. Treat it as
privileged local automation software.

## Defaults

- `AGENT_DRY_RUN=true`
- High-risk shell commands require approval
- Workspace escape is blocked
- Destructive shell commands are blocked unless explicitly enabled
- Audit logs redact common secret formats

## Reporting

Do not publish exploit details publicly. Open a private issue or contact the maintainer
listed by the distribution channel.

