"""Сборка одного файла игры из исходников.

Собирает src/index.tpl.html + src/app.css + src/js/*.js в «Хроника.html»
и дублирует в index.html для локального сервера.

Заодно складывает уже снятые кадры в project/media/ — переносимая сборка
(HTML + папка media рядом) открывается двойным щелчком и показывает кадры.
"""
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
MEDIA_SRC = ROOT.parent / "lore" / "images"
MEDIA_DST = ROOT / "media"
IMAGE_EXT = {".jpeg", ".jpg", ".png", ".webp"}

# Контракты ядра обязаны быть встроены до сборки. Если bundle обновили,
# а 00z.contracts.js не пересобрали — лучше упасть, чем выпустить старую схему.
CONTRACT_BUNDLE = ROOT.parent / "contracts" / "kernel" / "kernel.contracts.json"
CONTRACT_EMBED = SRC / "js" / "00z.contracts.js"
if CONTRACT_BUNDLE.exists():
    if not CONTRACT_EMBED.exists():
        raise SystemExit("Нет src/js/00z.contracts.js: запусти node tools/kernel_contracts_embed.mjs")
    embed_text = CONTRACT_EMBED.read_text(encoding="utf-8")
    match = re.search(r"var KERNEL_CONTRACTS = (.*?);\n\nvar KERNEL_VALIDATE", embed_text, re.S)
    if not match:
        raise SystemExit("00z.contracts.js не содержит ожидаемый KERNEL_CONTRACTS")
    embedded = json.loads(match.group(1))
    bundle = json.loads(CONTRACT_BUNDLE.read_text(encoding="utf-8"))
    if embedded != bundle:
        raise SystemExit("00z.contracts.js устарел: запусти node tools/kernel_contracts_embed.mjs")

css = (SRC / "app.css").read_text(encoding="utf-8")

# Контент-паки — данные сеттинга. Ядро (js/*.js) не содержит канона:
# pack оказывается в начале скрипта, DATA собирает из него фасад.
packs = {}
for path in sorted((SRC / "packs").glob("*.json")):
    pack = json.loads(path.read_text(encoding="utf-8"))
    if pack.get("schema") != 1:
        raise SystemExit(f"Пак {path.name}: неизвестная схема {pack.get('schema')!r}")
    pack_id = pack.get("id")
    if not isinstance(pack_id, str) or not pack_id:
        raise SystemExit(f"Пак {path.name}: нет id")
    if pack_id in packs:
        raise SystemExit(f"Пак {path.name}: id {pack_id!r} повторяется")
    packs[pack_id] = pack
if not packs:
    raise SystemExit("Не найдены контент-паки src/packs/*.json")
pack_js = "const PACKS = " + json.dumps(packs, ensure_ascii=False, separators=(",", ":")) + ";\n"

js_files = sorted((SRC / "js").glob("*.js"))
if not js_files:
    raise SystemExit("Не найдены файлы src/js/*.js")
js = pack_js + "\n\n" + "\n\n".join(
    f"/* ---- {p.name} ---- */\n" + p.read_text(encoding="utf-8") for p in js_files
)

tpl = (SRC / "index.tpl.html").read_text(encoding="utf-8")
if "/*__CSS__*/" not in tpl or "/*__JS__*/" not in tpl:
    raise SystemExit("В шаблоне нет меток /*__CSS__*/ или /*__JS__*/")

html = tpl.replace("/*__CSS__*/", css).replace("/*__JS__*/", js)

out = ROOT / "Хроника.html"
out.write_text(html, encoding="utf-8")
(ROOT / "index.html").write_text(html, encoding="utf-8")

# Кадры для переносимой сборки: media/ лежит рядом с HTML, путь не зависит
# от того, откуда открыт файл. Новые кадры появляются здесь при следующей сборке.
copied = 0
if MEDIA_SRC.exists():
    MEDIA_DST.mkdir(exist_ok=True)
    for src in sorted(MEDIA_SRC.iterdir()):
        if src.is_file() and src.suffix.lower() in IMAGE_EXT:
            dst = MEDIA_DST / src.name
            try:
                if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
                    shutil.copy2(src, dst)
                copied += 1
            except OSError as exc:
                print(f"Кадр {src.name} не скопирован: {exc}")

print(f"Готово: {out.name} ({len(html)/1024:.1f} КБ), файлов JS: {len(js_files)}, паков: {len(packs)}")
if MEDIA_SRC.exists():
    print(f"Кадры рядом с HTML: media/ — {copied} шт.")
else:
    print("Кадров пока нет: media/ не создан.")
