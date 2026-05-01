from __future__ import annotations

from product.models import DeploymentPlan, StackChoice


class DeploymentPlanner:
    def prepare(self, stack: StackChoice, target: str = "vercel") -> DeploymentPlan:
        normalized = target.lower()
        if normalized == "vercel":
            return DeploymentPlan(
                target="vercel",
                commands=["npm run build", "npx vercel --prod"],
                required_env=["VERCEL_TOKEN or interactive Vercel login"],
                notes="Deploy only after user approval because this publishes publicly.",
            )
        if normalized == "netlify":
            return DeploymentPlan(
                target="netlify",
                commands=["npm run build", "npx netlify deploy --prod --dir=dist"],
                required_env=["NETLIFY_AUTH_TOKEN or interactive Netlify login"],
                notes="Deploy only after user approval because this publishes publicly.",
            )
        if normalized == "docker":
            return DeploymentPlan(
                target="docker",
                commands=[
                    "npm run build",
                    "docker build -t product-app .",
                    "docker run --rm -p 8080:80 product-app",
                ],
                required_env=[],
                notes="Add a Dockerfile before running the Docker commands.",
            )
        return DeploymentPlan(
            target=target,
            commands=[stack.build_command],
            required_env=[],
            notes="Unknown target. Build command prepared; add a custom deploy adapter.",
        )

