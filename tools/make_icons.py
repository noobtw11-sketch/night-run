"""狂奔臺北的 Logo：夜空、霓虹 101、往前衝的人、「狂奔」兩個字。
執行：python3 tools/make_icons.py（需要 Pillow 和 Noto Sans CJK Black 字型）
會產生 icons/ 底下的網頁圖示，和 android/ 底下每種解析度的 App 圖示。"""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
S = 1024  # 先畫大張再縮小，邊緣比較漂亮


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw_logo(safe=1.0):
    """safe < 1 時把圖案縮到中間（給 Android「可遮罩」圖示留邊）"""
    img = Image.new('RGB', (S, S))
    px = img.load()
    top, mid, bot = (10, 8, 34), (44, 14, 70), (255, 92, 92)
    for y in range(S):
        t = y / (S - 1)
        c = lerp(top, mid, t / 0.72) if t < 0.72 else lerp(mid, bot, (t - 0.72) / 0.28 * 0.55)
        for x in range(S):
            px[x, y] = c
    d = ImageDraw.Draw(img, 'RGBA')
    k = safe
    def P(x, y):  # 以中心縮放的座標
        return (S / 2 + (x - S / 2) * k, S / 2 + (y - S / 2) * k)
    # 星星
    import random
    rnd = random.Random(7)
    for _ in range(70):
        x, y = rnd.random() * S, rnd.random() * S * 0.55
        r = rnd.choice([1.5, 2, 2.5, 3])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, rnd.randint(90, 220)))
    # 遠方城市
    rnd = random.Random(3)
    x = 0
    while x < S:
        w = rnd.randint(40, 110); h = rnd.randint(80, 260)
        d.rectangle([x, S * 0.80 - h * k, x + w, S], fill=(22, 14, 44, 255))
        for wy in range(int(S * 0.80 - h * k) + 14, S, 26):
            for wx in range(x + 8, x + w - 8, 18):
                if rnd.random() < 0.35:
                    d.rectangle([wx, wy, wx + 7, wy + 10], fill=(255, 214, 140, 150))
        x += w + rnd.randint(4, 16)
    # 霓虹 101（右邊）
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    cx, base = 735, 830
    pts_l, pts_r = [], []
    y = base
    tiers = [(120, 95), (86, 20)] + [(92, 58)] * 8
    widths = [150, 100] + [104] * 8
    for (h, _), w in zip(tiers, widths):
        pts_l += [(cx - w / 2, y), (cx - w / 2 - 10 if h == 58 else cx - w / 2, y - h)]
        y -= h
    outline = []
    y = base
    # 底座
    g.rectangle([P(cx - 80, base - 110), P(cx + 80, base)], outline=(110, 240, 255, 255), width=int(10 * k))
    y = base - 110
    for i in range(8):
        h = 58
        a, b = P(cx - 44, y), P(cx + 44, y)
        c, e = P(cx + 56, y - h), P(cx - 56, y - h)
        g.polygon([a, b, c, e], outline=(110, 240, 255, 255), width=int(9 * k))
        y -= h
    g.rectangle([P(cx - 30, y - 50), P(cx + 30, y)], outline=(110, 240, 255, 255), width=int(9 * k))
    g.line([P(cx, y - 50), P(cx, y - 150)], fill=(110, 240, 255, 255), width=int(10 * k))
    bl = glow.filter(ImageFilter.GaussianBlur(14 * k))
    img.paste(bl, (0, 0), bl); img.paste(bl, (0, 0), bl); img.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(img, 'RGBA')
    # 速度線
    for i, (yy, ln, a) in enumerate([(395, 330, 200), (450, 260, 160), (505, 360, 190), (560, 230, 140), (615, 300, 170)]):
        x1 = 90 + i * 18
        d.line([P(x1, yy), P(x1 + ln, yy)], fill=(255, 180, 90, a), width=int(12 * k))
    # 往前衝的人（粉紅到橘的剪影）
    run = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    r = ImageDraw.Draw(run)
    col = (255, 70, 130, 255)
    W = int(40 * k)
    def limb(a, b, w=W):
        r.line([P(*a), P(*b)], fill=col, width=w)
        for q in (a, b):
            qq = P(*q); rr = w / 2
            r.ellipse([qq[0] - rr, qq[1] - rr, qq[0] + rr, qq[1] + rr], fill=col)
    hip, neck, head = (470, 560), (545, 400), (585, 335)
    limb(hip, neck, int(56 * k))
    hh = P(*head); hr = 46 * k
    r.ellipse([hh[0] - hr, hh[1] - hr, hh[0] + hr, hh[1] + hr], fill=col)
    limb(neck, (640, 450)); limb((640, 450), (700, 390))           # 前手
    limb(neck, (470, 455)); limb((470, 455), (395, 500))           # 後手
    limb(hip, (585, 630)); limb((585, 630), (560, 760))            # 前腳
    limb((560, 760), (610, 768), int(30 * k))
    limb(hip, (405, 650)); limb((405, 650), (300, 640))            # 後腳往後踢
    # 漸層：粉紅 → 橘
    grad = Image.new('RGBA', (S, S))
    gp = grad.load()
    for y in range(S):
        c = lerp((255, 60, 150), (255, 170, 60), y / S)
        for x in range(S):
            gp[x, y] = c + (255,)
    run_col = Image.composite(grad, Image.new('RGBA', (S, S), (0, 0, 0, 0)), run.split()[3])
    rg = run.filter(ImageFilter.GaussianBlur(18 * k))
    img.paste((255, 90, 150), (0, 0), rg.split()[3].point(lambda v: int(v * 0.8)))
    img.paste(run_col, (0, 0), run_col)
    # 「狂奔」
    d = ImageDraw.Draw(img, 'RGBA')
    f = ImageFont.truetype(FONT, int(235 * k), index=3)
    tx, ty = P(86, 700)
    txt = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    t = ImageDraw.Draw(txt)
    t.text((tx, ty), '狂奔', font=f, fill=(255, 255, 255, 255), stroke_width=int(10 * k), stroke_fill=(20, 10, 40, 255))
    tg = txt.filter(ImageFilter.GaussianBlur(16 * k))
    img.paste((90, 230, 255), (0, 0), tg.split()[3].point(lambda v: int(v * 0.75)))
    img.paste(txt, (0, 0), txt)
    return img


