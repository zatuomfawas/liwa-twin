"""Falaj Arabic: a geometric Kufi on the same grid, stroke and cuts as the Latin.

Each letter is drawn in its four joining forms (isolated, initial, medial, final). Joining
strokes run along the baseline and reach the edge of the glyph exactly, so letters flow into
one another. The browser picks the right form through the font's init/medi/fina rules.
"""
import pathops
from falaj import G, Line, box, poly, stadium, MITER, BIG

TH = 380        # height of a tooth (ب ت ن ي س ...)
AH = 740        # height of alef, lam, kaf, tah
LP = 300        # height of a loop (م ف ق و ه ...)
BD = -250       # bottom of tails and bowls
SB = 44         # side bearing where a letter does not join: about a fifth of a word space each side
R = 90          # corner radius
OVERLAP = 12    # how far a joining stroke reaches under its neighbour


# ------------------------------------------------------------------ shared parts
def base(g, x0, x1):
    g.s(Line(x0, g.t).to(x1, g.t))


def dots(g, cx, y, n, below=False):
    """n square dots centred on cx; above: bottoms at y; below: tops at y"""
    d = g.w * 1.0; gap = d * 0.42                 # Kufi dots: one stroke square
    y0 = y - d if below else y
    if n == 1:
        g.ink(box(cx - d / 2, y0, cx + d / 2, y0 + d))
    elif n == 2:
        for c in (cx - d / 2 - gap / 2, cx + d / 2 + gap / 2):
            g.ink(box(c - d / 2, y0, c + d / 2, y0 + d))
    else:
        dots(g, cx, y, 2, below)
        y1 = y0 - d - gap * .7 if below else y0 + d + gap * .7
        g.ink(box(cx - d / 2, y1, cx + d / 2, y1 + d))


def hamza_shape(w, s=1.0):
    """a small hook with a foot: the hamza, drawn at scale s"""
    h = G(w / s); r = 82
    h.s(Line(r + r * .64, 2 * r + h.t - 4).arc(r, r + h.t, r, 40, 270).to(2 * r + 60, h.t))
    h.cut(box(-BIG, 2 * r + h.t - 8, BIG, BIG))
    return h.done().transform(s, 0, 0, s, 0, 0)


def hamza_at(g, cx, y, s=0.56):
    hz = hamza_shape(g.w * 0.86, s); x0, y0, x1, y1 = hz.bounds
    g.ink(hz.transform(1, 0, 0, 1, cx - (x0 + x1) / 2, y - y0))


def tooth(g, x, h=TH):
    g.s(Line(x, g.t).to(x, h))


def loop(g, x0, x1, h=LP, y0=0):
    t = g.t; g.s(stadium(x0, y0 + t, x1, y0 + h - t, 110))


def u_bowl(g, x0, x1, top_left, right_to):
    """a bowl dipping below the baseline: down the left arm, round the bottom, up to right_to"""
    t = g.t; r = (x1 - x0) / 2
    g.s(Line(x0, top_left).to(x0, BD + t + r).arc(x0 + r, BD + t + r, r, 180, 360).to(x1, right_to))


# ------------------------------------------------------------------ letters: each returns its advance
def alef_isol(g):
    x = SB + g.t; g.s(Line(x, 0).to(x, AH)); return 2 * SB + g.w


def alef_fina(g):
    x = SB + g.t; W = x + 150; g.s(Line(x, AH).to(x, g.t).to(W, g.t)); return W


def beh_init(g):
    W = 320; x = W - SB - g.t; g.s(Line(x, TH).to(x, g.t).to(0, g.t)); return W, x


def beh_medi(g):
    W = 300; base(g, 0, W); tooth(g, W / 2); return W, W / 2


def beh_fina(g):
    t = g.t; W = 620; x0 = SB + t
    g.s(Line(W, t).to(x0 + R, t).arc(x0 + R, t + R, R, 270, 180).to(x0, .72 * TH)); return W, (x0 + W) / 2


