"""Problem (bm25): inverted index + Okapi BM25 with Lucene's IDF.

    score(q, d) = sum over distinct terms t of q of
        idf(t) * tf(t, d) * (k1 + 1) / (tf(t, d) + k1 * (1 - b + b * |d| / avgdl))
    idf(t) = ln((N - df + 0.5) / (df + 0.5) + 1)        (Lucene, always > 0)
"""

from __future__ import annotations

from collections import Counter, defaultdict

import numpy as np

from cs329z_hw1.tokenizer import tokenize

K1 = 1.5
B = 0.75


class BM25Index:
    """Opaque to the tests; ``run_bm25_search`` is its only consumer.

    The postings map each term to (doc_ids, tfs) arrays sorted by doc_id, so
    a search touches only the entries of the query's terms.
    """

    def __init__(self, docs: list[str]) -> None:
        self.n_docs = len(docs)
        doc_len = np.zeros(self.n_docs, dtype=np.float64)
        pairs: dict[str, list[tuple[int, int]]] = defaultdict(list)
        for doc_id, doc in enumerate(docs):
            tokens = tokenize(doc)
            doc_len[doc_id] = len(tokens)  # a token-less doc still counts in N and avgdl
            for term, tf in Counter(tokens).items():
                pairs[term].append((doc_id, tf))
        self.doc_len = doc_len
        self.avgdl = float(doc_len.sum() / self.n_docs) if self.n_docs else 0.0
        self.postings: dict[str, tuple[np.ndarray, np.ndarray]] = {
            term: (np.array([p[0] for p in ps], dtype=np.int32),
                   np.array([p[1] for p in ps], dtype=np.float64))
            for term, ps in pairs.items()
        }

    def search(self, query: str, k: int) -> list[tuple[int, float]]:
        terms = set(tokenize(query))  # a term repeated in the query counts once
        if not terms or not self.postings:
            return []
        scores = np.zeros(self.n_docs, dtype=np.float64)
        for term in terms:
            entry = self.postings.get(term)
            if entry is None:
                continue
            doc_ids, tfs = entry
            df = len(doc_ids)
            idf = np.log((self.n_docs - df + 0.5) / (df + 0.5) + 1.0)
            denom = tfs + K1 * (1.0 - B + B * self.doc_len[doc_ids] / self.avgdl)
            scores[doc_ids] += idf * tfs * (K1 + 1.0) / denom
        matched = np.flatnonzero(scores)  # ascending doc_id
        if matched.size == 0:
            return []
        # Stable sort on descending score keeps the lower doc_id first on ties.
        order = np.argsort(-scores[matched], kind="stable")
        return [(int(d), float(scores[d])) for d in matched[order][: max(k, 0)]]