def save(img, path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path, optimize=True)


def rounded(img, rad):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], radius=rad, fill=255)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0)); out.paste(img, (0, 0), m); return out


if __name__ == '__main__':
    full = draw_logo(1.0)
    safe = draw_logo(0.8)
    save(full, os.path.join(ROOT, 'icons/icon-512.png'), 512)
    save(full, os.path.join(ROOT, 'icons/icon-192.png'), 192)
    save(full, os.path.join(ROOT, 'icons/apple-touch-icon.png'), 180)
    save(safe, os.path.join(ROOT, 'icons/icon-maskable-512.png'), 512)
    save(rounded(full, 180), os.path.join(ROOT, 'icons/logo.png'), 256)
    # Android：新的資源名稱（ic_launcher_nr）讓三星桌面一定會換掉快取的舊圖示；8.0 以上用可調整圖示，整個填滿
    fg = draw_logo(0.6)
    for name, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        d = os.path.join(ROOT, f'android/app/src/main/res/mipmap-{name}')
        old = os.path.join(d, 'ic_launcher.png')
        if os.path.exists(old): os.remove(old)
        save(rounded(full, 180), os.path.join(d, 'ic_launcher_nr.png'), px)
        save(fg, os.path.join(d, 'ic_launcher_nr_fg.png'), px * 108 // 48)
    d = os.path.join(ROOT, 'android/app/src/main/res/mipmap-anydpi-v26'); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'ic_launcher_nr.xml'), 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_nr_bg" />\n    <foreground android:drawable="@mipmap/ic_launcher_nr_fg" />\n</adaptive-icon>\n')
    d = os.path.join(ROOT, 'android/app/src/main/res/values'); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'ic_launcher_nr.xml'), 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_nr_bg">#0A0822</color>\n</resources>\n')
    print('ok')