def beh_isol(g):
    t = g.t; W = 660; x0 = SB + t; x1 = W - SB - t
    g.s(Line(x0, .72 * TH).to(x0, t + R).arc(x0 + R, t + R, R, 180, 270).to(x1 - R, t).arc(x1 - R, t + R, R, 270, 360).to(x1, TH))
    return W, (x0 + x1) / 2


def noon_isol(g):
    t = g.t; W = 450; x0 = SB + t; x1 = W - SB - t
    u_bowl(g, x0, x1, .62 * TH, TH); return W, (x0 + x1) / 2


def noon_fina(g):
    t = g.t; W = 500; x0 = SB + t; x1 = W - 130
    u_bowl(g, x0, x1, .62 * TH, t); base(g, x1, W); return W, (x0 + x1) / 2


def yeh_fina(g, hook=False):
    """the long bowl below the baseline that sweeps left and turns up: ى ي ئ final and isolated"""
    t = g.t; W = round(690 + 3.2 * (g.w - 84)); xl = SB + t; yb = BD + t; r = 100   # wider when heavier, so the dots stay clear
    xc = W - 170
    p = Line(W, t) if not hook else Line(W - SB - t, .58 * TH).to(W - SB - t, t + R).arc(W - SB - t - R, t + R, R, 0, -90)
    p.to(xc, t).arc(xc, t - r, r, 90, 180).to(xc - r, yb + r).arc(xc - 2 * r, yb + r, r, 0, -90)
    p.to(xl + r, yb).arc(xl + r, yb + r, r, 270, 180).to(xl, yb + r + 70)
    g.s(p)
    return W, (xl + xc - r) / 2


def yeh_isol(g): return yeh_fina(g, hook=True)


def hah_head(g, xr, top=TH + 60):
    """the diagonal head of ح ج خ, from the top left down to xr on the baseline"""
    t = g.t; xl = xr - 250
    g.s(Line(xl - 24, top + 40).to(xr, t), cut=box(-BIG, top, BIG, BIG))
    return xl


def hah_init(g):
    t = g.t; W = 400; xr = W - SB - t
    xl = hah_head(g, xr); base(g, 0, xr); g.cut(box(xr + t, -BIG, BIG, BIG)); return W, (xl + xr) / 2


def hah_medi(g):
    t = g.t; W = 400; xr = W - 90
    xl = hah_head(g, xr); base(g, 0, W); return W, (xl + xr) / 2


def open_bowl(g, x, ytop, rb):
    """a bowl hanging from (x, ytop): round the left and the bottom, ending in a level cut low on the right"""
    cy = ytop - rb
    g.s(Line(x, ytop).arc(x, cy, rb, 90, 310))
    g.cut(box(x + 1, cy - .86 * rb, BIG, cy + 1))
    return cy


def hah_isol(g):
    t = g.t; W = 520; xr = W - SB - t - 30
    xl = hah_head(g, xr, TH + 80); open_bowl(g, xr, t, 175)
    return W, xr - 70


def hah_fina(g):
    t = g.t; W = 560; xr = W - 120
    xl = hah_head(g, xr, TH + 80); base(g, xr, W); open_bowl(g, xr, t, 175)
    return W, xr - 70


def dal_shape(g, x0, x1, W=None):
    t = g.t; r = 110
    p = Line(x0 + 70, TH - t).to(x1 - r, TH - t).arc(x1 - r, TH - t - r, r, 90, 0).to(x1, t + r).arc(x1 - r, t + r, r, 0, -90).to(x0, t)
    g.s(p)
    if W:
        base(g, x1 - r, W)


def dal_isol(g):
    # the foot ends in an upright cut at x0, so the side bearing is measured from there
    W = 400 - g.t; dal_shape(g, SB, W - SB - g.t); return W, W / 2


