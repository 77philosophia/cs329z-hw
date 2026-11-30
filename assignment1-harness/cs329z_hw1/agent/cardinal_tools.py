"""The Cardinal toolset: implementations for the ten tools fixed in
``cs329z_hw1.cardinal``.

Heavy resources (the BM25 index over the email archive, the document index)
are built lazily on the first tool call, so creating a session with
``tools=None`` never reads the archive. Every model call a tool makes
(email_qa's search loop, the daily digest) goes to the session's auxiliary
model, never to the agent's own model.
"""

from __future__ import annotations

import threading

from cs329z_hw1 import data, sandbox
from cs329z_hw1.cardinal import cardinal_spec
from cs329z_hw1.pipelines.bm25 import BM25Index
from cs329z_hw1.pipelines.doc_search import DocIndex
from cs329z_hw1.pipelines.email_qa import answer_question as _email_qa
from cs329z_hw1.types import AgentConfig, ToolSpec

BODY_CHARS = 500

_doc_index_lock = threading.Lock()
_doc_index_cache: DocIndex | None = None


def _doc_index() -> DocIndex:
    """One document index per process, shared by search_docs and read_doc."""
    global _doc_index_cache
    with _doc_index_lock:
        if _doc_index_cache is None:
            _doc_index_cache = DocIndex(data.load_docs())
        return _doc_index_cache


class Memory:
    """Facts stored as one JSONL file under ``AgentConfig.memory_dir``."""

    def __init__(self, memory_dir) -> None:
        self.path = memory_dir / "facts.jsonl"
        memory_dir.mkdir(parents=True, exist_ok=True)

    def add(self, fact: str) -> str:
        fact = fact.strip()
        if not fact:
            return "Nothing to store: the fact was empty."
        with self.path.open("a", encoding="utf-8") as f:
            f.write(fact.replace("\n", " ") + "\n")
        return f"Stored: {fact}"

    def search(self, query: str) -> str:
        if not self.path.exists():
            return "Nothing is stored in memory yet."
        facts = [
            line.strip()
            for line in self.path.read_text(encoding="utf-8", errors="replace").splitlines()
            if line.strip()
        ]
        if not facts:
            return "Nothing is stored in memory yet."
        terms = set(query.lower().split())
        scored = []
        for fact in facts:
            words = set(fact.lower().split())
            score = len(terms & words)
            scored.append((score, fact))
        scored.sort(key=lambda p: -p[0])
        hits = [fact for score, fact in scored if score > 0]
        if not hits:
            shown = "\n".join(f"- {f}" for f in scored[:5])
            return f"Nothing matches {query!r}. Everything stored:\n{shown}"
        return "\n".join(f"- {f}" for f in hits[:10])


class CardinalState:
    """Lazily built resources and the config the tools close over."""

    def __init__(self, config: AgentConfig, aux_lm) -> None:
        self.config = config
        self.aux_lm = aux_lm
        self.memory = Memory(config.memory_dir) if config.memory_dir is not None else None
        self._email_index: BM25Index | None = None
        self._emails: list[dict] | None = None

    def emails(self) -> list[dict]:
        if self._emails is None:
            self._emails = data.load_emails()
        return self._emails

    def email_index(self) -> BM25Index:
        if self._email_index is None:
            self._email_index = BM25Index([data.email_text(e) for e in self.emails()])
        return self._email_index


def _format_email(e: dict, body_chars: int = BODY_CHARS) -> str:
    body = (e.get("body") or "").strip()
    if len(body) > body_chars:
        body = body[:body_chars] + " ..."
    subject = e.get("subject") or "(no subject)"
    return f"[{e['id']}] From: {e.get('from')}  Subject: {subject}\n{body}"


