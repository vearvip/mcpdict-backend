"""Refresh the local word lists used by the iOS WordFeed, one complete archive at a time."""
import argparse
from word_tsv import word_rows
import hashlib
import json
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "src/database/wordlists.sqlite"
ATLAS = "https://dialects.yzup.top/api/vocabulary/search/"
MAPPING = str.maketrans(json.loads((ROOT / "node_modules/tongwen-dict/dist/t2s-char.json").read_text(encoding="utf-8")))
ALIASES = dict(pair.split(":") for pair in
               "禹州話:禹州 固原話:固原 天祝話:天祝 子洲磚廟話:子洲磚廟 合江話:合江 松桃漢話:松桃 達州話:達州 廣昌話:廣昌 廣州白話:廣州 中山庫充上方話:中山庫充 連城羅坊崗頭話:連城崗頭 臨武鎭南土話:臨武鎮南 臨武鎮南土話:臨武鎮南".split())


def get(url):
    for attempt in range(4):
        try:
            with urlopen(url, timeout=60) as response:
                return response.read()
        except (HTTPError, URLError, TimeoutError) as error:
            code = getattr(error, "code", 0)
            if attempt == 3 or (code and code < 500 and code != 429):
                raise
            delay = int(error.headers.get("Retry-After", 30)) if code == 429 else 2 ** attempt
            print(f"读取暂缓 (HTTP {code})，{delay} 秒后重试", flush=True)
            time.sleep(delay)


def atlas_rows(name, count, directory):
    cache = directory / ".word-pages" / hashlib.sha256(name.encode()).hexdigest()
    cache.mkdir(parents=True, exist_ok=True)
    ids = set()
    page = 1
    more = True
    while more:
        file = cache / f"{count}-{page}.json"
        if page == 1 or not file.exists():
            params = urlencode(dict(locations=name, page=page, page_size=200, defer_total="true"))
            time.sleep(1.2)
            data = get(ATLAS + "entries?" + params)
            if page == 1 and file.exists() and data != file.read_bytes():
                for stale in cache.glob("*.json"):
                    stale.unlink()
        else:
            data = file.read_bytes()
        result = json.loads(data)
        items = result["items"]
        if result["page"] != page:
            raise ValueError(f"目录与词条数不符: {name} {page}")
        for item in items:
            if item["location_name"] != name:
                continue  # The API also returns locations whose names contain this name.
            if item["id"] in ids:
                raise ValueError(f"词条重复或语言点不符: {name} {page}")
            ids.add(item["id"])
            notes = dict.fromkeys(filter(None, [item["standard_word"], item["notes"]]))
            yield item["local_expression"], item["ipa"], " · ".join(notes), ""
        temp = file.with_suffix(".tmp")
        temp.write_bytes(data)
        temp.replace(file)
        more = result.get("has_more") if result.get("has_more") is not None else len(items) == 200
        page += 1
    if len(ids) != count:
        raise ValueError(f"{name}: 目录 {count}, 下载 {len(ids)}")


def install(db, source, name, point, fields, rows):
    key = source + "/" + name
    db.execute("DELETE FROM words WHERE archive=?", (key,))
    db.executemany("INSERT INTO words VALUES (?,?,?,?,?,?)", (
        (key, *row, "\n".join(row).translate(MAPPING).lower()) for row in rows
    ))
    count = db.execute("SELECT count(*) FROM words WHERE archive=?", (key,)).fetchone()[0]
    if not count:
        raise ValueError(f"空词表: {key}")
    db.execute("INSERT OR REPLACE INTO archives VALUES (?,?,?,?,?)",
               (key, source, point, json.dumps(fields, ensure_ascii=False), count))
    print(key, count, flush=True)