def dal_fina(g):
    W = 430 - g.t; dal_shape(g, SB, W - 120, W); return W, W / 2 - 20


def reh_shape(g, x, top):
    t = g.t; r = 120
    g.s(Line(x, top).to(x, BD + t + r).arc(x - r, BD + t + r, r, 0, -90).to(x - r - 70, BD + t))


def reh_isol(g):
    W = 330; x = W - SB - g.t; reh_shape(g, x, .62 * TH); return W, x


def reh_fina(g):
    W = 340; x = W - 140; reh_shape(g, x, .5 * TH); base(g, x, W); return W, x


TS = .74 * TH   # teeth of س ش
def seen_teeth(g, xs):
    for x in xs:
        tooth(g, x, TS)


def seen_init(g):
    t = g.t; W = 430; x3 = W - SB - t; xs = (x3 - 260, x3 - 130, x3)
    seen_teeth(g, xs); base(g, 0, x3); return W, xs[1]


def seen_medi(g):
    W = 420; xs = (80, 210, 340); seen_teeth(g, xs); base(g, 0, W); return W, xs[1]


def seen_fina(g, join=True):
    t = g.t; W = 760 if join else 730; x0 = SB + t; x1 = x0 + 240
    xs = (x1 + 120, x1 + 250, x1 + 380) if join else (x1 + 110, x1 + 240, W - SB - t)
    u_bowl(g, x0, x1, .56 * TH, t); seen_teeth(g, xs); base(g, x1, W if join else xs[-1]); return W, xs[1]


def seen_isol(g): return seen_fina(g, join=False)


def sad_body(g, xt, xa, xb):
    """the small tooth and flat loop of ص ض"""
    t = g.t; tooth(g, xt, .5 * TH); g.s(stadium(xa, t, xb, 250 - t, 110)); base(g, xt, xa + 20)


def sad_init(g):
    W = 560; xb = W - SB - g.t; sad_body(g, 90, 170, xb); base(g, 0, 94); return W, (170 + xb) / 2


def sad_medi(g):
    W = 520; sad_body(g, 70, 150, W - 50); base(g, 0, W); return W, (150 + W - 50) / 2


def sad_fina(g, join=True):
    t = g.t; W = 820 if join else 790; x0 = SB + t; x1 = x0 + 240; xb = W - 50 if join else W - SB - t
    u_bowl(g, x0, x1, .56 * TH, t); sad_body(g, x1 + 60, x1 + 130, xb)
    base(g, x1, x1 + 140)
    if join:
        base(g, xb - 60, W)
    return W, (x1 + 130 + xb) / 2


def sad_isol(g): return sad_fina(g, join=False)


def tah_body(g, xa, xb):
    t = g.t; g.s(stadium(xa, t, xb, 250 - t, 110)); g.s(Line(xa + 70, t).to(xa + 70, AH))


def tah_form(g, left, right):
    t = g.t; W = 500 + (40 if left else SB) + (40 if right else SB)
    xa = (40 if left else SB + t); xb = W - (40 if right else SB + t)
    tah_body(g, xa, xb)
    if left: base(g, 0, xa + 20)
    if right: base(g, xb - 60, W)
    return W, xa + 260


def ain_head(g, xh, top):
    """the open curve that heads ع غ: opens to the upper right"""
    t = g.t; r = 112
    g.s(Line(xh + r * .8, top - t - r + r * .6).arc(xh, top - t - r, r, 37, 270))
    g.cut(box(xh, top - t - r - 4, BIG, top - t - r + r * .6))
    return top - t - 2 * r


def ain_init(g):
    """an open c sitting on the baseline, which runs on under it"""
    t = g.t; rc = 124; W = 380; xc = W - SB - rc - 40; cy = t + rc
    g.s(Line(xc + rc, cy).arc(xc, cy, rc, 0, 270)); g.cut(box(xc, cy - 1, BIG, cy + rc * .42))
    base(g, 0, xc + rc + 40)
    return W, xc


