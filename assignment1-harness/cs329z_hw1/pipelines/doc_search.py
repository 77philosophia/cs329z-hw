"""Problem (search_docs): BM25 over the company documents, plus bounded reading.

``DocIndex`` wraps a BM25 index over the document texts and keeps the
character span of every token, so a snippet can quote the raw text around
the first query hit. ``read`` returns consecutive windows of at most
WINDOW_MAX_TOKENS tokens; reading again from ``end_line + 1`` continues
without a gap and the last window ends at the document's last line.
"""

from __future__ import annotations

import re

from cs329z_hw1.pipelines.bm25 import BM25Index
from cs329z_hw1.tokenizer import tokenize
from cs329z_hw1.tokens import count_tokens
from cs329z_hw1.types import DocWindow, SearchResult

SNIPPET_MAX_TOKENS = 150  # count_tokens(snippet) must stay under this
SNIPPET_TARGET_TOKENS = 60  # target size, well under the cap
WINDOW_MAX_TOKENS = 1500  # count_tokens(window["text"]) must stay under this

_SPAN = re.compile(r"[a-z0-9]+")


class DocIndex:
    """Opaque to the tests beyond run_search_docs / run_read_doc."""

    def __init__(self, docs: list[dict]) -> None:
        self.docs = docs
        self.by_id = {d["doc_id"]: d for d in docs}
        self.bm25 = BM25Index([d["text"] for d in docs])
        # char span of every token, aligned with tokenize(text)
        self.spans = {
            d["doc_id"]: [m.span() for m in _SPAN.finditer(d["text"].lower())]
            for d in docs
        }

    def search(self, query: str, k: int = 5) -> list[SearchResult]:
        hits = self.bm25.search(query, max(int(k), 0))
        terms = set(tokenize(query))
        results: list[SearchResult] = []
        for pos, _score in hits:
            doc = self.docs[pos]
            results.append(
                SearchResult(
                    doc_id=doc["doc_id"],
                    title=doc["title"],
                    snippet=self._snippet(doc, terms),
                )
            )
        return results

    def _snippet(self, doc: dict, terms: set[str]) -> str:
        text = doc["text"]
        tokens = tokenize(text)
        hit = next((i for i, t in enumerate(tokens) if t in terms), 0)
        first = max(0, hit - SNIPPET_TARGET_TOKENS // 2)
        last = min(len(tokens), first + SNIPPET_TARGET_TOKENS)
        start, end = self.spans[doc["doc_id"]][first][0], self.spans[doc["doc_id"]][last - 1][1]
        snippet = text[start:end]
        if len(snippet) > SNIPPET_MAX_TOKENS * 4:
            snippet = snippet[: SNIPPET_MAX_TOKENS * 4].rstrip()
        return snippet.strip()

    def read(self, doc_id: str, start_line: int = 1) -> DocWindow:
        doc = self.by_id.get(doc_id)
        if doc is None:
            raise LookupError(f"unknown document: {doc_id!r}")
        lines = doc["text"].splitlines()
        total = len(lines)
        if start_line < 1 or start_line > total:
            raise ValueError(f"start_line must be in 1..{total}, got {start_line}")
        end = start_line
        while end < total:
            if count_tokens("\n".join(lines[start_line - 1 : end + 1])) > WINDOW_MAX_TOKENS:
                break
            end += 1
        return DocWindow(
            doc_id=doc_id,
            start_line=start_line,
            end_line=end,
            total_lines=total,
            text="\n".join(lines[start_line - 1 : end]),
        )
