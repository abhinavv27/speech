from __future__ import annotations

from io import BytesIO
from typing import Literal

import fitz
import pytesseract
from PIL import Image
from pptx import Presentation
from pptx.enum.shapes import PP_PLACEHOLDER


BlockKind = Literal["heading", "paragraph", "list_item", "notice"]


def _block(kind: BlockKind, text: str, location: str) -> dict[str, str]:
    return {"type": kind, "text": text.strip(), "location": location}


def parse_pdf(contents: bytes) -> tuple[list[dict[str, str]], list[str]]:
    blocks: list[dict[str, str]] = []
    warnings: list[str] = []
    with fitz.open(stream=contents, filetype="pdf") as document:
        if len(document) > 200:
            raise ValueError("This PDF is over the 200-page limit for this prototype.")
        for page_number, page in enumerate(document, start=1):
            page_has_text = False
            page_dict = page.get_text("dict", sort=True)
            for item in page_dict.get("blocks", []):
                if item.get("type") != 0:
                    continue
                lines: list[str] = []
                sizes: list[float] = []
                bold = False
                for line in item.get("lines", []):
                    line_text = "".join(span.get("text", "") for span in line.get("spans", [])).strip()
                    if line_text:
                        lines.append(line_text)
                    for span in line.get("spans", []):
                        sizes.append(float(span.get("size", 0)))
                        bold = bold or bool(int(span.get("flags", 0)) & 16)
                text = "\n".join(lines).strip()
                if not text:
                    continue
                page_has_text = True
                average_size = sum(sizes) / len(sizes) if sizes else 0
                is_heading = len(text) <= 140 and (average_size >= 17 or (bold and len(text) <= 90))
                blocks.append(_block("heading" if is_heading else "paragraph", text, f"Page {page_number}"))
            if not page_has_text:
                try:
                    pixmap = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                    image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
                    text = pytesseract.image_to_string(image, lang="eng+hin", timeout=20).strip()
                    if text:
                        blocks.append(_block("paragraph", text, f"Page {page_number} · OCR"))
                        warnings.append(f"Page {page_number} was read with local OCR. Review the extracted text for recognition errors.")
                    else:
                        warnings.append(f"Page {page_number} contains no selectable text and local OCR found no text.")
                except Exception:
                    warnings.append(f"Page {page_number} contains no selectable text. Install Tesseract OCR with English and Hindi language data to enable local OCR.")
    if not blocks:
        warnings.append("No readable text was extracted from this PDF.")
    return blocks, warnings


def parse_pptx(contents: bytes) -> tuple[list[dict[str, str]], list[str]]:
    blocks: list[dict[str, str]] = []
    warnings: list[str] = []
    presentation = Presentation(BytesIO(contents))
    if len(presentation.slides) > 500:
        raise ValueError("This presentation is over the 500-slide limit for this prototype.")
    for slide_number, slide in enumerate(presentation.slides, start=1):
        location = f"Slide {slide_number}"
        title_shape = slide.shapes.title
        title_text = title_shape.text.strip() if title_shape and title_shape.has_text_frame else ""
        if title_text:
            blocks.append(_block("heading", title_text, location))
        count_before = len(blocks)
        for shape in slide.shapes:
            if not shape.has_text_frame or shape is title_shape:
                continue
            for paragraph in shape.text_frame.paragraphs:
                text = "".join(run.text for run in paragraph.runs).strip() or paragraph.text.strip()
                if not text:
                    continue
                is_list = paragraph.level > 0 or (
                    shape.is_placeholder
                    and shape.placeholder_format.type == PP_PLACEHOLDER.BODY
                    and len(shape.text_frame.paragraphs) > 1
                )
                blocks.append(_block("list_item" if is_list else "paragraph", text, location))
        if len(blocks) == count_before:
            warnings.append(f"{location} contains no extractable text.")
    return blocks, warnings


def parse_document(filename: str, contents: bytes) -> tuple[list[dict[str, str]], list[str]]:
    if filename.lower().endswith(".pdf"):
        return parse_pdf(contents)
    if filename.lower().endswith(".pptx"):
        return parse_pptx(contents)
    raise ValueError("Only PDF and PPTX files are supported by this parser.")