def ain_loop(g, x0, x1):
    t = g.t; g.s(Line(x0, TH - t).to(x1, TH - t).to(x1 - 70, t).to(x0 + 70, t).close())


def ain_medi(g):
    W = 360; ain_loop(g, 60, W - 60); base(g, 0, W); return W, W / 2


def ain_fina(g):
    t = g.t; W = 560; x0, x1 = 160, 460
    ain_loop(g, x0, x1); base(g, x1 - 70, W); open_bowl(g, x0 + 70, t, 160)
    return W, (x0 + x1) / 2


def ain_isol(g):
    t = g.t; W = 500; xh = W - SB - t - 116
    yb = ain_head(g, xh, TH + 200); open_bowl(g, xh, yb, (yb - (BD + t)) / 2)
    return W, xh


def heh_isol(g):
    t = g.t; W = 400; loop(g, SB + t, W - SB - t, TH); return W, W / 2


def heh_init(g):
    t = g.t; W = 360; x0, x1 = 90, W - SB - t
    g.s(stadium(x0, t, x1, 460 - t, 120)); g.s(Line(x0, 230).to(x1, 230)); base(g, 0, x0 + 20); return W, (x0 + x1) / 2


def heh_medi(g):
    t = g.t; W = 360; x0, x1 = 70, W - 70
    g.s(stadium(x0, t, x1, 300 - t, 100)); g.s(stadium(x0 + 26, -210 + t, x1 - 26, t, 80)); base(g, 0, W); return W, W / 2


def heh_fina(g):
    t = g.t; W = 440; x0 = SB + t; x1 = 300
    g.s(stadium(x0, t, x1, LP - t, 105)); g.s(Line(x1, LP + 70).to(x1, t)); base(g, x1, W); return W, (x0 + x1) / 2


def meem_init(g):
    t = g.t; W = 340; x0, x1 = 60, W - SB - t; loop(g, x0, x1, 260); base(g, 0, x0 + 20); return W, (x0 + x1) / 2


def meem_medi(g):
    t = g.t; W = 330; x0, x1 = 50, W - 50; loop(g, x0, x1, 260); base(g, 0, W); return W, W / 2


def meem_fina(g, join=True):
    t = g.t; W = 370 if join else 340; x0 = SB + t; x1 = W - (60 if join else SB + t)
    loop(g, x0, x1, 260); g.s(Line(x0, 140).to(x0, BD))
    if join: base(g, x1 - 30, W)
    return W, (x0 + x1) / 2


def meem_isol(g): return meem_fina(g, join=False)


def feh_init(g):
    t = g.t; W = 330; x0, x1 = 60, W - SB - t; loop(g, x0, x1, LP); base(g, 0, x0 + 20); return W, (x0 + x1) / 2


def feh_medi(g):
    W = 320; loop(g, 50, W - 50, LP); base(g, 0, W); return W, W / 2


def feh_fina(g, join=True):
    t = g.t; W = 700 if join else 670; x0 = SB + t; xa = W - 290 if join else W - SB - t - 220; xb = xa + 220
    loop(g, xa, xb, LP)
    g.s(Line(xa + 20, t).to(x0 + R, t).arc(x0 + R, t + R, R, 270, 180).to(x0, .6 * TH))
    if join: base(g, xb - 30, W)
    return W, (xa + xb) / 2


def feh_isol(g): return feh_fina(g, join=False)


def qaf_fina(g, join=True):
    t = g.t; W = 540 if join else 510; x0 = SB + t; xa = W - 290 if join else W - SB - t - 220; xb = xa + 220
    loop(g, xa, xb, LP)
    r = (xa + 40 - x0) / 2
    g.s(Line(xa + 40, t + 10).to(xa + 40, BD + t + r).arc(xa + 40 - r, BD + t + r, r, 0, -180).to(x0, .45 * TH))
    if join: base(g, xb - 30, W)
    return W, (xa + xb) / 2


