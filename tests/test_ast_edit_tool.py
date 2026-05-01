import pytest

from tools.ast_edit_tool import ASTEditTool


@pytest.mark.asyncio
async def test_ast_edit_tool_replaces_python_method(tmp_path) -> None:
    target = tmp_path / "sample.py"
    target.write_text(
        "class Service:\n"
        "    def run(self):\n"
        "        return 'old'\n"
        "\n"
        "def run():\n"
        "    return 'global'\n",
        encoding="utf-8",
    )
    tool = ASTEditTool(tmp_path)

    await tool.run(
        {
            "path": "sample.py",
            "node_type": "function",
            "name": "run",
            "parent_class": "Service",
            "replacement_source": "def run(self):\n    return 'new'",
        }
    )

    edited = target.read_text(encoding="utf-8")
    assert "return 'new'" in edited
    assert "return 'global'" in edited

