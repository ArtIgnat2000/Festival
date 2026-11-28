#!/usr/bin/env python3
"""Сборка одного self-contained HTML из исходников src/.

Встраивает: шрифты woff2 (кириллица), CSS, JS, Three.js (как текст для blob-импорта),
текстуру Земли и все JPG-иллюстрации (base64). Итог — index.html, работает офлайн с флешки.
"""
import base64
import pathlib

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"


def b64(path: pathlib.Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def font_face(family: str, weight: int, path: pathlib.Path, subset: str) -> str:
    return (
        f"@font-face{{font-family:'{family}';font-style:normal;"
        f"font-weight:{weight};font-display:swap;"
        f"src:url(data:font/woff2;base64,{b64(path)}) format('woff2');"
        f"unicode-range:{'U+0400-04FF,U+2000-206F' if subset == 'cyrillic' else 'U+0000-00FF'};}}"
    )


def main() -> None:
    nm = ROOT / "node_modules" / "@fontsource"
    fonts = [
        ("Unbounded", 700, nm / "unbounded/files/unbounded-cyrillic-700-normal.woff2"),
        ("Unbounded", 900, nm / "unbounded/files/unbounded-cyrillic-900-normal.woff2"),
        ("Manrope", 400, nm / "manrope/files/manrope-cyrillic-400-normal.woff2"),
        ("Manrope", 600, nm / "manrope/files/manrope-cyrillic-600-normal.woff2"),
        ("Manrope", 700, nm / "manrope/files/manrope-cyrillic-700-normal.woff2"),
        ("Manrope", 800, nm / "manrope/files/manrope-cyrillic-800-normal.woff2"),
        ("JetBrains Mono", 400, nm / "jetbrains-mono/files/jetbrains-mono-cyrillic-400-normal.woff2"),
        ("JetBrains Mono", 700, nm / "jetbrains-mono/files/jetbrains-mono-cyrillic-700-normal.woff2"),
    ]
    fonts_css = "\n".join(font_face(f, w, p if subset == "cyrillic" else pathlib.Path(str(p).replace("-cyrillic-", "-latin-")), subset) for f, w, p in fonts for subset in ("cyrillic", "latin"))

    data_js = (SRC / "data.js").read_text(encoding="utf-8")
    for img in sorted((ROOT / "images").glob("*.jpg")):
        uri = "data:image/jpeg;base64," + b64(img)
        data_js = data_js.replace(f'"images/{img.name}"', f'"{uri}"')

    html = (SRC / "template.html").read_text(encoding="utf-8")
    html = html.replace("<!--FONTS-->", "<style>\n" + fonts_css + "\n</style>")
    html = html.replace("<!--CSS-->", (SRC / "styles.css").read_text(encoding="utf-8"))
    html = html.replace("<!--DATA-->", data_js)
    for name in ("holi", "rio", "lanterns"):
        html = html.replace("<!--INTRO_" + name.upper() + "-->", "data:image/jpeg;base64," + b64(ROOT / "images" / (name + ".jpg")))
    html = html.replace(
        "<!--THREE_CORE-->",
        (ROOT / "node_modules/three/build/three.core.js").read_text(encoding="utf-8"),
    )
    html = html.replace(
        "<!--THREE_MOD-->",
        (ROOT / "node_modules/three/build/three.module.js").read_text(encoding="utf-8"),
    )
    html = html.replace(
        "<!--EARTH-->", "data:image/jpeg;base64," + b64(ROOT / "assets-earth.jpg")
    )
    html = html.replace(
        "<!--COVER_IMG-->", "data:image/jpeg;base64," + b64(ROOT / "images/cover.jpg")
    )
    html = html.replace(
        "<!--FINALE_IMG-->", "data:image/jpeg;base64," + b64(ROOT / "images/finale.jpg")
    )
    html = html.replace("<!--GLOBE-->", (SRC / "globe.js").read_text(encoding="utf-8"))
    html = html.replace("<!--APP-->", (SRC / "app.js").read_text(encoding="utf-8"))

    out = ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    print(f"OK: {out} ({out.stat().st_size / 1024 / 1024:.2f} MB)")


if __name__ == "__main__":
    main()