def qaf_isol(g): return qaf_fina(g, join=False)


def waw_fina(g, join=True):
    t = g.t; W = 400 if join else 360; x0 = SB + t; x1 = x0 + 220; r = 110
    loop(g, x0, x1, LP)
    g.s(Line(x1, 150).to(x1, BD + t + r).arc(x1 - r, BD + t + r, r, 0, -90).to(x1 - r - 90, BD + t))
    if join: base(g, x1, W)
    return W, (x0 + x1) / 2


def waw_isol(g): return waw_fina(g, join=False)


def kaf_init(g, join_right=False):
    t = g.t; W = 420 if not join_right else 400; xb = W - SB - t if not join_right else W - 90; xv = xb - 290
    g.s(Line(xb, AH * .84 + 60).to(xv, TH * .72).to(xb, t), cut=None)
    g.cut(box(-BIG, AH * .84, BIG, BIG)); g.cut(box(xb + t, -BIG, BIG, BIG) if not join_right else box(-BIG, -BIG, -BIG + 1, -BIG + 1))
    base(g, 0, xb if not join_right else W)
    return W, xv


def kaf_medi(g): return kaf_init(g, join_right=True)


def kaf_mark(g, cx, cy):
    hz = hamza_shape(g.w * 0.86, 0.5); x0, y0, x1, y1 = hz.bounds
    g.ink(hz.transform(1, 0, 0, 1, cx - (x0 + x1) / 2, cy - (y0 + y1) / 2))


def kaf_fina(g, join=True):
    t = g.t; W = 620 if join else 580; x0 = SB + t; xs = W - (120 if join else SB + t)
    g.s(Line(xs, AH).to(xs, t).to(x0 + R, t).arc(x0 + R, t + R, R, 270, 180).to(x0, .62 * TH))
    if join: base(g, xs, W)
    kaf_mark(g, (x0 + xs) / 2 + 10, TH * .62)
    return W, (x0 + xs) / 2


def kaf_isol(g): return kaf_fina(g, join=False)


def lam_init(g):
    W = 230; x = W - SB - g.t; g.s(Line(x, AH).to(x, g.t).to(0, g.t)); return W, x


def lam_medi(g):
    W = 220; base(g, 0, W); g.s(Line(W / 2, g.t).to(W / 2, AH)); return W, W / 2


def lam_fina(g, join=True):
    t = g.t; W = 440 if join else 400; x0 = SB + t; xs = W - (120 if join else SB + t); r = (xs - x0) / 2
    g.s(Line(xs, AH).to(xs, BD + t + r).arc(xs - r, BD + t + r, r, 0, -180).to(x0, .45 * TH))
    if join: base(g, xs, W)
    return W, xs


def lam_isol(g): return lam_fina(g, join=False)


def lamalef(g, join=True, top=None):
    """lam on the right, alef slanting in from the top left; they meet on the baseline"""
    t = g.t; W = 560 if join else 520; xr = W - (130 if join else SB + t); xm = xr - 190; xl = SB + t + 20
    g.s(Line(xr, AH).to(xr, t).to(xm, t).to(xl - 60, AH + 50))
    g.cut(box(-BIG, AH, BIG, BIG))
    if join: base(g, xr, W)
    if top == 'hamza': hamza_at(g, xl - 10, AH + 70)
    if top == 'hamzabelow': hamza_at(g, xm - 40, -210)
    if top == 'madda': g.s(Line(xl - 150, AH + 110).to(xl + 90, AH + 110))
    return W, xl


def alef_with(fn_alef, top):
    def f(g):
        W = fn_alef(g); x = SB + g.t
        if top == 'hamza': hamza_at(g, x + 12, AH + 64)
        if top == 'hamzabelow': hamza_at(g, x + 12, -200)
        if top == 'madda': g.s(Line(x - 110, AH + 110).to(x + 110, AH + 110))
        return W
    return f


