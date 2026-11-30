"""Problem (priority): label one email urgent / normal / ignore for its recipient."""

from __future__ import annotations

import re

from cs329z_hw1.types import Email, LMCallable

# 第一个整词匹配的标签即答案；大小写不敏感。测试要求"无任何标签词 -> unknown"。
_LABEL_RE = re.compile(r"\b(urgent|normal|ignore)\b", re.IGNORECASE)

_SYSTEM = """\
You triage email for the person it is addressed to (the To line), as of the
date the email was sent. The question is what that person should do with the
message, not how important the topic is to the company.

Reply with exactly one label on the first line -- urgent, normal, or ignore
-- then a one-sentence reason on the second line.

urgent: the recipient has to act or decide soon. Two things must both be
true: (1) the email asks the recipient to do something, or reports a live
problem the recipient is responsible for (an outage, a failed payment, a
customer or manager escalating an issue); (2) there is time pressure: the
action is needed the same day, the next working day, or by a stated deadline
no more than two working days (Monday to Friday, counted from the email's
date) away.

normal: legitimate work or personal mail that was written for this recipient
or for a small working group, with no deadline in the next two working days.
This covers status updates and FYIs, ordinary questions, documents sent for
review without a near deadline, meeting scheduling for later dates, replies
in an ongoing discussion, and personal notes from friends or family.

ignore: mail the recipient can leave unread at no cost: advertising and spam
from vendors, newsletters and news digests, announcements sent to large
employee lists (events, training offerings, facilities notices), and
automated notifications that do not require the recipient to do anything.

Deciding between two labels:
- The wording does not decide the label. An email with "URGENT" in the
  subject that asks nothing of the recipient is not urgent. A calm email
  that says "I need your signature by 3:00 PM today" is urgent.
- A request with a deadline more than two working days away, or with no
  deadline, is normal.
- Mass mailings and advertising are ignore even when they use words such as
  "act now" or "important", because nothing is asked of this recipient in
  particular.
- An automated notice that asks this specific recipient to act (for example,
  an expense report waiting for their approval) is normal, or urgent if it
  states a deadline within two working days.
- A short personal or social message from someone the recipient knows is
  normal, not ignore."""


def classify(email: Email, lm: LMCallable) -> dict:
    """Call the model once on the email and parse its reply."""
    header = (
        f"From: {email['from']}\n"
        f"To: {', '.join(email['to'])}\n"
        f"Date: {email['date']}\n"
        f"Subject: {email['subject']}\n\n"
    )
    reply = lm(
        [
            {"role": "system", "content": _SYSTEM},
            {"role": "user", "content": header + email["body"]},
        ]
    )
    return parse_reply(reply if isinstance(reply, str) else "")


def parse_reply(reply: str) -> dict:
    """从任意模型回复中提取标签；不抛异常，reason 恒为非空字符串。"""
    match = _LABEL_RE.search(reply)
    if match is None:
        stripped = reply.strip()
        return {
            "category": "unknown",
            "reason": stripped if stripped else "the reply stated no label",
        }
    return {"category": match.group(1).lower(), "reason": reply.strip() or match.group(1).lower()}
