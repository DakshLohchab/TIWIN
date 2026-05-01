import pytest

from core.safety import ShellSafetyPolicy, WorkspaceGuard
from tools.edit_tool import EditTool
from tools.registry import ToolRegistry


@pytest.mark.asyncio
async def test_edit_tool_replaces_exactly_once(tmp_path) -> None:
    target = tmp_path / "sample.py"
    target.write_text("alpha\nbeta\n", encoding="utf-8")
    tool = EditTool(tmp_path)

    output = await tool.run(
        {
            "path": "sample.py",
            "old_str": "beta",
            "new_str": "gamma",
            "expected_replacements": 1,
        }
    )

    assert "Edited sample.py" in output
    assert target.read_text(encoding="utf-8") == "alpha\ngamma\n"


@pytest.mark.asyncio
async def test_edit_tool_rejects_unexpected_replacement_count(tmp_path) -> None:
    target = tmp_path / "sample.py"
    target.write_text("beta\nbeta\n", encoding="utf-8")
    tool = EditTool(tmp_path)

    with pytest.raises(ValueError):
        await tool.run(
            {
                "path": "sample.py",
                "old_str": "beta",
                "new_str": "gamma",
                "expected_replacements": 1,
            }
        )


def test_workspace_guard_rejects_escape(tmp_path) -> None:
    guard = WorkspaceGuard(tmp_path)

    with pytest.raises(ValueError):
        guard.resolve("..")


def test_shell_safety_blocks_destructive_commands() -> None:
    policy = ShellSafetyPolicy(allow_destructive=False)

    with pytest.raises(ValueError):
        policy.validate("Remove-Item -Recurse .")


def test_tool_registry_rejects_duplicate_names(tmp_path) -> None:
    tool = EditTool(tmp_path)

    with pytest.raises(ValueError):
        ToolRegistry.from_tools([tool, tool])