def hamza_isol(g):
    hz = hamza_shape(g.w, 0.86); x0, y0, x1, y1 = hz.bounds
    g.ink(hz.transform(1, 0, 0, 1, SB - x0, -y0)); return round(x1 - x0 + 2 * SB)


def tatweel(g): base(g, 0, 220); return 220


# ------------------------------------------------------------------ the letter table
def letter(fn, dot=None, n=0, below=False, at=None, extra=None):
    """wrap a form: dots placed over its centre (or at a fixed height) and any extra mark"""
    def f(g):
        res = fn(g)
        W, cx = res if isinstance(res, tuple) else (res, None)
        if n:
            if at is not None:
                y = at
            else:
                y = (-.62 * g.w if below else TH + g.w * .8)
            # keep the dots inside the letter's own width, so they never reach over a neighbour
            d = g.w; half = d / 2 if n == 1 else d + d * .21
            x = min(max(cx + (dot or 0), half + 12), W - half - 12)
            dots(g, x, y, n, below)
        if extra:
            extra(g, min(max(cx, 80), W - 80))      # a mark (hamza, kaf's stroke) stays inside the letter too
        return W
    return f


def forms(name, uni, isol, init=None, medi=None, fina=None):
    return (name, uni, isol, init, medi, fina)


def bowl_dots_above(fn, n):
    return letter(fn, n=n, at=TH * .36)


def bowl_dots_below(fn, n):
    return letter(fn, n=n, below=True, at=-60)


