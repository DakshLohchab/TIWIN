from __future__ import annotations

import json
import re
from pathlib import Path

from product.models import BuildArtifact, ProductPlan, StackChoice


class ProductScaffolder:
    def scaffold(self, workspace: Path, plan: ProductPlan, stack: StackChoice) -> BuildArtifact:
        root = workspace / _slug(plan.product_name)
        src = root / "src"
        src.mkdir(parents=True, exist_ok=True)
        files = {
            root / "package.json": _package_json(plan, stack),
            root / "index.html": _index_html(plan),
            root / "vite.config.ts": _vite_config(),
            root / "tsconfig.json": _tsconfig(),
            src / "main.tsx": _main_tsx(),
            src / "App.tsx": _app_tsx(plan),
            src / "styles.css": _styles_css(),
            root / "PRODUCT_PLAN.md": _plan_markdown(plan, stack),
            root / "DEPLOYMENT.md": _deployment_markdown(stack),
        }
        written = []
        for path, content in files.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8", newline="\n")
            written.append(path)
        return BuildArtifact(
            root=root,
            files=written,
            commands=[
                "npm install",
                stack.build_command,
            ],
        )


def _slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug or "product-app"


def _package_json(plan: ProductPlan, stack: StackChoice) -> str:
    return json.dumps(
        {
            "name": _slug(plan.product_name),
            "version": "0.1.0",
            "private": True,
            "type": "module",
            "scripts": {
                "dev": "vite --host 127.0.0.1",
                "build": "tsc && vite build",
                "preview": "vite preview --host 127.0.0.1",
                "test": "vitest",
            },
            "dependencies": {
                "@vitejs/plugin-react": "^latest",
                "vite": "^latest",
                "typescript": "^latest",
                "react": "^latest",
                "react-dom": "^latest",
                "lucide-react": "^latest",
            },
            "devDependencies": {"vitest": "^latest"},
            "agent": {"stack": stack.name},
        },
        indent=2,
    )


def _index_html(plan: ProductPlan) -> str:
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{plan.product_name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
"""


def _vite_config() -> str:
    return """import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
"""


def _tsconfig() -> str:
    return """{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src"],
  "references": []
}
"""


def _main_tsx() -> str:
    return """import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
"""


def _app_tsx(plan: ProductPlan) -> str:
    features = "\n".join(
        f"    {{ title: {json.dumps(feature)}, status: 'Ready' }}," for feature in plan.core_features
    )
    criteria = "\n".join(f"            <li>{criterion}</li>" for criterion in plan.acceptance_criteria)
    return f"""import {{ CheckCircle2, Rocket, ShieldCheck }} from 'lucide-react';

const features = [
{features}
];

export function App() {{
  return (
    <main className="app-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Production workspace</p>
          <h1>{plan.product_name}</h1>
          <p className="lede">{plan.problem}</p>
        </div>
        <div className="hero-actions">
          <button type="button"><Rocket size={{18}} /> Launch workflow</button>
          <button type="button" className="secondary"><ShieldCheck size={{18}} /> Review QA</button>
        </div>
      </section>
      <section className="workspace-grid">
        <div className="panel">
          <h2>Core Features</h2>
          <div className="feature-list">
            {{features.map((feature) => (
              <div className="feature" key={{feature.title}}>
                <CheckCircle2 size={{18}} />
                <span>{{feature.title}}</span>
                <strong>{{feature.status}}</strong>
              </div>
            ))}}
          </div>
        </div>
        <div className="panel">
          <h2>Acceptance</h2>
          <ul>
{criteria}
          </ul>
        </div>
      </section>
    </main>
  );
}}
"""


def _styles_css() -> str:
    return """:root {
  color: #172026;
  background: #f7f8f3;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

button {
  align-items: center;
  background: #172026;
  border: 1px solid #172026;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-weight: 700;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
}

button.secondary {
  background: transparent;
  color: #172026;
}

.app-shell {
  min-height: 100vh;
  padding: 32px;
}

.hero {
  align-items: end;
  border-bottom: 1px solid #d8ddd3;
  display: flex;
  gap: 24px;
  justify-content: space-between;
  padding: 48px 0;
}

.eyebrow {
  color: #54766c;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0;
  margin: 0 0 12px;
  text-transform: uppercase;
}

h1 {
  font-size: clamp(2.4rem, 5vw, 5rem);
  line-height: 0.95;
  margin: 0;
}

h2 {
  font-size: 1.1rem;
  margin: 0 0 18px;
}

.lede {
  color: #4c5a61;
  font-size: 1.05rem;
  line-height: 1.6;
  max-width: 760px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.workspace-grid {
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1.2fr) minmax(280px, 0.8fr);
  padding-top: 24px;
}

.panel {
  background: white;
  border: 1px solid #dfe4da;
  border-radius: 8px;
  padding: 22px;
}

.feature-list {
  display: grid;
  gap: 10px;
}

.feature {
  align-items: center;
  background: #f1f5ee;
  border-radius: 8px;
  display: grid;
  gap: 12px;
  grid-template-columns: auto 1fr auto;
  min-height: 48px;
  padding: 12px;
}

li {
  margin: 0 0 10px;
}

@media (max-width: 820px) {
  .app-shell {
    padding: 18px;
  }

  .hero {
    align-items: start;
    flex-direction: column;
  }

  .workspace-grid {
    grid-template-columns: 1fr;
  }
}
"""


def _plan_markdown(plan: ProductPlan, stack: StackChoice) -> str:
    features = "\n".join(f"- {feature}" for feature in plan.core_features)
    criteria = "\n".join(f"- {criterion}" for criterion in plan.acceptance_criteria)
    research = "\n".join(f"- [{item.title}]({item.url}) - {item.summary}" for item in plan.research)
    return f"""# {plan.product_name}

## Product Brief

{plan.problem}

Audience: {plan.audience}

## Stack

- Frontend: {stack.frontend}
- Backend: {stack.backend or "None"}
- Database: {stack.database or "None"}

## Core Features

{features}

## Acceptance Criteria

{criteria}

## Research

{research or "- No external research findings captured."}
"""


def _deployment_markdown(stack: StackChoice) -> str:
    return f"""# Deployment

Recommended targets:

- Vercel: `npm run build`, then `vercel --prod`
- Netlify: `npm run build`, then `netlify deploy --prod --dir=dist`
- Docker: serve `dist/` behind nginx or a static file server

Local commands:

- Dev: `{stack.dev_command}`
- Build: `{stack.build_command}`
"""

