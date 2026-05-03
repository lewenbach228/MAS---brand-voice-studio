from __future__ import annotations

from pathlib import Path
from typing import List, Sequence

from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent.parent
CAROUSEL_DIR = ROOT / "linkedin-carousel" / "01-simple-prompt-vs-multi-agent"
BG_DIR = CAROUSEL_DIR / "generated-images"
OUT_DIR = CAROUSEL_DIR / "final-carousel"
PDF_PATH = CAROUSEL_DIR / "final-carousel.pdf"
SHEET_PATH = CAROUSEL_DIR / "final-carousel-overview.png"

W = 1080
H = 1350
MARGIN = 76

COLORS = {
    "bg": "#F6F7F3",
    "text": "#1E2423",
    "muted": "#5D6A67",
    "mint": "#E4F1EB",
    "sage": "#9BC3B2",
    "blue": "#7FA7C9",
    "line": "#D6DDD6",
    "white": "#FFFFFF",
    "charcoal": "#202423",
}

TITLE_FONT_PATH = "C:/Windows/Fonts/impact.ttf"
BODY_FONT_PATH = "C:/Windows/Fonts/arial.ttf"
BODY_BOLD_FONT_PATH = "C:/Windows/Fonts/arialbd.ttf"
BLACK_FONT_PATH = "C:/Windows/Fonts/ariblk.ttf"


SLIDES = [
    {
        "num": "01",
        "title": ["Un simple prompt", "ne suffit pas."],
        "body": ["Voici pourquoi."],
        "layout": "hero",
    },
    {
        "num": "02",
        "title": ["Un simple prompt peut", "generer un texte."],
        "body": ["Mais il ne sait pas vraiment :"],
        "bullets": ["quoi garder", "quoi eliminer", "quoi verifier"],
        "layout": "problem",
    },
    {
        "num": "03",
        "title": ["Resultat :"],
        "body": [
            "tu obtiens souvent un post",
            "propre en surface...",
            "",
            "mais generique dans le fond.",
        ],
        "layout": "statement",
    },
    {
        "num": "04",
        "title": ["Tout change"],
        "body": [
            "quand tu commences par la source.",
            "",
            "Pas par la generation.",
        ],
        "layout": "pivot",
    },
    {
        "num": "05",
        "eyebrow": "Source Analysis",
        "body": ["L'agent extrait :"],
        "bullets": [
            "les idees utiles",
            "les claims",
            "les signaux de preuve",
            "les zones floues",
        ],
        "layout": "mechanism",
    },
    {
        "num": "06",
        "eyebrow": "Source Validation",
        "body": ["L'agent bloque :"],
        "bullets": [
            "les promesses trop fragiles",
            "les extrapolations",
            "les formulations trompeuses",
        ],
        "layout": "mechanism",
    },
    {
        "num": "07",
        "body": [
            "Puis seulement,",
            "le writer reecrit.",
            "",
            "Et le Quality Review juge",
            "si la sortie est vraiment publiable.",
        ],
        "layout": "review",
    },
    {
        "num": "08",
        "title": ["Le vrai gain,"],
        "body": [
            'ce n\'est pas "plus d\'IA".',
            "",
            "C'est un workflow",
            "plus structure,",
            "plus credible,",
            "plus utile.",
        ],
        "layout": "statement",
    },
    {
        "num": "09",
        "title": ["Brand Voice Studio"],
        "stack": ["analyse", "valide", "reecrit", "evalue", "apprend"],
        "layout": "hub",
    },
    {
        "num": "10",
        "title": ["Les systemes multi-agents", "deviennent utiles"],
        "body": [
            "quand ils transforment une source...",
            "",
            "pas quand ils se contentent",
            "de generer du texte.",
        ],
        "layout": "closing",
    },
]


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size=size)


def rgba(color: str, alpha: int) -> tuple[int, int, int, int]:
    rgb = ImageColor.getrgb(color)
    return (rgb[0], rgb[1], rgb[2], alpha)