LETTERS = [
    forms('alef', 0x627, alef_isol, fina=alef_fina),
    forms('alefHamzaabove', 0x623, alef_with(alef_isol, 'hamza'), fina=alef_with(alef_fina, 'hamza')),
    forms('alefHamzabelow', 0x625, alef_with(alef_isol, 'hamzabelow'), fina=alef_with(alef_fina, 'hamzabelow')),
    forms('alefMadda', 0x622, alef_with(alef_isol, 'madda'), fina=alef_with(alef_fina, 'madda')),
    forms('beh', 0x628, bowl_dots_below(beh_isol, 1), letter(beh_init, n=1, below=True), letter(beh_medi, n=1, below=True), bowl_dots_below(beh_fina, 1)),
    forms('teh', 0x62A, bowl_dots_above(beh_isol, 2), letter(beh_init, n=2), letter(beh_medi, n=2), bowl_dots_above(beh_fina, 2)),
    forms('theh', 0x62B, bowl_dots_above(beh_isol, 3), letter(beh_init, n=3), letter(beh_medi, n=3), bowl_dots_above(beh_fina, 3)),
    forms('noon', 0x646, letter(noon_isol, n=1, at=TH * .5), letter(beh_init, n=1), letter(beh_medi, n=1), letter(noon_fina, n=1, at=TH * .5)),
    forms('yeh', 0x64A, letter(yeh_isol, n=2, at=-30, below=True, dot=-14), letter(beh_init, n=2, below=True), letter(beh_medi, n=2, below=True), letter(yeh_fina, n=2, at=-30, below=True, dot=-14)),
    forms('alefMaksura', 0x649, letter(yeh_isol), letter(beh_init), letter(beh_medi), letter(yeh_fina)),
    forms('yehHamzaabove', 0x626, letter(yeh_isol, extra=lambda g, cx: hamza_at(g, cx + 140, 140)),
          letter(beh_init, extra=lambda g, cx: hamza_at(g, cx, TH + 60)), letter(beh_medi, extra=lambda g, cx: hamza_at(g, cx, TH + 60)),
          letter(yeh_fina, extra=lambda g, cx: hamza_at(g, cx + 140, 140))),
    forms('jeem', 0x62C, letter(hah_isol, n=1, at=-90), letter(hah_init, n=1, below=True), letter(hah_medi, n=1, below=True), letter(hah_fina, n=1, at=-90)),
    forms('hah', 0x62D, letter(hah_isol), letter(hah_init), letter(hah_medi), letter(hah_fina)),
    forms('khah', 0x62E, letter(hah_isol, n=1, at=TH + 150, dot=-80), letter(hah_init, n=1, at=TH + 130), letter(hah_medi, n=1, at=TH + 130), letter(hah_fina, n=1, at=TH + 150, dot=-80)),
    forms('dal', 0x62F, letter(dal_isol), fina=letter(dal_fina)),
    forms('thal', 0x630, letter(dal_isol, n=1, at=TH + 70), fina=letter(dal_fina, n=1, at=TH + 70)),
    forms('reh', 0x631, letter(reh_isol), fina=letter(reh_fina)),
    forms('zain', 0x632, letter(reh_isol, n=1, at=TH * .7, dot=0), fina=letter(reh_fina, n=1, at=TH * .62)),
    forms('seen', 0x633, letter(seen_isol), letter(seen_init), letter(seen_medi), letter(seen_fina)),
    forms('sheen', 0x634, letter(seen_isol, n=3, at=TS + 70), letter(seen_init, n=3, at=TS + 70), letter(seen_medi, n=3, at=TS + 70), letter(seen_fina, n=3, at=TS + 70)),
    forms('sad', 0x635, letter(sad_isol), letter(sad_init), letter(sad_medi), letter(sad_fina)),
    forms('dad', 0x636, letter(sad_isol, n=1, at=320), letter(sad_init, n=1, at=320), letter(sad_medi, n=1, at=320), letter(sad_fina, n=1, at=320)),
    forms('tah', 0x637, letter(lambda g: tah_form(g, False, False)), letter(lambda g: tah_form(g, True, False)),
          letter(lambda g: tah_form(g, True, True)), letter(lambda g: tah_form(g, False, True))),
    forms('zah', 0x638, letter(lambda g: tah_form(g, False, False), n=1, at=330), letter(lambda g: tah_form(g, True, False), n=1, at=330),
          letter(lambda g: tah_form(g, True, True), n=1, at=330), letter(lambda g: tah_form(g, False, True), n=1, at=330)),
    forms('ain', 0x639, letter(ain_isol), letter(ain_init), letter(ain_medi), letter(ain_fina)),
    forms('ghain', 0x63A, letter(ain_isol, n=1, at=TH + 190), letter(ain_init, n=1, at=2 * 124 + 140), letter(ain_medi, n=1, at=TH + 70), letter(ain_fina, n=1, at=TH + 70)),
    forms('feh', 0x641, letter(feh_isol, n=1, at=LP + 70), letter(feh_init, n=1, at=LP + 70), letter(feh_medi, n=1, at=LP + 70), letter(feh_fina, n=1, at=LP + 70)),
    forms('qaf', 0x642, letter(qaf_isol, n=2, at=LP + 70), letter(feh_init, n=2, at=LP + 70), letter(feh_medi, n=2, at=LP + 70), letter(qaf_fina, n=2, at=LP + 70)),
    forms('kaf', 0x643, letter(kaf_isol), letter(kaf_init), letter(kaf_medi), letter(kaf_fina)),
    forms('lam', 0x644, letter(lam_isol), letter(lam_init), letter(lam_medi), letter(lam_fina)),
    forms('meem', 0x645, letter(meem_isol), letter(meem_init), letter(meem_medi), letter(meem_fina)),
    forms('heh', 0x647, letter(heh_isol), letter(heh_init), letter(heh_medi), letter(heh_fina)),
    forms('tehMarbuta', 0x629, letter(heh_isol, n=2, at=LP + 70), fina=letter(heh_fina, n=2, at=LP + 70)),
    forms('waw', 0x648, letter(waw_isol), fina=letter(waw_fina)),
    forms('wawHamzaabove', 0x624, letter(waw_isol, extra=lambda g, cx: hamza_at(g, cx, LP + 60)), fina=letter(waw_fina, extra=lambda g, cx: hamza_at(g, cx, LP + 60))),
]
LAMALEF = [('lam_alef', None), ('lam_alefHamzaabove', 'hamza'), ('lam_alefHamzabelow', 'hamzabelow'), ('lam_alefMadda', 'madda')]