def make_cardinal_tools(state: CardinalState) -> list[ToolSpec]:
    """Build the ten Cardinal ToolSpecs with their implementations."""

    def search_emails(query: str, k: int = 5) -> str:
        hits = state.email_index().search(query, max(int(k), 0))
        emails = [state.emails()[pos] for pos, _ in hits]
        if not emails:
            return "No emails matched that search."
        return "\n\n".join(_format_email(e) for e in emails)

    def read_email(email_id: str) -> str:
        for e in state.emails():
            if e["id"] == email_id:
                to = ", ".join(e.get("to") or [])
                return (
                    f"[{e['id']}] From: {e.get('from')}  To: {to}\n"
                    f"Date: {e.get('date')}  Subject: {e.get('subject')}\n\n"
                    f"{e.get('body', '').strip()}"
                )
        raise LookupError(f"No email with id {email_id!r}. Use search_emails to find ids.")

    def email_qa(question: str) -> str:
        index = state.email_index()
        emails = state.emails()

        def search(query: str, k: int) -> list[dict]:
            return [emails[pos] for pos, _ in index.search(query, k)]

        result = _email_qa(question, search, state.aux_lm)
        answer = result.get("answer")
        support = ", ".join(result.get("support") or [])
        if not answer:
            return f"No answer was found in the email archive for: {question}"
        return f"Answer: {answer}\nSupporting emails: {support}"

    def daily_digest(date: str) -> str:
        from cs329z_hw1.pipelines.daily_digest import digest

        return digest(data.emails_on(date), state.aux_lm)

    def search_docs(query: str, k: int = 5) -> str:
        results = _doc_index().search(query, max(int(k), 0))
        if not results:
            return "No documents matched that search."
        return "\n\n".join(f"[{r['doc_id']}] {r['title']}\n{r['snippet']}" for r in results)

    def read_doc(doc_id: str, start_line: int = 1) -> str:
        window = _doc_index().read(doc_id, int(start_line))
        return (
            f"[{window['doc_id']}] lines {window['start_line']}-{window['end_line']} "
            f"of {window['total_lines']}\n{window['text']}"
        )

    def run_terminal(cmd: str) -> str:
        result = sandbox.run_terminal(
            cmd, workspace=state.config.workspace, timeout=state.config.terminal_timeout
        )
        report = (
            f"exit code: {result.exit_code}\nstdout:\n{result.stdout}\nstderr:\n{result.stderr}"
        )
        if result.rejected:
            raise RuntimeError(f"The sandbox rejected the command. {result.reason}")
        if result.timed_out:
            raise RuntimeError(
                f"The command timed out and was killed. {result.reason}\n{report}"
            )
        if result.exit_code != 0:
            raise RuntimeError(f"The command failed. {report}")
        return report

    def remember(fact: str) -> str:
        if state.memory is None:
            raise RuntimeError("No memory directory is configured for this session.")
        return state.memory.add(fact)

    def recall(query: str) -> str:
        if state.memory is None:
            raise RuntimeError("No memory directory is configured for this session.")
        return state.memory.search(query)

    def ask_user(question: str) -> str:
        if state.config.user is None:
            raise RuntimeError("No user is connected to this session.")
        return state.config.user.ask(question)

    return [
        cardinal_spec(
            "search_emails",
            "Search the corporate email archive (26,278 emails, June-August 2001) "
            "for the most relevant emails: id, sender, subject and a body excerpt. "
            "Use keywords a relevant email would literally contain: names of people, "
            "projects, companies, places.",
            search_emails,
        ),
        cardinal_spec(
            "read_email",
            "Read one full email by its id (from search_emails or email_qa): sender, "
            "recipients, date, subject and the complete body.",
            read_email,
        ),
        cardinal_spec(
            "email_qa",
            "Answer a question from the email archive with a small multi-step search. "
            "Use it when the answer is stated somewhere in the emails; it returns the "
            "answer and the ids of the supporting emails.",
            email_qa,
        ),
        cardinal_spec(
            "daily_digest",
            "Summarize every email sent on one UTC calendar day (date as YYYY-MM-DD) "
            "into a short morning digest, flagging what is urgent.",
            daily_digest,
        ),
        cardinal_spec(
            "search_docs",
            "Search the company documents (HR policies, IT policy, expense policy, "
            "product specs, org chart, project briefs). Returns matching documents "
            "with a short excerpt. Use it for policy and specification questions.",
            search_docs,
        ),
        cardinal_spec(
            "read_doc",
            "Read a bounded window of one document by doc_id, starting at start_line "
            "(1-based). To continue reading, call again with start_line = end_line + 1.",
            read_doc,
        ),
        cardinal_spec(
            "run_terminal",
            "Run one shell command in a sandboxed workspace that contains emails.jsonl "
            "and docs/. Only a small allowlist of programs is available (grep, awk, "
            "sed, cat, sort, python3, ...); no network. Returns stdout, stderr and the "
            "exit code. Changes state only inside the workspace.",
            run_terminal,
        ),
        cardinal_spec(
            "remember",
            "Store one durable fact (a preference, a name, a code, a decision) so that "
            "later conversations can recall it.",
            remember,
        ),
        cardinal_spec(
            "recall",
            "Search the facts stored by earlier conversations. Recall first when a "
            "question may depend on something the user told you before.",
            recall,
        ),
        cardinal_spec(
            "ask_user",
            "Ask the human user one question and return their answer. Use it when "
            "information you need is missing and cannot be found in emails or documents.",
            ask_user,
        ),
    ]


def auxiliary_tools(state: CardinalState, explicit: list[ToolSpec]) -> list[ToolSpec]:
    """ask_user / remember / recall, added to any session that can use them."""
    names = {t.name for t in explicit}
    wanted: list[str] = []
    if state.config.user is not None:
        wanted.append("ask_user")
    if state.memory is not None:
        wanted += ["remember", "recall"]
    by_name = {t.name: t for t in make_cardinal_tools(state)}
    return [by_name[n] for n in wanted if n not in names]
