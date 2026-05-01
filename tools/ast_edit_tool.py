from __future__ import annotations

import ast
from pathlib import Path
from typing import Any

from core.safety import WorkspaceGuard
from tools.base import Tool, ToolSpec


class ASTEditTool(Tool):
    name = "ASTEditTool"
    description = "Replace a named AST node, such as a Python class or function, with validated source."

    def __init__(
        self,
        workspace: Path,
        max_output_chars: int = 32_000,
        allow_workspace_escape: bool = False,
    ) -> None:
        self.guard = WorkspaceGuard(workspace, allow_escape=allow_workspace_escape)
        self.workspace = self.guard.root
        self.max_output_chars = max_output_chars

    def schema(self) -> ToolSpec:
        return ToolSpec(
            name=self.name,
            description=self.description,
            input_schema={
                "type": "object",
                "properties": {
                    "path": {"type": "string"},
                    "node_type": {
                        "type": "string",
                        "enum": ["function", "async_function", "class"],
                    },
                    "name": {"type": "string"},
                    "parent_class": {
                        "type": "string",
                        "description": "Optional class name when replacing a method.",
                    },
                    "replacement_source": {
                        "type": "string",
                        "description": "Complete source for the replacement node only.",
                    },
                },
                "required": ["path", "node_type", "name", "replacement_source"],
            },
        )

    async def run(self, arguments: dict[str, Any]) -> str:
        path = self.guard.resolve(str(arguments["path"]))
        source = path.read_text(encoding="utf-8")
        replacement = str(arguments["replacement_source"])
        node_type = str(arguments["node_type"])
        name = str(arguments["name"])
        parent_class = arguments.get("parent_class")
        if path.suffix == ".py":
            edited = self._replace_python_node(source, replacement, node_type, name, parent_class)
        else:
            edited = self._replace_tree_sitter_node(source, replacement, node_type, name, parent_class)
        path.write_text(edited, encoding="utf-8", newline="")
        return f"AST-edited {path.relative_to(self.workspace)} node {node_type}:{name}."

    def _replace_python_node(
        self,
        source: str,
        replacement: str,
        node_type: str,
        name: str,
        parent_class: str | None,
    ) -> str:
        ast.parse(replacement)
        tree = ast.parse(source)
        target = self._find_python_node(tree, node_type, name, parent_class)
        if target is None:
            raise ValueError(f"Node not found: {node_type}:{name}")
        if target.end_lineno is None:
            raise ValueError("Python AST node is missing end_lineno")
        lines = source.splitlines(keepends=True)
        start = target.lineno - 1
        end = target.end_lineno
        indent = _leading_whitespace(lines[start])
        replacement_lines = replacement.strip("\n").splitlines()
        normalized = "\n".join(_indent_line(line, indent) for line in replacement_lines) + "\n"
        lines[start:end] = [normalized]
        edited = "".join(lines)
        ast.parse(edited)
        return edited

    @staticmethod
    def _find_python_node(
        tree: ast.AST,
        node_type: str,
        name: str,
        parent_class: str | None,
    ) -> ast.AST | None:
        expected = {
            "function": ast.FunctionDef,
            "async_function": ast.AsyncFunctionDef,
            "class": ast.ClassDef,
        }[node_type]
        if parent_class:
            for node in ast.walk(tree):
                if isinstance(node, ast.ClassDef) and node.name == parent_class:
                    for child in node.body:
                        if isinstance(child, expected) and getattr(child, "name", None) == name:
                            return child
            return None
        matches = [
            node
            for node in ast.walk(tree)
            if isinstance(node, expected) and getattr(node, "name", None) == name
        ]
        if len(matches) != 1:
            raise ValueError(f"Expected exactly one {node_type}:{name}, found {len(matches)}")
        return matches[0]

    def _replace_tree_sitter_node(
        self,
        source: str,
        replacement: str,
        node_type: str,
        name: str,
        parent_class: str | None,
    ) -> str:
        parser = TreeSitterNodeLocator.for_source(source)
        span = parser.find_named_node(node_type=node_type, name=name, parent_class=parent_class)
        if span is None:
            raise ValueError(f"Node not found by tree-sitter: {node_type}:{name}")
        start_byte, end_byte = span
        edited = source.encode("utf-8")[:start_byte] + replacement.encode("utf-8") + source.encode("utf-8")[end_byte:]
        parser.validate(edited.decode("utf-8"))
        return edited.decode("utf-8")


class TreeSitterNodeLocator:
    def __init__(self, parser: Any, source: bytes) -> None:
        self.parser = parser
        self.source = source

    @classmethod
    def for_source(cls, source: str) -> "TreeSitterNodeLocator":
        try:
            from tree_sitter_language_pack import get_parser
        except ImportError as exc:
            raise RuntimeError(
                "Install tree-sitter and tree-sitter-language-pack for non-Python AST edits"
            ) from exc
        source_bytes = source.encode("utf-8")
        parser = get_parser("javascript")
        parser.parse(source_bytes)
        return cls(parser, source_bytes)

    def find_named_node(
        self,
        node_type: str,
        name: str,
        parent_class: str | None = None,
    ) -> tuple[int, int] | None:
        del parent_class
        tree = self.parser.parse(self.source)
        root = tree.root_node
        expected = {
            "function": {"function_declaration", "method_definition"},
            "async_function": {"function_declaration", "method_definition"},
            "class": {"class_declaration"},
        }[node_type]
        stack = [root]
        while stack:
            node = stack.pop()
            if node.type in expected and _tree_sitter_node_name(node) == name:
                return node.start_byte, node.end_byte
            stack.extend(node.children)
        return None

    def validate(self, source: str) -> None:
        tree = self.parser.parse(source.encode("utf-8"))
        if tree.root_node.has_error:
            raise ValueError("Replacement produced tree-sitter parse errors")


def _leading_whitespace(line: str) -> str:
    return line[: len(line) - len(line.lstrip())]


def _indent_line(line: str, indent: str) -> str:
    return indent + line if line.strip() else line


def _tree_sitter_node_name(node: Any) -> str | None:
    name_node = node.child_by_field_name("name")
    if name_node is None:
        return None
    return name_node.text.decode("utf-8")
