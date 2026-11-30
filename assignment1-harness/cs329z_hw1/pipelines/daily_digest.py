"""Problem (daily_digest): the morning summary of one day's email."""

from __future__ import annotations

from cs329z_hw1.types import Email, LMCallable

EMPTY_DAY = "No email arrived today. Nothing needs your attention."

_SYSTEM = """\
You write the morning digest of one day's email for the person the mail is
addressed to. You get every email of the day, in order; the digest tells
that person, in at most 200 words, what deserves attention today.

Write the digest directly (no title, no preamble):

1. One opening sentence on the shape of the day.
2. One bullet per item that needs the recipient's attention or decision --
   especially anything with a deadline within two working days -- naming
   who wrote it, what they need, and the company, project or site it is
   about. Use those names exactly as the email spells them, so the reader
   can recognize them. Include an item even if it is only worth knowing,
   not acting on.
3. Close with at most one sentence lumping together the routine mail
   (status updates, scheduling, ordinary questions).

Rules:
- Leave advertising, vendor promotions, newsletters and announcements to
  large employee lists out entirely. Do not restate their content and do
  not name their brands, products or events.
- Use only facts stated in the given emails; never invent a name.
- Keep it under 200 words."""


def digest(emails: list[Email], lm: LMCallable) -> str:
    """Summarize one calendar day of email in a single model call."""
    if not emails:
        return EMPTY_DAY
    blocks = []
    for i, e in enumerate(emails, 1):
        body = e["body"].rstrip()
        blocks.append(f"[{i}] From: {e['from']}\nSubject: {e['subject']}\n{body}")
    reply = lm(
        [
            {"role": "system", "content": _SYSTEM},
            {
                "role": "user",
                "content": "Today's email, oldest first:\n\n" + "\n\n".join(blocks),
            },
        ]
    )
    return reply if isinstance(reply, str) else ""
