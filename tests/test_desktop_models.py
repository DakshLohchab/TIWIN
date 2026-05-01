from desktop.view_models import DesktopBuildOptions


def test_desktop_build_options_defaults() -> None:
    options = DesktopBuildOptions(prompt="Build a CRM")

    assert options.research
    assert not options.run_install
    assert options.deploy_target == "vercel"

