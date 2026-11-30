"""Problem (tool_protocol): the text format for tool calls on top of lm().

One call inside a reply looks like:

    {any prose}

    <tool_call>
    {"name": "tool_name", "args": {"param": "value"}}
    </tool_call>

``format_tool_call`` renders this, ``parse_response`` reads it back. The
args payload is a single JSON object, so JSON types survive the round trip.

A "<" inside the JSON payload is rendered as the escape ``\\u003c`` (which
json.loads decodes back to "<"), so an argument that quotes a call in our
own format cannot close the block early. The parser additionally extends
the body to the next closing marker when the first candidate is not valid
JSON, which covers a model that writes the markers literally in an argument.
"""

from __future__ import annotations

import json
import re

from cs329z_hw1.types import ParsedResponse, ToolCall

_OPEN = re.compile(r"<tool_call\s*>")
_CLOSE = re.compile(r"</tool_call\s*>")

_HOWTO = """\
# Tool calling

To use a tool, end your reply with one call in exactly this format:

<tool_call>
{"name": "tool_name", "args": {"param1": "value1"}}
</tool_call>

Rules:
- At most one call per reply, on its own lines; any prose goes before it.
- "args" is a JSON object that must satisfy the tool's parameters schema
  given with each tool below: use exactly the listed property names and
  JSON types (numbers unquoted, e.g. 17 not "17"), include every required
  property, and add no extra properties.
- When a property has an "enum", use exactly one of the listed values.
- To pass text through exactly (file paths, quotes, JSON snippets), escape
  it the way JSON requires: a Windows path C:\\Users\\dana\\notes.txt, a
  quote \\", a newline \\n.
- A reply with no call is a plain answer to the user."""


def render_tools(schemas: list[dict]) -> str:
    parts = [_HOWTO]
    for s in schemas:
        parts.append(
            f"\n## {s['name']}\n{s['description']}\n"
            f"Parameters (JSON Schema): {json.dumps(s['parameters'], ensure_ascii=False)}"
        )
    return "\n".join(parts)


def format_tool_call(text: str, call: ToolCall) -> str:
    payload = json.dumps({"name": call.name, "args": call.args}, ensure_ascii=False)
    payload = payload.replace("<", "\\u003c")
    return f"{text}\n\n<tool_call>\n{payload}\n</tool_call>"


def parse_response(text: str) -> ParsedResponse:
    reply = text if isinstance(text, str) else str(text or "")
    if _OPEN.search(reply) is None:
        return ParsedResponse(text=reply.strip())
    blocks: list[tuple[int, int, object]] = []
    malformed = False
    pos = 0
    while True:
        m = _OPEN.search(reply, pos)
        if m is None:
            break
        body_start = m.end()
        end = None
        close_from = body_start
        while True:
            close = _CLOSE.search(reply, close_from)
            if close is None:
                break
            try:
                obj = json.loads(reply[body_start : close.start()])
                end = close.end()
                break
            except Exception:  # the body ended inside a quoted "</tool_call>": extend
                close_from = close.end()
        if end is None:  # an opening marker whose call never completes
            malformed = True
            break
        blocks.append((m.start(), end, obj))
        pos = end
    if malformed:
        return ParsedResponse(text="", error="malformed or cut-off tool call")
    if len(blocks) >= 2:
        return ParsedResponse(text="", error="the reply contains more than one tool call")
    if not blocks:
        return ParsedResponse(text=reply.strip())
    start, end, obj = blocks[0]
    if not isinstance(obj, dict) or not isinstance(obj.get("name"), str):
        return ParsedResponse(
            text="", error="a tool call must be a JSON object with a string 'name'"
        )
    args = obj.get("args", {})
    if not isinstance(args, dict):
        return ParsedResponse(text="", error="tool call 'args' must be a JSON object")
    return ParsedResponse(
        text=(reply[:start] + reply[end:]).strip(),
        tool_call=ToolCall(name=obj["name"], args=args),
    )
