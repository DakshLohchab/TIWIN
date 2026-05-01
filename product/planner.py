from __future__ import annotations

import re

from product.models import ProductPlan, ResearchFinding


class ProductPlanner:
    def plan(self, prompt: str, research: list[ResearchFinding] | None = None) -> ProductPlan:
        research = research or []
        product_name = _derive_name(prompt)
        features = _derive_features(prompt)
        return ProductPlan(
            prompt=prompt,
            product_name=product_name,
            audience=_derive_audience(prompt),
            problem=f"Deliver a polished product from the user request: {prompt}",
            core_features=features,
            nonfunctional_requirements=[
                "Responsive layout for mobile and desktop",
                "Accessible semantic HTML and keyboard-friendly controls",
                "Production build must complete without errors",
                "Clear empty, loading, and error states where relevant",
            ],
            acceptance_criteria=[
                "The first screen is the usable product experience, not a marketing placeholder",
                "Core user workflow can be completed locally",
                "No console errors during browser verification",
                "Build and test commands pass or produce actionable failure output",
            ],
            research=research,
        )


def _derive_name(prompt: str) -> str:
    words = re.findall(r"[A-Za-z0-9]+", prompt.title())
    ignored = {"Build", "Make", "Create", "An", "A", "The", "App", "Website", "For"}
    selected = [word for word in words if word not in ignored][:3]
    return " ".join(selected) or "Product App"


def _derive_audience(prompt: str) -> str:
    match = re.search(r"\bfor\s+([^,.]+)", prompt, flags=re.IGNORECASE)
    return match.group(1).strip() if match else "target users"


def _derive_features(prompt: str) -> list[str]:
    lower = prompt.lower()
    features = ["Primary product workflow", "Responsive application shell"]
    if any(word in lower for word in {"auth", "login", "signup"}):
        features.append("Authentication flow")
    if any(word in lower for word in {"dashboard", "analytics", "admin"}):
        features.append("Dashboard with key metrics")
    if any(word in lower for word in {"chat", "message", "support"}):
        features.append("Messaging interface")
    if any(word in lower for word in {"payment", "checkout", "stripe"}):
        features.append("Checkout and payment-ready structure")
    if any(word in lower for word in {"booking", "calendar", "schedule"}):
        features.append("Scheduling and booking workflow")
    return features

