"""ファビコンとOGP（シェア用）画像を作る。

使い方: python tools/make-images.py
Pillow と Windows の游ゴシック（C:/Windows/Fonts/YuGoth*.ttc）を使う。
出力: favicon.ico, img/icon-*.png, img/ogp-*.png
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'img')
GREEN = (31, 111, 92)
GREEN_DARK = (22, 82, 68)
GREEN_LIGHT = (232, 244, 239)
INK = (31, 42, 39)
WHITE = (255, 255, 255)
FONT_B = 'C:/Windows/Fonts/YuGothB.ttc'
FONT_M = 'C:/Windows/Fonts/YuGothM.ttc'


def draw_van(d, x, y, s, body, cut):
    """幅 s*690 くらいの軽バンの横向きシルエットを (x, y) を左上にして描く。"""
    def p(px, py):
        return (x + px * s, y + py * s)
    d.polygon([p(0, 360), p(0, 30), p(20, 0), p(520, 0), p(650, 160), p(690, 190), p(690, 360)], fill=body)
    # 窓
    d.rounded_rectangle([p(50, 45), p(270, 160)], radius=18 * s, fill=cut)
    d.polygon([p(310, 45), p(505, 45), p(600, 160), p(310, 160)], fill=cut)
    # タイヤ（車体を少し削ってから描く）
    for cx in (150, 550):
        d.ellipse([p(cx - 105, 370 - 105), p(cx + 105, 370 + 105)], fill=cut)
        d.ellipse([p(cx - 80, 370 - 80), p(cx + 80, 370 + 80)], fill=body)
        d.ellipse([p(cx - 32, 370 - 32), p(cx + 32, 370 + 32)], fill=cut)


def make_icon():
    n = 1024
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, n - 1, n - 1], radius=200, fill=GREEN)
    draw_van(d, 167, 260, 1.0, WHITE, GREEN)
    return im


def wrap(d, text, font, width):
    lines = []
    for para in text.split('\n'):
        line = ''
        for ch in para:
            if d.textlength(line + ch, font=font) > width and line:
                lines.append(line)
                line = ch
            else:
                line += ch
        lines.append(line)
    return lines


def make_ogp(name, title, sub):
    w, h = 1200, 630
    im = Image.new('RGB', (w, h), GREEN)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([40, 40, w - 40, h - 40], radius=28, fill=WHITE)
    d.rectangle([90, 100, 100, 250], fill=GREEN)

    f_title = ImageFont.truetype(FONT_B, 64)
    f_sub = ImageFont.truetype(FONT_M, 34)
    f_site = ImageFont.truetype(FONT_B, 32)

    y = 92
    for line in wrap(d, title, f_title, 960):
        d.text((130, y), line, font=f_title, fill=INK)
        y += 86
    y += 14
    for line in wrap(d, sub, f_sub, 960):
        d.text((130, y), line, font=f_sub, fill=GREEN_DARK)
        y += 50

    # 下の帯：アイコンとサイト名
    d.rounded_rectangle([40, h - 150, w - 40, h - 40], radius=28, fill=GREEN_LIGHT)
    d.rectangle([40, h - 150, w - 40, h - 120], fill=GREEN_LIGHT)
    icon = make_icon().resize((72, 72), Image.LANCZOS)
    im.paste(icon, (90, h - 131), icon)
    d.text((180, h - 113), '軽自動車 維持費シミュレーター', font=f_site, fill=GREEN_DARK)
    im.save(os.path.join(IMG, 'ogp-%s.png' % name), optimize=True)


def main():
    os.makedirs(IMG, exist_ok=True)
    icon = make_icon()
    for size in (32, 180, 192, 512):
        out = icon.resize((size, size), Image.LANCZOS)
        if size == 180:  # iOS は透過の角を黒にするので背景色で塗る
            bg = Image.new('RGB', (size, size), GREEN)
            bg.paste(out, (0, 0), out)
            out = bg
        out.save(os.path.join(IMG, 'icon-%d.png' % size), optimize=True)
    icon.resize((48, 48), Image.LANCZOS).save(
        os.path.join(ROOT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])

    make_ogp('top', '軽自動車の維持費を1分で計算', '13年・18年の重課、軽バン・軽トラにも対応\n税金・車検・ガソリン代まで、年間の維持費がわかる')
    make_ogp('every-da64v', 'エブリイ（DA64V）20年落ちの\n維持費は年13.6万円の見込み', '買って半年の車検代95,440円と、修理代60,390円の明細')
    make_ogp('kei-van-vs-passenger', '軽バンと乗用の軽、\n維持費はいくら違う？', '軽自動車税は貨物が年5,800円安い。重量税と自賠責は同じ')
    make_ogp('compare', '中古車どっちが得？\n2台の総額を比べる', '軽・普通車対応。税金・車検・ガソリン代込みで比較')
    make_ogp('chuko-kei-zeikin', '中古の軽を買うときの\n税金の裏技7つ', '4月1日・初度検査の月・車検の残りで差がつく')
    make_ogp('kei-vs-compact', '軽とコンパクトカー、\n維持費はいくら違う？', '税金・重量税・自賠責の差は年およそ3万円。中古で5年乗ると約15万円')
    make_ogp('shachuhaku-diy', '軽バンを車中泊仕様に\nDIYした費用は約3.5万円', '制振・断熱、荷室のフラット床、天井収納の材料と工具')
    make_ogp('juka-13-18','軽自動車の13年・18年の重課\nいつから？いくら上がる？', '初度検査年月でわかる早見表')


if __name__ == '__main__':
    main()
