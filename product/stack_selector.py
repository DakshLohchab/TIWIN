from __future__ import annotations

from product.models import ProductPlan, StackChoice


class StackSelector:
    def select(self, plan: ProductPlan) -> StackChoice:
        prompt = plan.prompt.lower()
        if any(word in prompt for word in {"api", "backend", "database", "auth", "dashboard"}):
            return StackChoice(
                name="react-fastapi",
                frontend="Vite React TypeScript",
                backend="FastAPI",
                database="SQLite locally, swappable for Postgres",
                package_manager="npm",
                dev_command="npm run dev",
                build_command="npm run build",
                test_command="npm test -- --run",
            )
        return StackChoice(
            name="vite-react",
            frontend="Vite React TypeScript",
            backend=None,
            database=None,
            package_manager="npm",
            dev_command="npm run dev",
            build_command="npm run build",
            test_command="npm test -- --run",
        )

