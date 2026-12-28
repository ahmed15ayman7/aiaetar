#!/usr/bin/env python3
"""Checks a guide or book written on docs/templates/AIAETAR-Guide-Template.docx and extracts what the assistant reads.

Every «خلاصة البند» table becomes one draft entry in the shape of the assistant's knowledge API (SaveKnowledgeEntryDto).
Needs python-docx.

  scripts/check-guide.py guide.docx              # list the problems; exit code 1 if there are any
  scripts/check-guide.py guide.docx out.json     # and write the entries when there are none
"""
import json
import re
import sys

from docx import Document
from docx.oxml.ns import qn

CARD = "خلاصة البند"
ROWS = {
    "السؤال": "questionAr",
    "السؤال بالإنجليزية": "questionEn",
    "صيغ أخرى للسؤال": "variants",
    "الإجابة": "answerAr",
    "الإجابة بالإنجليزية": "answerEn",
}
LIMITS = {"questionAr": 300, "questionEn": 300, "variants": 2000, "answerAr": 2000, "answerEn": 2000}
# A manual written for one facility carries a fourth segment, and its revision in a row of its own.
CODE = r"AIAETAR(-[A-Z]{2,5}){3}-\d{3}-R\d{2}|AIAETAR(-[A-Z]{2,5}){4}-\d{3}"
# A guide for one facility gets no audience: in the bank, "Facility" entries answer anyone on the public site.
AUDIENCE = {"عام للجميع": "Visitor", "موظفو المعهد فقط": "Staff", "المنشأة المذكورة فقط": None}
STATUSES = ("مسودة", "معتمد", "ملغى")


def lines(element):
    """The paragraphs' text, including what sits in content controls, which python-docx's .text leaves out."""
    out = []
    for p in element.iter(qn("w:p")):
        text = "".join("\n" if n.tag == qn("w:br") else n.text or "" for n in p.iter(qn("w:t"), qn("w:br")))
        out += [s.strip() for s in text.split("\n") if s.strip()]
    return out


def read(path):
    doc = Document(path)
    problems, control, entries, numbers = [], {}, [], set()
    item, pending = None, None  # the heading we are under, and the item still waiting for its card

    def close():
        if pending:
            problems.append(f"البند {pending}: لا يحتوي على جدول «{CARD}»")

    for block in doc.element.body.iterchildren():
        if block.tag == qn("w:p"):
            style = block.find(f"{qn('w:pPr')}/{qn('w:pStyle')}")
            name = next((s.name for s in doc.styles if style is not None and s.style_id == style.get(qn("w:val"))), "")
            text = " ".join(lines(block))
            if text and name in ("Heading 1", "Heading 2"):
                close()
                number = re.match(r"(?:الإجراء )?(\d+(?:\.\d+)*)", text)  # «الإجراء 01: …» is item 01
                item = number.group(1) if number else None
                pending = (item or text) if name == "Heading 2" else None
                if not item:
                    problems.append(f"العنوان «{text}»: بلا رقم مكتوب باليد")
                elif item in numbers:
                    problems.append(f"البند {item}: الرقم مكرر")
                numbers.add(item)
            if text.startswith("إرشادات الكتابة"):
                problems.append("صفحة إرشادات الكتابة لم تُحذف")
        elif block.tag == qn("w:tbl"):
            rows = [[lines(c) for c in r.findall(qn("w:tc"))] for r in block.iter(qn("w:tr"))]
            title = rows[0][0][0] if rows and rows[0] and rows[0][0] else ""
            if title == "البيان":
                control = {r[0][0]: " ".join(r[1]) for r in rows[1:] if len(r) > 1 and r[0]}
            elif title.startswith(CARD):
                card = {ROWS[r[0][0]]: "\n".join(r[1]) for r in rows[1:] if len(r) > 1 and r[0] and r[0][0] in ROWS}
                entries.append((item, card))
                pending = None
    close()

    code = control.get("كود الوثيقة", "")
    if not re.fullmatch(CODE, code):
        problems.append(f"كود الوثيقة غير صحيح: «{code}»")
    access = control.get("من يسأل المساعد عنه")
    if access not in AUDIENCE:
        problems.append("لم يُحدَّد من يسأل المساعد عن الوثيقة")
    if control.get("حالة الإصدار") not in STATUSES:
        problems.append("لم تُحدَّد حالة الإصدار")
    if not entries:
        problems.append(f"لا يوجد أي جدول «{CARD}»")

    result, asked = [], set()
    for number, card in entries:
        where = f"البند {number or '؟'}"
        for key in ("answerAr", "answerEn"):
            if card.get(key):
                card[key] += f"\nالمرجع: {code}، البند {number}" if key == "answerAr" else f"\nReference: {code}, item {number}"
        for label, key in ROWS.items():
            value = card.get(key)
            if not value and key != "variants":
                problems.append(f"{where}: «{label}» فارغ")
            elif value and len(value) > LIMITS[key]:
                problems.append(f"{where}: «{label}» {len(value)} حرفاً، والحد {LIMITS[key]}")
        question = card.get("questionAr")
        if question and question in asked:
            problems.append(f"{where}: السؤال مكرر «{question}»")
        asked.add(question)
        result.append({"audience": AUDIENCE.get(access), "source": "Static", "status": "Draft",
                       **{key: card.get(key) or None for key in ROWS.values()}})

    # Placeholders are empty square brackets or ones holding a letter; a plain [3] is a citation.
    left = [t for t in lines(doc.element.body) if re.search(r"\[\s*\]|\[[^\]]*[^\W\d][^\]]*\]", t)]
    if left:
        problems.append(f"{len(left)} موضع لم يُملأ بين القوسين [ ]، أولها: {left[0]}")
    return {"document": control, "entries": result}, problems


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    guide, found = read(sys.argv[1])
    for problem in found:
        print("✗", problem)
    if found:
        sys.exit(1)
    print(f"✓ سليم: {len(guide['entries'])} سؤال جاهز للمساعد")
    if guide["document"]["من يسأل المساعد عنه"] == "المنشأة المذكورة فقط":
        print("! دليل خاص بمنشأة: لا تُدخله في بنك المساعد الحالي، فأسئلة المنشآت فيه يراها كل زوار الموقع")
    if len(sys.argv) == 3:
        with open(sys.argv[2], "w", encoding="utf-8") as out:
            json.dump(guide, out, ensure_ascii=False, indent=2)
