#!/usr/bin/env python3
"""Fills the guide template and runs check-guide.py on it: a good copy passes, a broken one names each fault."""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parent.parent
CODE = "AIAETAR-IMS-HKD-SOP-004-R00"
MANUAL = "AIAETAR-MRH-OPS-SOP-MAN-001"


def filled(path, access, change=None):
    doc = Document(ROOT / "docs/templates/AIAETAR-Guide-Template.docx")
    body = doc.element.body
    for block in list(body):  # the writing guidance is everything before the cover table
        if block.tag == qn("w:tbl") and "Title in English" in "".join(block.itertext()):
            break
        body.remove(block)
    choices = iter(["معتمد", access])
    for i, p in enumerate(body.iter(qn("w:p"))):
        texts = list(p.iter(qn("w:t")))
        text = "".join(t.text or "" for t in texts)
        if "[" not in text:
            continue
        if "اختر من القائمة" in text:
            text = next(choices)
        elif "DOC-000" in text:
            text = CODE
        texts[0].text = re.sub(r"\[[^\]]*\]", f"نص {i}", text)
        for t in texts[1:]:
            t.text = ""
    if change:
        change(doc)
    doc.save(path)


def check(*args):
    run = subprocess.run([sys.executable, ROOT / "scripts/check-guide.py", *args], capture_output=True, text=True)
    return run.returncode, run.stdout


def break_it(doc):
    cards = [t for t in doc.tables if t.rows[0].cells[0].text.startswith("خلاصة البند")]
    cards[0].rows[4].cells[1].paragraphs[0].add_run("ا" * 2000)
    cards[1].rows[5].cells[1].paragraphs[0].runs[0].text = ""
    cards[2]._tbl.getparent().remove(cards[2]._tbl)
    [p for p in doc.paragraphs if p.style.name == "Heading 2"][5].runs[0].text = "3.3 مكرر"
    doc.add_paragraph("[خلال 24 ساعة]")


def facility_manual(doc):
    """A facility's SOP manual: its own code, and procedures as chapters with the card straight under them."""
    first, item = [p for p in doc.paragraphs if p.style.name in ("Heading 1", "Heading 2")][:2]
    first.runs[0].text = "الإجراء 01: خدمات الكونسيرج"
    item._p.getparent().remove(item._p)
    for t in doc.element.body.iter(qn("w:t")):
        t.text = (t.text or "").replace(CODE, MANUAL)


with tempfile.TemporaryDirectory() as tmp:
    guide, out = f"{tmp}/guide.docx", f"{tmp}/out.json"

    filled(guide, "عام للجميع")
    code, text = check(guide, out)
    assert code == 0, text
    entries = json.loads(Path(out).read_text(encoding="utf-8"))["entries"]
    assert len(entries) == 7 and entries[0]["audience"] == "Visitor"
    assert entries[2]["answerAr"].endswith(f"المرجع: {CODE}، البند 3.1")
    assert len(entries[2]["variants"].split("\n")) == 2

    filled(guide, "المنشأة المذكورة فقط")
    code, text = check(guide, out)
    assert code == 0 and "لا تُدخله" in text, text
    assert json.loads(Path(out).read_text(encoding="utf-8"))["entries"][0]["audience"] is None

    filled(guide, "المنشأة المذكورة فقط", facility_manual)
    code, text = check(guide, out)
    assert code == 0, text
    assert json.loads(Path(out).read_text(encoding="utf-8"))["entries"][0]["answerAr"].endswith(f"{MANUAL}، البند 01")

    filled(guide, "عام للجميع", break_it)
    code, text = check(guide)
    assert code == 1
    for fault in ("البند 3.1: لا يحتوي", "البند 3.3: الرقم مكرر", "والحد 2000", "البند 1.2: «الإجابة بالإنجليزية» فارغ", "1 موضع لم يُملأ"):
        assert fault in text, (fault, text)

print("ok")