def revision_data():
    rev = json.loads(get("https://api.github.com/repos/osfans/MCPDict/commits/master"))["sha"]
    url = f"https://raw.githubusercontent.com/osfans/MCPDict/{rev}/tools/tables/output/"
    details = json.loads(get(url + quote("_詳情.json")))
    if not details:
        raise ValueError("空字表目录")
    for item in details.values():
        if item["經緯度"]:
            lng, lat = map(float, item["經緯度"].split(","))
            if not (-180 <= lng <= 180 and -90 <= lat <= 90):
                raise ValueError(f"坐标错误: {item['簡稱']}")
    return rev, details


def sync_mcp(db, rev, details):
    base = f"https://raw.githubusercontent.com/osfans/MCPDict/{rev}/wordtools/tables/"
    catalog = json.loads(get(base + quote("_詞表檔案.json")))
    if not catalog:
        raise ValueError("空词表目录")
    # Word-only points still use BD-09. Detect a future catalog migration by
    # comparing its overlapping points with the WGS-84 character directory.
    shared = [fields["經緯度"] == details[name]["經緯度"] for name, fields in catalog.items()
              if fields.get("經緯度") and details.get(name, {}).get("經緯度")]
    word_system = "WGS84" if sum(shared) > len(shared) / 2 else "BD09"
    names = {}
    for name, fields in catalog.items():
        names[name.translate(MAPPING)] = names[fields["語言"].translate(MAPPING)] = name
        key = "MCPDict/" + name
        saved = db.execute("SELECT metadata FROM archives WHERE id=?", (key,)).fetchone()
        fields["sourceRevision"] = rev
        coord = details.get(name, {}).get("經緯度")
        fields["coordinateSystem"] = "WGS84" if coord else word_system
        if coord:
            fields["經緯度"] = coord
        if saved and json.loads(saved[0]).get("sourceRevision") == rev:
            db.execute("UPDATE archives SET metadata=? WHERE id=?", (json.dumps(fields, ensure_ascii=False), key))
            continue
        data = get(base + "data/" + quote(fields["文件名"]))
        rows = word_rows(data.decode("utf-8-sig"))
        install(db, "MCPDict", name, name, fields, rows)
    for key, point in db.execute("SELECT id, point FROM archives WHERE source='MCPDict'").fetchall():
        if point not in catalog:
            db.execute("DELETE FROM words WHERE archive=?", (key,))
            db.execute("DELETE FROM archives WHERE id=?", (key,))
    for key, count, actual in db.execute("""
        SELECT a.id, a.count, count(w.archive) FROM archives a
        LEFT JOIN words w ON w.archive=a.id WHERE source='MCPDict' GROUP BY a.id
    """):
        if not count or actual != count:
            raise ValueError(f"词条数校验失败: {key}")
    return names


def sync_atlas(db, names, directory):
    points = json.loads(get(ATLAS + "map-points"))["points"]
    for fields in sorted(points, key=lambda p: p["entry_count"]):
        name = fields["location_name"]
        point = names.get(name.translate(MAPPING), ALIASES.get(name, name))
        # Finish network reads before opening the database write transaction.
        saved = db.execute("SELECT count FROM archives WHERE id=?", ("方音圖鑑/" + name,)).fetchone()
        if saved and saved[0] == fields["entry_count"]:
            continue
        rows = list(atlas_rows(name, fields["entry_count"], directory))
        with db:
            install(db, "方音圖鑑", name, point, fields, rows)


def sync_words(output, rev, details, include_atlas=False):
    output.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(output)) as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS archives(id TEXT PRIMARY KEY, source TEXT, point TEXT, metadata TEXT, count INTEGER);
            CREATE TABLE IF NOT EXISTS words(archive TEXT, head TEXT, ipa TEXT, note TEXT, spelling TEXT, searchable TEXT);
            CREATE INDEX IF NOT EXISTS word_archive ON words(archive);
        """)
        with db:
            names = sync_mcp(db, rev, details)
        if include_atlas:
            sync_atlas(db, names, output.parent)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path, nargs="?", default=OUTPUT)
    parser.add_argument("--atlas", action="store_true", help="额外同步方音图鉴")
    args = parser.parse_args()
    sync_words(args.output, *revision_data(), include_atlas=args.atlas)
