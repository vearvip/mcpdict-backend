"""Export picker fields missing from the bulk dialect endpoint for this SQLite release."""
import json
import re
import sqlite3
import sys
from collections import defaultdict
from pathlib import Path

out = {"island": [], "history": [], "historyColors": {}, "editors": {}, "transitions": {}}
with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + "?mode=ro", uri=True) as db:
    rows = db.execute("""
        SELECT 簡稱, 方言島, 歷史音, 地圖集二分區, 音典分區, 錄入人, 音典顏色, 音典過渡分區
        FROM info WHERE 簡稱 <> '漢字' ORDER BY 簡稱
    """).fetchall()

# Exact colors shared by several regions resolve to their common ancestor in each root.
color_paths = defaultdict(lambda: defaultdict(set))
known = set()
parents = set()
for _, _, _, _, region, _, color, _ in rows:
    path = tuple((region or "").split("－"))
    if not path[0]:
        continue
    known.add(path)
    parents.update(path[:n] for n in range(1, len(path)))
    colors = re.findall(r"#[0-9A-F]{6}", (color or "").upper())
    if colors:
        color_paths[colors[0]][path[0]].add(path)
known |= parents

for name, island, history, atlas, region, editor, color, destination in rows:
    if str(island or "").strip().lower() not in {"", "0", "false", "null", "否"}:
        out["island"].append(name)
    rgb = str(history or "").strip().upper().replace("#", "")
    if len(rgb) == 8:
        rgb = rgb[2:]
    roots = [(value or "").split("－")[0] for value in (atlas, region)]
    if re.fullmatch(r"([0-9A-F]{2})\1\1", rgb) and rgb not in {"000000", "FFFFFF"} and "歷史音" not in roots:
        out["history"].append(name)
        out["historyColors"][name] = "#" + rgb
    if editor:
        out["editors"][name] = editor
    recorded = tuple((destination or "").replace("-", "－").split("－"))
    colors = re.findall(r"#[0-9A-F]{6}", (color or "").upper())
    inferred = False
    if recorded in known:
        targets = {recorded}
    elif len(set(colors)) > 1:
        targets = set()
        for extra in colors[1:]:
            groups = color_paths[extra]
            inferred |= sum(map(len, groups.values())) != 1
            for paths in groups.values():
                prefix = list(min(paths))
                while not all(p[:len(prefix)] == tuple(prefix) for p in paths):
                    prefix.pop()
                targets.add(tuple(prefix))
    else:
        continue
    out["transitions"][name] = {
        "paths": ["－".join(p + (("過渡色",) if p in parents else ())) for p in sorted(targets)],
        "inferred": inferred,
    }

path = Path(__file__).resolve().parents[1] / "src/components/Filter/point-flags.json"
if len(sys.argv) > 2:
    path = Path(sys.argv[2])
path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
