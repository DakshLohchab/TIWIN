from core.memory import TokenAwareMemory
from core.types import Message


def test_memory_trims_oldest_messages() -> None:
    memory = TokenAwareMemory(max_tokens=100, preserved_turns=1)
    memory.add(Message(role="user", content="old"))
    memory.add(Message(role="tool", name="PowerShellTool", content="x\n" * 1000))
    memory.add(Message(role="user", content="latest"))

    assert memory.messages[0].content == "latest"
    assert memory.compressed_history


def test_snapshot_includes_state_and_directives() -> None:
    memory = TokenAwareMemory(max_tokens=1000)
    memory.set_state("workspace", "C:/agent")
    memory.add_directive("Prefer tests before completion.")

    snapshot = memory.snapshot("SYSTEM")

    assert snapshot[0].role == "system"
    assert "workspace: C:/agent" in snapshot[0].content
    assert "Prefer tests before completion." in snapshot[0].content