def fit_text(
    draw: ImageDraw.ImageDraw,
    lines: Sequence[str],
    path: str,
    max_size: int,
    min_size: int,
    max_width: int,
    max_height: int,
    spacing_ratio: float = 0.18,
) -> tuple[ImageFont.FreeTypeFont, int]:
    for size in range(max_size, min_size - 1, -2):
        current = font(path, size)
        spacing = int(size * spacing_ratio)
        widths = []
        heights = []
        for line in lines:
            bbox = draw.textbbox((0, 0), line or " ", font=current)
            widths.append(bbox[2] - bbox[0])
            heights.append(bbox[3] - bbox[1])
        total_height = sum(heights) + spacing * max(0, len(lines) - 1)
        if max(widths, default=0) <= max_width and total_height <= max_height:
            return current, spacing
    return font(path, min_size), int(min_size * spacing_ratio)


def draw_lines(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    lines: Sequence[str],
    current_font: ImageFont.FreeTypeFont,
    fill: str,
    spacing: int,
) -> int:
    cursor = y
    for line in lines:
        bbox = draw.textbbox((0, 0), line or " ", font=current_font)
        draw.text((x, cursor), line, font=current_font, fill=fill)
        cursor += (bbox[3] - bbox[1]) + spacing
    return cursor


def wrap_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    current_font: ImageFont.FreeTypeFont,
    max_width: int,
) -> List[str]:
    words = text.split()
    if not words:
        return [""]
    lines: List[str] = []
    current = words[0]
    for word in words[1:]:
        trial = f"{current} {word}"
        bbox = draw.textbbox((0, 0), trial, font=current_font)
        if bbox[2] - bbox[0] <= max_width:
            current = trial
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def panel(base: Image.Image, box: tuple[int, int, int, int], alpha: int = 214) -> None:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rounded_rectangle(box, radius=34, fill=rgba(COLORS["white"], alpha), outline=rgba(COLORS["line"], 235), width=2)
    blurred = overlay.filter(ImageFilter.GaussianBlur(1))
    base.alpha_composite(blurred)


def add_brand(draw: ImageDraw.ImageDraw) -> None:
    brand_font = font(BODY_BOLD_FONT_PATH, 28)
    lines = ["BRAND", "VOICE", "STUDIO"]
    x = W - MARGIN - 120
    y = H - MARGIN - 112
    cursor = y
    for line in lines:
        draw.text((x, cursor), line, font=brand_font, fill=COLORS["charcoal"])
        bbox = draw.textbbox((0, 0), line, font=brand_font)
        cursor += (bbox[3] - bbox[1]) + 2


def add_slide_num(draw: ImageDraw.ImageDraw, num: str) -> None:
    num_font = font(BODY_BOLD_FONT_PATH, 28)
    text = f"SLIDE {num}"
    bbox = draw.textbbox((0, 0), text, font=num_font)
    pill_w = bbox[2] - bbox[0] + 34
    pill_h = bbox[3] - bbox[1] + 20
    x = MARGIN
    y = H - MARGIN - pill_h
    draw.rounded_rectangle((x, y, x + pill_w, y + pill_h), radius=18, fill=COLORS["mint"], outline=COLORS["sage"], width=2)
    draw.text((x + 17, y + 9), text, font=num_font, fill=COLORS["muted"])


def load_background(num: str) -> Image.Image:
    img = Image.open(BG_DIR / f"{num}.png").convert("RGB")
    img = img.resize((W, H))
    return img.convert("RGBA")


def render_hero(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (56, 64, W - 56, H - 56), alpha=160)
    draw = ImageDraw.Draw(base)
    title_font, spacing = fit_text(draw, slide["title"], TITLE_FONT_PATH, 114, 76, W - 2 * MARGIN - 40, 320, 0.1)
    draw_lines(draw, MARGIN, 110, slide["title"], title_font, COLORS["charcoal"], spacing)
    body_font = font(BODY_FONT_PATH, 48)
    draw.text((MARGIN, 410), slide["body"][0], font=body_font, fill=COLORS["muted"])
    return base


