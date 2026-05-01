from __future__ import annotations

from main import build_settings
from desktop.app import run_desktop


def cli() -> None:
    raise SystemExit(run_desktop(build_settings()))


if __name__ == "__main__":
    cli()
