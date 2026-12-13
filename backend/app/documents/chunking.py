"""Deterministic page-aware text chunks; no extraction or persistence is performed."""
from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class PageChunk:
    page: int
    text: str
    start: int
    end: int


def chunk_pages(pages: Iterable[str], *, max_chars: int, overlap_chars: int = 0) -> list[PageChunk]:
    """Split each page separately, retaining offsets into the original page text.

    Page numbers are one-based. Whitespace-only chunks are omitted, and callers
    choose limits based on the eventual embedding model's tokenizer and policy.
    """
    if isinstance(max_chars, bool) or not isinstance(max_chars, int) or max_chars < 1:
        raise ValueError('max_chars must be a positive integer')
    if isinstance(overlap_chars, bool) or not isinstance(overlap_chars, int) or not 0 <= overlap_chars < max_chars:
        raise ValueError('overlap_chars must be an integer smaller than max_chars')
    chunks = []
    for page_number, page in enumerate(pages, start=1):
        if not isinstance(page, str):
            raise TypeError('each page must be text')
        start = 0
        while start < len(page):
            end = min(start + max_chars, len(page))
            text = page[start:end]
            if text.strip():
                chunks.append(PageChunk(page=page_number, text=text, start=start, end=end))
            if end == len(page):
                break
            start = end - overlap_chars
    return chunks
