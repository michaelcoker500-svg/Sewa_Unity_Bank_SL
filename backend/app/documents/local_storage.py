import io
import re
from pathlib import Path
from app.core.config import settings
from app.documents.chunking import chunk_pages

def storage_path(key):
    if not re.fullmatch(r'[0-9a-f-]{36}\.bin', key): raise ValueError('Invalid storage identifier.')
    root = Path(settings.documents_path).resolve()
    root.mkdir(parents=True, exist_ok=True)
    path = (root / key).resolve()
    if not path.is_relative_to(root): raise ValueError('Invalid storage path.')
    return path

def extract(data, filename):
    # Compatibility adapter; new persistence uses rich extraction metadata.
    from app.documents.processing import extract_document
    result = extract_document(data, filename)
    return result.chunks, result.status
