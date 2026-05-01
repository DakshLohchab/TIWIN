from product.deployer import DeploymentPlanner
from product.planner import ProductPlanner
from product.scaffolder import ProductScaffolder
from product.stack_selector import StackSelector


def test_product_planner_derives_booking_feature() -> None:
    plan = ProductPlanner().plan("Build a booking website for yoga studios")

    assert plan.product_name
    assert "Scheduling and booking workflow" in plan.core_features


def test_scaffolder_writes_vite_app(tmp_path) -> None:
    plan = ProductPlanner().plan("Build a dashboard app for clinics")
    stack = StackSelector().select(plan)
    artifact = ProductScaffolder().scaffold(tmp_path, plan, stack)

    assert (artifact.root / "package.json").exists()
    assert (artifact.root / "src" / "App.tsx").exists()
    assert stack.build_command in artifact.commands


def test_deployment_planner_prepares_vercel() -> None:
    plan = ProductPlanner().plan("Build a landing page")
    stack = StackSelector().select(plan)
    deployment = DeploymentPlanner().prepare(stack, "vercel")

    assert deployment.target == "vercel"
    assert "npm run build" in deployment.commands

