"""Document ingestion pipeline: PDF/DOCX/TXT/Image extraction, OCR fallback, classification, and chunking."""
import io
import logging
import re
from typing import Any, Dict, List, Tuple

from docx import Document as DocxDocument
import fitz  # PyMuPDF
from langchain_text_splitters import RecursiveCharacterTextSplitter
from PIL import Image
import pytesseract

from app.core.security import sanitize_prompt_text

logger = logging.getLogger("contractiq.docproc")


def clean_text(raw: str) -> str:
    if not raw:
        return ""
    text = raw.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _ocr_pil_image(img: Image.Image) -> str:
    try:
        return pytesseract.image_to_string(img)
    except Exception as exc:
        logger.warning("Tesseract OCR unavailable or failed: %s", exc)
        return ""


def extract_pages_from_bytes(file_ext: str, content: bytes) -> Tuple[List[Dict[str, Any]], bool]:
    """Extract text page-by-page with OCR fallback for scanned PDFs and images."""
    ext = file_ext.lower().lstrip(".")
    pages: List[Dict[str, Any]] = []
    ocr_used = False

    if ext == "pdf":
        doc = fitz.open(stream=content, filetype="pdf")
        for idx, page in enumerate(doc, start=1):
            text = clean_text(page.get_text("text") or "")
            if len(text) < 25:
                # Fallback to OCR on scanned page
                pix = page.get_pixmap(dpi=200)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_text = clean_text(_ocr_pil_image(img))
                if ocr_text:
                    text = ocr_text
                    ocr_used = True
            pages.append({"page_number": idx, "text": text})
        doc.close()

    elif ext == "docx":
        docx_file = DocxDocument(io.BytesIO(content))
        parts: List[str] = []
        for para in docx_file.paragraphs:
            if para.text.strip():
                parts.append(para.text.strip())
        for table in docx_file.tables:
            for row in table.rows:
                row_vals = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_vals:
                    parts.append(" | ".join(row_vals))
        full_text = clean_text("\n".join(parts))
        pages.append({"page_number": 1, "text": full_text})

    elif ext in {"png", "jpg", "jpeg"}:
        img = Image.open(io.BytesIO(content))
        ocr_text = clean_text(_ocr_pil_image(img))
        ocr_used = True
        pages.append({"page_number": 1, "text": ocr_text})

    else:  # txt
        try:
            decoded = content.decode("utf-8")
        except UnicodeDecodeError:
            decoded = content.decode("latin-1", errors="ignore")
        pages.append({"page_number": 1, "text": clean_text(decoded)})

    return pages, ocr_used


def classify_document(text: str, filename: str = "") -> str:
    """Classify uploaded business document into contract, invoice, purchase_order, receipt, or other."""
    lower = f"{filename}\n{text[:4000]}".lower()
    invoice_signals = ["invoice", "bill to", "amount due", "subtotal", "tax rate", "invoice number", "inv-"]
    po_signals = ["purchase order", "po number", "p.o.", "ship to", "delivery date"]
    contract_signals = [
        "master services agreement",
        "agreement",
        "this contract",
        "governing law",
        "indemnification",
        "termination",
        "confidentiality",
        "effective date",
        "whereas",
        "limitation of liability",
    ]
    receipt_signals = ["receipt", "cashier", "pos", "change due"]

    scores = {
        "invoice": sum(1 for k in invoice_signals if k in lower),
        "purchase_order": sum(1 for k in po_signals if k in lower),
        "contract": sum(1 for k in contract_signals if k in lower),
        "receipt": sum(1 for k in receipt_signals if k in lower),
    }
    best_cat, best_score = max(scores.items(), key=lambda x: x[1])
    return best_cat if best_score > 0 else "contract"


def chunk_document_pages(
    pages: List[Dict[str, Any]],
    chunk_size: int = 800,
    chunk_overlap: int = 120,
) -> Tuple[List[Dict[str, Any]], bool]:
    """Sanitize untrusted text against prompt injection and split into page-aware semantic chunks."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks: List[Dict[str, Any]] = []
    injection_flagged = False
    chunk_idx = 0

    for page in pages:
        page_num = page["page_number"]
        sanitized = sanitize_prompt_text(page["text"])
        if sanitized["injection_detected"]:
            injection_flagged = True
        page_text = sanitized["clean_text"]
        if not page_text:
            continue
        for piece in splitter.split_text(page_text):
            chunks.append(
                {
                    "chunk_index": chunk_idx,
                    "page_number": page_num,
                    "text": piece,
                }
            )
            chunk_idx += 1

    return chunks, injection_flagged
