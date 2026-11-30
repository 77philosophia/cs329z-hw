"""Problem (email_qa): answer a question from the email archive.

A small ReAct-style loop built on the plain ``lm()`` call: the model replies
with line commands SEARCH: / ANSWER: / NO_ANSWER; we run its searches (at
most ``HOP_BUDGET``) and feed back truncated emails. Replies that follow no
format get a reminder and a retry, so no model output can break the loop.
"""

from __future__ import annotations

import re
from typing import Callable

from cs329z_hw1.types import Email, LMCallable

HOP_BUDGET = 3
K = 8            # emails fetched per search
MAX_LM_CALLS = 8  # hard stop for a model that never follows the protocol
BODY_CHARS = 600  # per-email excerpt shown to the model

_SYSTEM = """\
You answer questions from a corporate email archive. Reply with exactly one
command line:

SEARCH: <keywords>    retrieve emails containing these keywords (3 searches max)
ANSWER: <text>        the final answer, in one short sentence
NO_ANSWER             the archive contains no answer

Pick keywords a relevant email would literally contain (names of people,
projects, places, companies), not a rephrased question. If the first results
are off, search again with different words. Answer only from the emails
shown to you, and quote names, dates and amounts exactly as they appear."""

_DIRECTIVE = re.compile(
    r"^(?:(SEARCH|ANSWER)[ \t]*:[ \t]*(.+)|NO_ANSWER[ \t]*)$", re.MULTILINE
)


def _parse(reply: str) -> tuple[str | None, str]:
    m = _DIRECTIVE.search(reply or "")
    if m is None:
        return None, ""
    if m.group(1) is None:  # the bare NO_ANSWER branch
        return "NO_ANSWER", ""
    return m.group(1), (m.group(2) or "").strip()


def _show(emails: list[Email]) -> str:
    if not emails:
        return "No emails matched that search."
    blocks = []
    for e in emails:
        body = (e.get("body") or "").strip()
        if len(body) > BODY_CHARS:
            body = body[:BODY_CHARS] + " ..."
        subject = e.get("subject") or "(no subject)"
        blocks.append(f"[{e['id']}] From: {e.get('from')}  Subject: {subject}\n{body}")
    return "\n\n".join(blocks)


def answer_question(
    question: str,
    search: Callable[[str, int], list[Email]],
    lm: LMCallable,
) -> dict:
    support: list[str] = []
    searches = 0
    answer: str | None = None
    messages = [
        {"role": "system", "content": _SYSTEM},
        {"role": "user", "content": f"Question: {question}"},
    ]
    for _ in range(MAX_LM_CALLS):
        reply = lm(messages)
        reply = reply if isinstance(reply, str) else str(reply or "")
        messages.append({"role": "assistant", "content": reply})
        kind, arg = _parse(reply)
        if kind == "ANSWER":
            answer = arg or None
            break
        if kind == "NO_ANSWER":
            break
        if kind == "SEARCH" and arg and searches < HOP_BUDGET:
            searches += 1
            emails = search(arg, K)
            for e in emails:
                if e["id"] not in support:
                    support.append(e["id"])
            note = _show(emails)
            if searches == HOP_BUDGET:
                note += "\n\n(That was your last search: reply ANSWER: <text> or NO_ANSWER.)"
            messages.append({"role": "user", "content": note})
            continue
        if kind == "SEARCH":
            hint = "The 3 searches are used up. Reply ANSWER: <text> or NO_ANSWER."
        else:
            hint = (
                "Unrecognized reply. Reply with one command line: "
                "SEARCH: <keywords>, ANSWER: <text>, or NO_ANSWER."
            )
        messages.append({"role": "user", "content": hint})
    return {"answer": answer, "support": support}
