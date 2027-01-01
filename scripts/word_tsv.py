"""Lossless word imports shared by individual downloads and full updates."""
import csv
import io


def word_rows(text):
    invalid = "词表格式不完整，原数据已保留"
    if "\0" in text:
        raise ValueError(invalid)
    notes = {"注释", "注釋", "註釋"}
    width = 0
    rows = []
    seen = set()
    reader = csv.reader(io.StringIO(text.removeprefix("\ufeff"), newline=""), delimiter="\t", strict=True)
    try:
        for fields in reader:
            if reader.line_num > 250000 or len(fields) > 5:
                raise ValueError(invalid)
            if not any(fields):
                continue
            if not width:
                width = len(fields)
                if not (3 <= width <= 5 and fields[0] in ("汉字", "漢字", "詞語", "词语")
                        and (fields[1] in ("音标", "音標", "讀音", "读音") or width == 3 and fields[1] == "拼音")
                        and (fields[2] in ("释义", "釋義", "解釋", "解释") or width < 5 and fields[2] in notes)
                        and (width < 4 or fields[-1] == "拼音")
                        and (width < 5 or fields[3] in notes)):
                    raise ValueError(invalid)
                continue
            if len(fields) != width or not fields[0]:
                raise ValueError(invalid)
            raw = tuple(fields)
            if raw in seen:
                continue
            seen.add(raw)
            note = fields[2] + (f"（{fields[3]}）" if width == 5 and fields[3] else "")
            rows.append((fields[0], fields[1], note, fields[-1] if width > 3 else ""))
    except csv.Error as exc:
        raise ValueError(invalid) from exc
    if not rows:
        raise ValueError(invalid)
    return rows