def render_problem(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (30, 44, 700, 674), alpha=240)
    panel(base, (80, 760, 640, 1220), alpha=240)
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle((0, 0, W, 68), radius=0, fill=COLORS["charcoal"])
    draw.rounded_rectangle((0, H - 120, 120, H), radius=0, fill=COLORS["white"])
    title_font, spacing = fit_text(draw, slide["title"], BLACK_FONT_PATH, 70, 50, 560, 180, 0.12)
    draw_lines(draw, 84, 96, slide["title"], title_font, COLORS["charcoal"], spacing)
    body_font = font(BODY_FONT_PATH, 34)
    wrapped = wrap_text(draw, slide["body"][0], body_font, 520)
    draw_lines(draw, 84, 320, wrapped, body_font, COLORS["muted"], 8)
    bullet_font = font(BODY_BOLD_FONT_PATH, 42)
    y = 826
    for bullet in slide["bullets"]:
        draw.rounded_rectangle((110, y + 10, 130, y + 30), radius=8, fill=COLORS["sage"])
        draw.text((156, y - 6), bullet, font=bullet_font, fill=COLORS["charcoal"])
        y += 106
    return base


def render_statement(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (52, 60, W - 52, H - 140), alpha=228)
    draw = ImageDraw.Draw(base)
    cursor = 118
    if slide.get("title"):
        title_font, spacing = fit_text(draw, slide["title"], TITLE_FONT_PATH, 82, 56, W - 2 * MARGIN - 60, 140, 0.1)
        cursor = draw_lines(draw, MARGIN, cursor, slide["title"], title_font, COLORS["charcoal"], spacing) + 34
    body_font = font(BODY_FONT_PATH, 54 if slide["num"] == "03" else 50)
    for line in slide["body"]:
        if line == "":
            cursor += 38
            continue
        wrapped = wrap_text(draw, line, body_font, W - 2 * MARGIN - 80)
        cursor = draw_lines(draw, MARGIN, cursor, wrapped, body_font, COLORS["charcoal"], 12) + 10
    return base


def render_pivot(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (54, 70, 700, 690), alpha=220)
    draw = ImageDraw.Draw(base)
    title_font = font(TITLE_FONT_PATH, 98)
    draw.text((MARGIN, 118), slide["title"][0], font=title_font, fill=COLORS["charcoal"])
    body_font = font(BODY_FONT_PATH, 50)
    cursor = 310
    for line in slide["body"]:
        if line == "":
            cursor += 30
            continue
        wrapped = wrap_text(draw, line, body_font, 560)
        cursor = draw_lines(draw, MARGIN, cursor, wrapped, body_font, COLORS["charcoal"], 10) + 6
    draw.rounded_rectangle((MARGIN, 920, W - MARGIN, 1060), radius=34, fill=COLORS["mint"], outline=COLORS["sage"], width=2)
    accent_font = font(BODY_BOLD_FONT_PATH, 38)
    draw.text((MARGIN + 44, 963), "SOURCE FIRST", font=accent_font, fill=COLORS["muted"])
    return base


def render_mechanism(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (52, 54, 710, 1286), alpha=242)
    draw = ImageDraw.Draw(base)
    eyebrow_font = font(BODY_BOLD_FONT_PATH, 30)
    draw.rounded_rectangle((MARGIN, 92, MARGIN + 290, 146), radius=24, fill=COLORS["mint"], outline=COLORS["sage"], width=2)
    draw.text((MARGIN + 20, 106), slide["eyebrow"], font=eyebrow_font, fill=COLORS["muted"])
    body_font = font(BODY_FONT_PATH, 42)
    draw.text((MARGIN, 200), slide["body"][0], font=body_font, fill=COLORS["charcoal"])
    bullet_font = font(BODY_BOLD_FONT_PATH, 38)
    y = 304
    for bullet in slide["bullets"]:
        draw.rounded_rectangle((MARGIN, y, 626, y + 90), radius=28, fill=rgba(COLORS["white"], 210), outline=COLORS["line"], width=2)
        draw.ellipse((MARGIN + 24, y + 25, MARGIN + 40, y + 41), fill=COLORS["sage"])
        wrapped = wrap_text(draw, bullet, bullet_font, 500)
        draw_lines(draw, MARGIN + 60, y + 18, wrapped, bullet_font, COLORS["charcoal"], 4)
        y += 118
    draw.rounded_rectangle((54, 1170, 700, 1284), radius=28, fill=rgba(COLORS["white"], 242))
    return base