def arabic_comma(g):
    from falaj import P_comma, turned
    turned(P_comma, g, -1, -1, 0, 250)
    x0 = g.shape.bounds[0]; g.shape = g.shape.transform(1, 0, 0, 1, SB - x0, 0)


def arabic_semicolon(g):
    """a turned comma over a square dot on the baseline"""
    from falaj import P_comma, turned
    turned(P_comma, g, -1, -1, 0, 330); g.dot(0, 0)
    x0 = g.shape.bounds[0]; g.shape = g.shape.transform(1, 0, 0, 1, SB - x0, 0)


def arabic_question(g):
    from falaj import P_question, turned
    turned(P_question, g, -1, 1, 0, 0)


def arabic_glyphs(w):
    """name -> (outline, advance, unicodes), plus the joining rules as feature code"""
    out = {}

    def add(name, fn, uni=None):
        g = G(w); W = fn(g)
        if isinstance(W, tuple): W = W[0]
        p = g.done()
        if name.endswith(('.init', '.medi')) or name == 'tatweel':
            # the joining stroke runs a little past the left edge, under the next letter, so the two
            # outlines overlap and no hairline of light shows at the join when set large
            p = pathops.op(p, box(-OVERLAP, 0, 1, w), pathops.PathOp.UNION)
        out[name] = (p, round(W), [uni] if uni else [])

    init, medi, fina = [], [], []
    for name, uni, isol, ini, med, fin in LETTERS:
        add(name, isol, uni)
        if ini: add(name + '.init', ini); init.append(name)
        if med: add(name + '.medi', med); medi.append(name)
        if fin: add(name + '.fina', fin); fina.append(name)
    for name, top in LAMALEF:
        add(name, lambda g, top=top: lamalef(g, False, top))
        add(name + '.fina', lambda g, top=top: lamalef(g, True, top))
    add('hamza', hamza_isol, 0x621)
    add('tatweel', tatweel, 0x640)
    add('commaArabic', lambda g: (arabic_comma(g), round(g.shape.bounds[2] + SB))[1], 0x60C)
    add('semicolonArabic', lambda g: (arabic_semicolon(g), round(g.shape.bounds[2] + SB))[1], 0x61B)
    def q(g):
        arabic_question(g); x0, _, x1, _ = g.shape.bounds; g.shape = g.shape.transform(1, 0, 0, 1, SB - x0, 0)
        return round(x1 - x0 + 2 * SB)
    add('questionArabic', q, 0x61F)
    for u in range(0x64B, 0x653):                    # vowel marks: kept invisible rather than misplaced
        out[f'uni{u:04X}'] = (pathops.Path(), 0, [u])
    fea = ['feature init {'] + [f'  sub {n} by {n}.init;' for n in init] + ['} init;']
    fea += ['feature medi {'] + [f'  sub {n} by {n}.medi;' for n in medi] + ['} medi;']
    fea += ['feature fina {'] + [f'  sub {n} by {n}.fina;' for n in fina] + ['} fina;']
    fea += ['feature rlig {']
    for name, top in LAMALEF:
        alef = name.split('_')[1]
        fea += [f'  sub lam.init {alef}.fina by {name};', f'  sub lam.medi {alef}.fina by {name}.fina;']
    fea += ['} rlig;']
    marks = ' '.join(f'uni{u:04X}' for u in range(0x64B, 0x653))
    fea += [f'table GDEF {{ GlyphClassDef , , [{marks}], ; }} GDEF;']
    return out, '\n'.join(fea)
