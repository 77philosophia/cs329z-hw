"""Problem (tool_registry): name lookup, JSON Schema validation, execution.

``validate`` and ``execute`` share one rejection path (unknown name, then
schema check) so that they always agree on what they reject. Schemas are
checked by a small hand-written validator covering the keywords the tools
use: type, required, properties, additionalProperties, enum, minimum,
maximum.
"""

from __future__ import annotations

from typing import Any, Optional

from cs329z_hw1.types import ToolResult, ToolSpec


def _check_value(name: str, value: Any, spec: dict) -> Optional[str]:
    t = spec.get("type")
    # bool is an int subclass; in JSON, true/false is not a number.
    if t == "string":
        if not isinstance(value, str):
            return f"{name} must be a string, got {type(value).__name__}"
    elif t == "number":
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return f"{name} must be a number, got {type(value).__name__}"
    elif t == "integer":
        if isinstance(value, bool) or not isinstance(value, int):
            return f"{name} must be an integer, got {type(value).__name__}"
    elif t == "boolean":
        if not isinstance(value, bool):
            return f"{name} must be a boolean, got {type(value).__name__}"
    elif t == "null":
        if value is not None:
            return f"{name} must be null"
    elif t == "array":
        if not isinstance(value, list):
            return f"{name} must be an array, got {type(value).__name__}"
    elif t == "object":
        if not isinstance(value, dict):
            return f"{name} must be an object, got {type(value).__name__}"
    enum = spec.get("enum")
    if enum is not None and value not in enum:
        return f"{name} must be one of {enum!r}, got {value!r}"
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if "minimum" in spec and value < spec["minimum"]:
            return f"{name} must be >= {spec['minimum']}, got {value}"
        if "maximum" in spec and value > spec["maximum"]:
            return f"{name} must be <= {spec['maximum']}, got {value}"
    return None


def _args_error(schema: dict, args: Any) -> Optional[str]:
    """None when ``args`` passes ``schema``; otherwise a human-readable reason."""
    if not isinstance(args, dict):
        return f"arguments must be a JSON object, got {type(args).__name__}"
    if schema.get("type") != "object":
        return None
    props = schema.get("properties", {})
    required = schema.get("required", [])
    missing = [k for k in required if k not in args]
    if missing:
        return f"missing required argument(s): {', '.join(missing)}"
    extra = [k for k in args if k not in props]
    if extra and schema.get("additionalProperties") is False:
        return f"unexpected argument(s): {', '.join(extra)}"
    for key, value in args.items():
        if key in props:
            err = _check_value(key, value, props[key])
            if err:
                return err
    return None


class ToolRegistry:
    """Opaque to the tests beyond schemas()/validate()/execute()."""

    def __init__(self, tools: list[ToolSpec]) -> None:
        self._tools: dict[str, ToolSpec] = {t.name: t for t in tools}

    def schemas(self) -> list[dict]:
        return [
            {
                "name": t.name,
                "description": t.description,
                "parameters": t.parameters,
            }
            for t in self._tools.values()
        ]

    def spec(self, name: str) -> Optional[ToolSpec]:
        return self._tools.get(name)

    def _rejection(self, name: str, args: Any) -> Optional[ToolResult]:
        spec = self._tools.get(name)
        if spec is None:
            return ToolResult("unknown_tool", f"Unknown tool: {name!r}.")
        err = _args_error(spec.parameters, args)
        if err:
            return ToolResult("invalid_args", f"Invalid arguments for {name!r}: {err}")
        return None

    def validate(self, name: str, args: dict) -> Optional[ToolResult]:
        return self._rejection(name, args)

    def execute(self, name: str, args: dict) -> ToolResult:
        rejected = self._rejection(name, args)
        if rejected is not None:
            return rejected
        spec = self._tools[name]
        try:
            result = spec.fn(**args)
        except Exception as exc:
            return ToolResult("tool_error", f"Tool {name!r} failed: {exc}")
        return ToolResult("ok", str(result))