def render_review(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (56, 70, 720, 1140), alpha=220)
    draw = ImageDraw.Draw(base)
    body_font = font(BODY_FONT_PATH, 54)
    cursor = 118
    for line in slide["body"]:
        if line == "":
            cursor += 34
            continue
        wrapped = wrap_text(draw, line, body_font, 560)
        cursor = draw_lines(draw, MARGIN, cursor, wrapped, body_font, COLORS["charcoal"], 10) + 8
    draw.rounded_rectangle((MARGIN, 960, 640, 1086), radius=32, fill=COLORS["mint"], outline=COLORS["sage"], width=2)
    badge_font = font(BODY_BOLD_FONT_PATH, 36)
    draw.text((MARGIN + 34, 1000), "QUALITY REVIEW", font=badge_font, fill=COLORS["muted"])
    return base


def render_hub(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (46, 52, W - 46, 260), alpha=215)
    draw = ImageDraw.Draw(base)
    title_font, spacing = fit_text(draw, slide["title"], TITLE_FONT_PATH, 80, 54, W - 2 * MARGIN - 20, 120, 0.1)
    draw_lines(draw, MARGIN, 98, slide["title"], title_font, COLORS["charcoal"], spacing)
    stack_font = font(BODY_BOLD_FONT_PATH, 48)
    y = 360
    for word in slide["stack"]:
        box_w = 340
        x = MARGIN
        draw.rounded_rectangle((x, y, x + box_w, y + 84), radius=30, fill=rgba(COLORS["white"], 220), outline=COLORS["line"], width=2)
        draw.text((x + 32, y + 18), word, font=stack_font, fill=COLORS["charcoal"])
        y += 102
    return base


def render_closing(base: Image.Image, slide: dict) -> Image.Image:
    panel(base, (52, 62, W - 52, 1136), alpha=226)
    draw = ImageDraw.Draw(base)
    title_font, spacing = fit_text(draw, slide["title"], TITLE_FONT_PATH, 78, 54, W - 2 * MARGIN - 60, 180, 0.1)
    cursor = draw_lines(draw, MARGIN, 104, slide["title"], title_font, COLORS["charcoal"], spacing) + 42
    body_font = font(BODY_FONT_PATH, 48)
    for line in slide["body"]:
        if line == "":
            cursor += 32
            continue
        wrapped = wrap_text(draw, line, body_font, W - 2 * MARGIN - 80)
        cursor = draw_lines(draw, MARGIN, cursor, wrapped, body_font, COLORS["charcoal"], 10) + 8
    return base


RENDERERS = {
    "hero": render_hero,
    "problem": render_problem,
    "statement": render_statement,
    "pivot": render_pivot,
    "mechanism": render_mechanism,
    "review": render_review,
    "hub": render_hub,
    "closing": render_closing,
}


def render_slide(slide: dict) -> Image.Image:
    base = load_background(slide["num"])
    base = RENDERERS[slide["layout"]](base, slide)
    draw = ImageDraw.Draw(base)
    add_slide_num(draw, slide["num"])
    add_brand(draw)
    return base.convert("RGB")


def build_overview(images: Sequence[Image.Image]) -> Image.Image:
    cols = 5
    thumb_w = 250
    thumb_h = 312
    gap = 24
    rows = 2
    sheet = Image.new("RGB", (cols * thumb_w + (cols + 1) * gap, rows * thumb_h + (rows + 1) * gap), COLORS["bg"])
    for idx, img in enumerate(images):
        row = idx // cols
        col = idx % cols
        thumb = img.copy()
        thumb.thumbnail((thumb_w, thumb_h))
        x = gap + col * (thumb_w + gap)
        y = gap + row * (thumb_h + gap)
        sheet.paste(thumb, (x, y))
    return sheet


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rendered: List[Image.Image] = []
    for slide in SLIDES:
        image = render_slide(slide)
        image.save(OUT_DIR / f"{slide['num']}.png", quality=95)
        rendered.append(image)

    first, *rest = rendered
    first.save(PDF_PATH, save_all=True, append_images=rest, resolution=150)

    sheet = build_overview(rendered)
    sheet.save(SHEET_PATH, quality=95)


if __name__ == "__main__":
    main()
