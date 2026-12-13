"""Falaj: the typeface of Liwa Twin, drawn in code.

Every letter is a centre line made of straight lines and circular arcs, stroked to one width,
and every stroke ends in a level or upright cut, like a channel cut into the ground. Latin,
figures and Arabic (a geometric Kufi) share one square grid, so the two scripts read as one voice.

    python tools/type/falaj.py              # writes site/fonts/falaj-{light,regular,bold}.woff2
    python tools/type/falaj.py --otf out/   # also keeps .otf files to install and inspect

Needs: pip install fonttools brotli skia-pathops
"""
import math, sys, pathlib
import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString

UPM = 1000
X, CAP, ASC, DESC = 520, 700, 750, -215      # x-height, capitals, ascenders, descenders
OS = 10                                       # round shapes overshoot flat ones by this much
WEIGHTS = {'Light': (300, 58), 'Regular': (400, 84), 'Bold': (700, 116)}   # name: (CSS weight, stroke)
MITER, ROUND = pathops.LineJoin.MITER_JOIN, pathops.LineJoin.ROUND_JOIN


# ---------------------------------------------------------------- drawing tools
class Line:
    """A centre line: straight segments and circular arcs (angles in degrees, counter-clockwise)."""
    def __init__(self, x, y):
        self.p = pathops.Path(); self.p.moveTo(x, y); self.x, self.y = x, y

    def to(self, x, y):
        self.p.lineTo(x, y); self.x, self.y = x, y
        return self

    def arc(self, cx, cy, r, a0, a1):
        sx, sy = cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0))
        if abs(sx - self.x) > .5 or abs(sy - self.y) > .5:
            self.p.lineTo(sx, sy)
        n = max(1, math.ceil(abs(a1 - a0) / 90 - 1e-9))
        for i in range(n):
            t0 = math.radians(a0 + (a1 - a0) * i / n); t1 = math.radians(a0 + (a1 - a0) * (i + 1) / n)
            k = 4 / 3 * math.tan((t1 - t0) / 4) * r
            p0 = (cx + r * math.cos(t0), cy + r * math.sin(t0)); p3 = (cx + r * math.cos(t1), cy + r * math.sin(t1))
            c1 = (p0[0] - k * math.sin(t0), p0[1] + k * math.cos(t0)); c2 = (p3[0] + k * math.sin(t1), p3[1] - k * math.cos(t1))
            self.p.cubicTo(*c1, *c2, *p3)
        self.x, self.y = cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1))
        return self

    def close(self):
        self.p.close()
        return self


def stadium(x0, y0, x1, y1, r=None):
    """A closed rounded box as a centre line; r defaults to the largest that fits."""
    r = min((x1 - x0) / 2, (y1 - y0) / 2) if r is None else min(r, (x1 - x0) / 2, (y1 - y0) / 2)
    c = Line(x1 - r, y0).arc(x1 - r, y0 + r, r, -90, 0).to(x1, y1 - r).arc(x1 - r, y1 - r, r, 0, 90)
    c.to(x0 + r, y1).arc(x0 + r, y1 - r, r, 90, 180).to(x0, y0 + r).arc(x0 + r, y0 + r, r, 180, 270)
    return c.close()


def box(x0, y0, x1, y1):
    p = pathops.Path(); p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.close()
    return p


def poly(*pts):
    p = pathops.Path(); p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close()
    return p


class G:
    """One glyph being drawn: strokes, filled shapes, and cuts taken away at the end."""
    def __init__(self, w):
        self.w, self.t = w, w / 2
        self.shape = pathops.Path(); self.cuts = []

    def ink(self, p):
        self.shape = pathops.op(self.shape, p, pathops.PathOp.UNION)
        return self

    def s(self, line, join=MITER, w=None, cut=None):
        p = pathops.Path(line.p); p.stroke(w or self.w, pathops.LineCap.BUTT_CAP, join, 8)
        if cut is not None:                      # trim this stroke alone
            p = pathops.op(p, cut, pathops.PathOp.DIFFERENCE)
        return self.ink(p)

    def cut(self, p):
        self.cuts.append(p)
        return self

    def dot(self, cx, y0, size=None):
        d = size or self.w * 1.12
        return self.ink(box(cx - d / 2, y0, cx + d / 2, y0 + d))

    def done(self):
        out = self.shape
        for c in self.cuts:
            out = pathops.op(out, c, pathops.PathOp.DIFFERENCE)
        return out


# ---------------------------------------------------------------- Latin
N, O = 300, 328          # width of n and of o, centre line to centre line
BIG = 4000               # far enough to cut with


def rt(t): return X - t + OS          # top centre line of a round lowercase shape
def rb(t): return t - OS              # bottom centre line of a round lowercase shape


def g_o(g):
    t = g.t; g.s(stadium(0, rb(t), O, rt(t)))


def g_n(g, top=X):
    t = g.t; r = N / 2; cy = rt(t) - r
    g.s(Line(0, 0).to(0, top)); g.s(Line(0, cy).arc(r, cy, r, 180, 0).to(N, 0))


def g_h(g): g_n(g, ASC)


def g_m(g):
    t = g.t; M = 236; r = M / 2; cy = rt(t) - r
    g.s(Line(0, 0).to(0, X))
    g.s(Line(0, cy).arc(r, cy, r, 180, 0).to(M, 0)); g.s(Line(M, cy).arc(M + r, cy, r, 180, 0).to(2 * M, 0))


def g_u(g):
    t = g.t; r = N / 2; cy = rb(t) + r
    g.s(Line(N, 0).to(N, X)); g.s(Line(0, X).to(0, cy).arc(r, cy, r, 180, 360).to(N, X))


def g_b(g): g.s(Line(0, 0).to(0, ASC)); g_o(g)
def g_p(g): g.s(Line(0, DESC).to(0, X)); g_o(g)
def g_d(g): g.s(Line(O, 0).to(O, ASC)); g_o(g)
def g_q(g): g.s(Line(O, DESC).to(O, X)); g_o(g)


def g_c(g, open_top=28, open_bot=26):
    t = g.t; r = O / 2; cyt = rt(t) - r; cyb = rb(t) + r
    g_o(g)
    g.cut(box(r, cyb - r * math.sin(math.radians(open_bot)), BIG, cyt + r * math.sin(math.radians(open_top))))


def g_e(g):
    t = g.t; r = O / 2; cyb = rb(t) + r; ym = 268
    g_o(g); g.s(Line(0, ym).to(O, ym))
    g.cut(box(r, cyb - r * math.sin(math.radians(22)), BIG, ym - t - 0.5))


def g_a(g):
    t = g.t; W = 296; ra = W / 2; cy = rt(t) - ra; bt = 296; rbw = (bt - rb(t)) / 2
    g.s(Line(W, 0).to(W, cy).arc(W - ra, cy, ra, 0, 180))
    g.cut(box(-BIG, cy - 4, W - ra, cy + ra * math.sin(math.radians(32))))
    g.s(Line(W, bt).to(rbw, bt).arc(rbw, bt - rbw, rbw, 90, 270).to(W, rb(t)))


def g_g(g):
    t = g.t; r = 132
    g_o(g); g.s(Line(O, X).to(O, DESC + t + r).arc(O - r, DESC + t + r, r, 0, -90).to(36, DESC + t))


def g_s(g):
    t = g.t; R = (rt(t) - rb(t)) / 4; cx = R; yu = rt(t) - R; yl = rb(t) + R
    g.s(Line(cx + R, yu).arc(cx, yu, R, 0, 270))
    g.s(Line(cx, yl + R).arc(cx, yl, R, 90, -180))
    g.cut(box(cx, yu - 6, BIG, yu + R * math.sin(math.radians(34))))
    g.cut(box(-BIG, yl - R * math.sin(math.radians(34)), cx, yl + 6))


def g_r(g):
    t = g.t; r = 150; cy = rt(t) - r
    g.s(Line(0, 0).to(0, X)); g.s(Line(0, cy).arc(r, cy, r, 180, 90).to(r + 52, rt(t)))


def g_i(g): g.s(Line(0, 0).to(0, X)); g.dot(0, X + g.w * 0.95)


def g_j(g):
    t = g.t; r = 118
    g.s(Line(0, X).to(0, DESC + t + r).arc(-r, DESC + t + r, r, 0, -90).to(-r - 34, DESC + t)); g.dot(0, X + g.w * 0.95)


def g_l(g):
    t = g.t; r = 104
    g.s(Line(0, ASC).to(0, t + r).arc(r, t + r, r, 180, 270).to(r + 46, t))


def g_t(g):
    t = g.t; r = 104
    g.s(Line(0, 648).to(0, t + r).arc(r, t + r, r, 180, 270).to(r + 50, t)); g.s(Line(-108, X - t).to(170, X - t))


def g_f(g):
    t = g.t; r = 120
    g.s(Line(0, 0).to(0, ASC - t - r).arc(r, ASC - t - r, r, 180, 90).to(r + 58, ASC - t)); g.s(Line(-108, X - t).to(176, X - t))


def g_k(g):
    t = g.t; K = 300
    g.s(Line(0, 0).to(0, ASC))
    g.s(Line(K + 60, X + 74).to(0, 178)); g.s(Line(118, 279).to(K + 70, -80))
    g.cut(box(60, X, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def g_v(g, W=330):
    g.s(Line(-30, X + 90).to(W / 2, 0).to(W + 30, X + 90)); g.cut(box(-BIG, X, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def g_w(g):
    W = 520
    g.s(Line(-24, X + 90).to(W * .25, 0).to(W * .5, X + 40).to(W * .75, 0).to(W + 24, X + 90))
    g.cut(box(-BIG, X, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def g_x(g):
    W = 316
    g.s(Line(-40, X + 64).to(W + 40, -64)); g.s(Line(W + 40, X + 64).to(-40, -64))
    g.cut(box(-BIG, X, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def g_y(g):
    W = 330; k = (W / 2) / X
    g.s(Line(-30, X + 90).to(W / 2, 0), cut=box(-BIG, -BIG, BIG, 0))     # left arm stops on the baseline
    g.s(Line(W + 30, X + 90).to(W / 2 - k * (-DESC + 40), DESC - 40))
    g.cut(box(-BIG, X, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, DESC))


def g_z(g):
    t = g.t; W = 300
    g.s(Line(0, X - t).to(W, X - t).to(0, t).to(W, t))


# capitals
def cap_round(g, W=520, r=236):
    t = g.t; g.s(stadium(0, t - OS, W, CAP - t + OS, r))
    return t


def G_O(g): cap_round(g)


def G_C(g):
    t = cap_round(g); g.cut(box(260, 214, BIG, 486))


def G_G(g):
    t = cap_round(g); g.cut(box(260, 330, BIG, 486)); g.s(Line(300, 330 - t + t).to(520, 330 - t + t))


def G_Q(g):
    cap_round(g); g.s(Line(330, 170).to(600, -110)); g.cut(box(-BIG, -BIG, BIG, -70))


def G_D(g):
    t = g.t; W, r = 480, 236
    g.s(Line(0, 0).to(0, CAP)); g.s(Line(0, CAP - t).to(W - r, CAP - t).arc(W - r, CAP - t - r, r, 90, 0).to(W, t + r).arc(W - r, t + r, r, 0, -90).to(0, t))


def bowl(g, top, bot, W, r):
    g.s(Line(0, top).to(W - r, top).arc(W - r, top - r, r, 90, 0).to(W, bot + r).arc(W - r, bot + r, r, 0, -90).to(0, bot))


def G_B(g):
    t = g.t; g.s(Line(0, 0).to(0, CAP)); bowl(g, CAP - t, 372, 390, 150); bowl(g, 372, t, 430, 170)


def G_P(g):
    t = g.t; g.s(Line(0, 0).to(0, CAP)); bowl(g, CAP - t, 330, 430, 170)


def G_R(g):
    t = g.t; g.s(Line(0, 0).to(0, CAP)); bowl(g, CAP - t, 330, 430, 170)
    g.s(Line(200, 330).to(470, -90)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_E(g):
    t = g.t; g.s(Line(400, CAP - t).to(0, CAP - t).to(0, t).to(410, t)); g.s(Line(0, 362).to(360, 362))


def G_F(g):
    t = g.t; g.s(Line(400, CAP - t).to(0, CAP - t).to(0, 0)); g.s(Line(0, 362).to(360, 362))


def G_L(g):
    t = g.t; g.s(Line(0, CAP).to(0, t).to(390, t))


def G_T(g):
    t = g.t; g.s(Line(0, CAP - t).to(440, CAP - t)); g.s(Line(220, CAP - t).to(220, 0))


def G_H(g):
    g.s(Line(0, 0).to(0, CAP)); g.s(Line(460, 0).to(460, CAP)); g.s(Line(0, 362).to(460, 362))


def G_I(g): g.s(Line(0, 0).to(0, CAP))


def G_J(g):
    t = g.t; r = 170
    g.s(Line(340, CAP).to(340, t + r).arc(340 - r, t + r, r, 0, -180)); g.cut(box(-BIG, t + r * 0.15, 150, BIG))


def G_K(g):
    g.s(Line(0, 0).to(0, CAP)); g.s(Line(470, CAP + 80).to(0, 230)); g.s(Line(150, 372).to(500, -90))
    g.cut(box(60, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_M(g):
    W = 580
    g.s(Line(0, 0).to(0, CAP).to(W / 2, 170).to(W, CAP).to(W, 0)); g.cut(box(-BIG, CAP, BIG, BIG))


def G_N(g):
    W = 470
    g.s(Line(0, 0).to(0, CAP).to(W, 0).to(W, CAP)); g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_U(g):
    t = g.t; W, r = 460, 200
    g.s(Line(0, CAP).to(0, t - OS + r).arc(r, t - OS + r, r, 180, 270).to(W - r, t - OS).arc(W - r, t - OS + r, r, 270, 360).to(W, CAP))


def G_V(g, W=520):
    g.s(Line(-34, CAP + 100).to(W / 2, 0).to(W + 34, CAP + 100)); g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_A(g, W=530):
    t = g.t; g.s(Line(-34, -100).to(W / 2, CAP).to(W + 34, -100)); g.s(Line(60, 210).to(W - 60, 210))
    g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_W(g):
    W = 800
    g.s(Line(-24, CAP + 100).to(W * .25, 0).to(W * .5, CAP - 40).to(W * .75, 0).to(W + 24, CAP + 100))
    g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_X(g):
    W = 480
    g.s(Line(-46, CAP + 70).to(W + 46, -70)); g.s(Line(W + 46, CAP + 70).to(-46, -70))
    g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))


def G_Y(g):
    W = 500
    g.s(Line(-40, CAP + 90).to(W / 2, 310).to(W + 40, CAP + 90)); g.s(Line(W / 2, 330).to(W / 2, 0))
    g.cut(box(-BIG, CAP, BIG, BIG))


def G_Z(g):
    t = g.t; g.s(Line(10, CAP - t).to(450, CAP - t).to(0, t).to(460, t))


def G_S(g):
    t = g.t; R = (CAP - t + OS - (t - OS)) / 4 + 6; cx = R + 14; yu = CAP - t + OS - R; yl = t - OS + R
    g.s(Line(cx + R, yu).arc(cx, yu, R, 0, 270)); g.s(Line(cx, yl + R).arc(cx, yl, R, 90, -180))
    g.cut(box(cx, yu - 6, BIG, yu + R * math.sin(math.radians(36))))
    g.cut(box(-BIG, yl - R * math.sin(math.radians(36)), cx, yl + 6))


# figures: spaced like letters in running text; the tnum feature gives them all one width (FIG),
# so a counting number or a column of figures never shifts
FIG = 580


def F0(g): g.s(stadium(0, g.t - OS, 410, CAP - g.t + OS))


def F1(g):
    t = g.t; x = 300
    g.s(Line(x, 0).to(x, CAP).to(x - 210, CAP - 200)); g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, x - 190, BIG))


def tangent_from(px, py, cx, cy, r, side):
    d = math.hypot(px - cx, py - cy); base = math.atan2(py - cy, px - cx); off = math.acos(r / d)
    return math.degrees(base + side * off)


def F2(g):
    t = g.t; r = 196; cx, cy = r, CAP - t + OS - r
    a = tangent_from(0, t, cx, cy, r, 1)
    g.s(Line(0, cy).arc(cx, cy, r, 180, a - 360 if a > 0 else a).to(0, t).to(410, t))
    g.cut(box(-BIG, cy - 2, 120, cy + r * math.sin(math.radians(4))))


def F3(g):
    t = g.t; ru = 176; rl = 204; cx = 210; top = CAP - t + OS; yu = top - ru; ym = yu - ru; yl = ym - rl
    g.s(Line(cx - ru, yu).arc(cx, yu, ru, 180, -90).to(cx - 80, ym))
    g.s(Line(cx - 80, ym).to(cx, ym).arc(cx, yl, rl, 90, -180))
    g.cut(box(-BIG, yu - 4, cx - 60, yu + ru * math.sin(math.radians(14))))
    g.cut(box(-BIG, yl - rl * math.sin(math.radians(30)), cx - 60, yl + 4))


def F4(g):
    t = g.t; xs = 330
    g.s(Line(xs, 0).to(xs, CAP).to(0, 210).to(450, 210)); g.cut(box(-BIG, CAP, BIG, BIG))


def F5(g):
    t = g.t; r = 210; cx, cy = 205, t - OS + r; xl = 26
    a0 = 180 - math.degrees(math.acos((cx - xl) / r))
    g.s(Line(400, CAP - t).to(xl, CAP - t).to(xl, cy + r * math.sin(math.radians(a0))).arc(cx, cy, r, a0, -180))
    g.cut(box(-BIG, cy - r * math.sin(math.radians(34)), cx - 40, cy + 4))


def F6(g):
    t = g.t; r = 205; cx = r; cyb = t - OS + r; cyt = CAP - t + OS - r
    g.s(stadium(0, t - OS, 2 * r, cyb + r))
    g.s(Line(0, cyb).to(0, cyt).arc(cx, cyt, r, 180, 0)); g.cut(box(cx, cyt - 4, BIG, cyt + r * math.sin(math.radians(36))))


def F7(g):
    t = g.t; g.s(Line(0, CAP - t).to(420, CAP - t).to(110, -120)); g.cut(box(-BIG, -BIG, BIG, 0))


def F8(g):
    t = g.t; g.s(stadium(14, 372, 396, CAP - t + OS)); g.s(stadium(0, t - OS, 410, 372 + t * 0.0))


def turned(fn, g, xx, yy, dx, dy):
    """another glyph's finished drawing, mirrored or turned"""
    tmp = G(g.w); fn(tmp); g.ink(tmp.done().transform(xx, 0, 0, yy, dx, dy))


def F9(g): turned(F6, g, -1, -1, 410, CAP)


# punctuation and signs
def P_period(g): g.dot(0, 0)
def P_colon(g): g.dot(0, 0); g.dot(0, X - g.w * 1.12)
def P_comma(g):
    d = g.w * 1.12; g.dot(0, 0); g.ink(poly((-d / 2, d * 0.2), (d / 2, d * 0.2), (d / 2 - 40, -150), (-d / 2 - 40, -150)))
def P_semicolon(g): P_comma(g); g.dot(0, X - g.w * 1.12)
def P_quoteright(g):
    d = g.w * 1.12; g.dot(0, CAP - d); g.ink(poly((-d / 2, CAP - d * .8), (d / 2, CAP - d * .8), (d / 2 - 40, CAP - 260), (-d / 2 - 40, CAP - 260)))
def P_quoteleft(g): turned(P_quoteright, g, -1, -1, 0, 2 * CAP - 250)
def P_quotedblright(g):
    P_quoteright(g); g.ink(g.shape.transform(1, 0, 0, 1, 170, 0))
def P_quotedblleft(g):
    P_quoteleft(g); g.ink(g.shape.transform(1, 0, 0, 1, 170, 0))
def P_quotesingle(g): g.s(Line(0, CAP).to(0, CAP - 230))
def P_quotedbl(g): g.s(Line(0, CAP).to(0, CAP - 230)); g.s(Line(150, CAP).to(150, CAP - 230))
def P_hyphen(g): g.s(Line(0, 290).to(220, 290))
def P_endash(g): g.s(Line(0, 290).to(480, 290))
def P_emdash(g): g.s(Line(0, 290).to(900, 290))
def P_minus(g): g.s(Line(0, 330).to(440, 330))
def P_plus(g): g.s(Line(0, 330).to(440, 330)); g.s(Line(220, 110).to(220, 550))
def P_equal(g): g.s(Line(0, 236).to(440, 236)); g.s(Line(0, 424).to(440, 424))
def P_multiply(g):
    g.s(Line(40, 150).to(400, 510)); g.s(Line(40, 510).to(400, 150))
def P_slash(g): g.s(Line(0, -110).to(330, CAP + 40)); g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, -90))
def P_parenleft(g):
    """one arc of a large circle, cut level at the ascender and the descender"""
    h = ASC - DESC; s = 150; r = (h * h / 4 + s * s) / (2 * s); cy = (ASC + DESC) / 2
    a = math.degrees(math.asin((h / 2 + 60) / r)); a0 = math.radians(180 - a)
    g.s(Line(r + r * math.cos(a0), cy + r * math.sin(a0)).arc(r, cy, r, 180 - a, 180 + a))
    g.cut(box(-BIG, ASC, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, DESC))
def P_parenright(g): turned(P_parenleft, g, -1, 1, 0, 0)
def P_exclam(g): g.s(Line(0, CAP).to(0, 230)); g.dot(0, 0)
def P_question(g):
    t = g.t; r = 170
    g.s(Line(0, CAP - t - r).arc(r, CAP - t - r, r, 180, -90).to(r, 230)); g.dot(r, 0)
    g.cut(box(-BIG, CAP - t - r - 4, 70, CAP - t - r * .6))
def P_degree(g):
    g.s(stadium(0, CAP - 250, 250, CAP - g.t * .8), w=g.w * .82)
def P_periodcentered(g): g.dot(0, 290 - g.w * .56)
def P_ellipsis(g): g.dot(0, 0); g.dot(260, 0); g.dot(520, 0)
def P_percent(g):
    s = g.w * .85
    g.s(stadium(0, 380, 190, CAP - s / 2), w=s); g.s(stadium(330, s / 2, 520, 320), w=s); g.s(Line(20, -30).to(500, CAP + 30), w=s)
    g.cut(box(-BIG, CAP, BIG, BIG)); g.cut(box(-BIG, -BIG, BIG, 0))
def P_threesuperior(g):
    small = G(g.w * .8 / .58); F3(small); g.ink(small.done().transform(.58, 0, 0, .58, 0, 300))
def P_twosuperior(g):
    small = G(g.w * .8 / .58); F2(small); g.ink(small.done().transform(.58, 0, 0, .58, 0, 300))


# name, unicode, drawing, left side, right side.  Sides: S straight, R round, D diagonal, O open, B bar end
LATIN = [
    ('a', 0x61, g_a, 'O', 'S'), ('b', 0x62, g_b, 'S', 'R'), ('c', 0x63, g_c, 'R', 'O'), ('d', 0x64, g_d, 'R', 'S'),
    ('e', 0x65, g_e, 'R', 'O'), ('f', 0x66, g_f, 'B', 'B'), ('g', 0x67, g_g, 'R', 'S'), ('h', 0x68, g_h, 'S', 'S'),
    ('i', 0x69, g_i, 'S', 'S'), ('j', 0x6A, g_j, 'B', 'S'), ('k', 0x6B, g_k, 'S', 'D'), ('l', 0x6C, g_l, 'S', 'B'),
    ('m', 0x6D, g_m, 'S', 'S'), ('n', 0x6E, g_n, 'S', 'S'), ('o', 0x6F, g_o, 'R', 'R'), ('p', 0x70, g_p, 'S', 'R'),
    ('q', 0x71, g_q, 'R', 'S'), ('r', 0x72, g_r, 'S', 'B'), ('s', 0x73, g_s, 'O', 'O'), ('t', 0x74, g_t, 'B', 'B'),
    ('u', 0x75, g_u, 'S', 'S'), ('v', 0x76, g_v, 'D', 'D'), ('w', 0x77, g_w, 'D', 'D'), ('x', 0x78, g_x, 'D', 'D'),
    ('y', 0x79, g_y, 'D', 'D'), ('z', 0x7A, g_z, 'B', 'B'),
    ('A', 0x41, G_A, 'D', 'D'), ('B', 0x42, G_B, 'S', 'R'), ('C', 0x43, G_C, 'R', 'O'), ('D', 0x44, G_D, 'S', 'R'),
    ('E', 0x45, G_E, 'S', 'B'), ('F', 0x46, G_F, 'S', 'B'), ('G', 0x47, G_G, 'R', 'S'), ('H', 0x48, G_H, 'S', 'S'),
    ('I', 0x49, G_I, 'S', 'S'), ('J', 0x4A, G_J, 'O', 'S'), ('K', 0x4B, G_K, 'S', 'D'), ('L', 0x4C, G_L, 'S', 'B'),
    ('M', 0x4D, G_M, 'S', 'S'), ('N', 0x4E, G_N, 'S', 'S'), ('O', 0x4F, G_O, 'R', 'R'), ('P', 0x50, G_P, 'S', 'R'),
    ('Q', 0x51, G_Q, 'R', 'R'), ('R', 0x52, G_R, 'S', 'D'), ('S', 0x53, G_S, 'O', 'O'), ('T', 0x54, G_T, 'B', 'B'),
    ('U', 0x55, G_U, 'S', 'S'), ('V', 0x56, G_V, 'D', 'D'), ('W', 0x57, G_W, 'D', 'D'), ('X', 0x58, G_X, 'D', 'D'),
    ('Y', 0x59, G_Y, 'D', 'D'), ('Z', 0x5A, G_Z, 'B', 'B'),
    ('period', 0x2E, P_period, 'P', 'P'), ('comma', 0x2C, P_comma, 'P', 'P'), ('colon', 0x3A, P_colon, 'P', 'P'),
    ('semicolon', 0x3B, P_semicolon, 'P', 'P'), ('exclam', 0x21, P_exclam, 'Q', 'Q'), ('question', 0x3F, P_question, 'O', 'Q'),
    ('quoteright', 0x2019, P_quoteright, 'Q', 'Q'), ('quoteleft', 0x2018, P_quoteleft, 'Q', 'Q'),
    ('quotedblright', 0x201D, P_quotedblright, 'Q', 'Q'), ('quotedblleft', 0x201C, P_quotedblleft, 'Q', 'Q'),
    ('quotesingle', 0x27, P_quotesingle, 'Q', 'Q'), ('quotedbl', 0x22, P_quotedbl, 'Q', 'Q'),
    ('hyphen', 0x2D, P_hyphen, 'B', 'B'), ('endash', 0x2013, P_endash, 'B', 'B'), ('emdash', 0x2014, P_emdash, 'B', 'B'),
    ('minus', 0x2212, P_minus, 'M', 'M'), ('plus', 0x2B, P_plus, 'M', 'M'), ('equal', 0x3D, P_equal, 'M', 'M'),
    ('multiply', 0xD7, P_multiply, 'M', 'M'), ('slash', 0x2F, P_slash, 'D', 'D'), ('parenleft', 0x28, P_parenleft, 'S', 'B'),
    ('parenright', 0x29, P_parenright, 'B', 'S'), ('degree', 0xB0, P_degree, 'Q', 'Q'), ('periodcentered', 0xB7, P_periodcentered, 'Q', 'Q'),
    ('ellipsis', 0x2026, P_ellipsis, 'P', 'P'), ('percent', 0x25, P_percent, 'O', 'O'),
    ('threesuperior', 0xB3, P_threesuperior, 'Q', 'Q'), ('twosuperior', 0xB2, P_twosuperior, 'Q', 'Q'),
]
FIGURES = [('zero', 0x30, F0), ('one', 0x31, F1), ('two', 0x32, F2), ('three', 0x33, F3), ('four', 0x34, F4),
           ('five', 0x35, F5), ('six', 0x36, F6), ('seven', 0x37, F7), ('eight', 0x38, F8), ('nine', 0x39, F9)]
SIDES = {'S': 66, 'R': 48, 'O': 40, 'D': 14, 'B': 22, 'P': 30, 'Q': 46, 'M': 70}
FIG_SIDES = {'zero': ('R', 'R'), 'one': ('O', 'S'), 'two': ('B', 'B'), 'three': ('O', 'R'), 'four': ('B', 'B'),
             'five': ('O', 'R'), 'six': ('R', 'O'), 'seven': ('B', 'D'), 'eight': ('R', 'R'), 'nine': ('O', 'R')}


# ---------------------------------------------------------------- building the font files
def draw(fn, w):
    g = G(w); fn(g)
    return g.done()


def notdef(w):
    g = G(w); g.ink(pathops.op(box(40, 0, 440, CAP), box(40 + w, w, 440 - w, CAP - w), pathops.PathOp.DIFFERENCE))
    return g.done()


def latin_glyphs(w):
    """name -> (outline, advance, unicodes)"""
    k = 1 + (84 - w) / 260                         # lighter weights get a little more air
    out = {}
    for name, uni, fn, ls, rs in LATIN:
        p = draw(fn, w); x0, _, x1, _ = p.bounds
        lsb, rsb = SIDES[ls] * k, SIDES[rs] * k
        p = p.transform(1, 0, 0, 1, lsb - x0, 0)
        out[name] = (p, round(x1 - x0 + lsb + rsb), [uni])
    for name, uni, fn in FIGURES:
        p = draw(fn, w); x0, _, x1, _ = p.bounds
        ls, rs = FIG_SIDES[name]; lsb, rsb = SIDES[ls] * k, SIDES[rs] * k
        out[name] = (p.transform(1, 0, 0, 1, lsb - x0, 0), round(x1 - x0 + lsb + rsb), [uni])
        out[name + '.tnum'] = (p.transform(1, 0, 0, 1, (FIG - (x1 - x0)) / 2 - x0, 0), FIG, [])
    out['space'] = (pathops.Path(), 250, [0x20, 0xA0])
    out['thinspace'] = (pathops.Path(), 150, [0x2009, 0x202F])
    out['figurespace'] = (pathops.Path(), FIG, [0x2007])
    return out


KERN = """
@round_l = [c d e o q];
@T_like = [T];
@VW = [V W Y];
pos T @round_l -70; pos T [a s] -60; pos T [r u v w y z m n] -40; pos T [period comma] -80;
pos @VW @round_l -50; pos @VW [a s] -40; pos @VW [period comma] -80;
pos [V W Y] A -40; pos A [V W Y] -40; pos A T -40; pos L T -70; pos L [V W Y] -60;
pos [P F] [period comma] -90; pos [P F] A -40;
pos r [period comma] -60; pos [v w y] [period comma] -50;
pos [f] [quoteright quotedblright] 30;
pos [quoteleft quotedblleft] A -50; pos A [quoteright quotedblright] -50;
"""


def build(weight, outdir, otf_dir=None, extra=None):
    css, w = WEIGHTS[weight]
    glyphs = {'.notdef': (notdef(w), 480, [])}
    glyphs.update(latin_glyphs(w))
    gsub_fea = ''
    if extra:                                      # the Arabic set adds its glyphs and joining rules
        more, gsub_fea = extra(w)
        glyphs.update(more)
    order = list(glyphs)
    cmap = {u: n for n, (_, _, us) in glyphs.items() for u in us}
    charstrings, metrics = {}, {}
    for n, (p, adv, _) in glyphs.items():
        pen = T2CharStringPen(adv, None)
        p.draw(pen)
        charstrings[n] = pen.getCharString()
        metrics[n] = (adv, round(p.bounds[0]) if p.bounds != (0, 0, 0, 0) else 0)
    ps = f'Falaj-{weight}'
    fb = FontBuilder(UPM, isTTF=False)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupCFF(ps, {'FullName': f'Falaj {weight}', 'Weight': weight}, charstrings, {})
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=920, descent=-300)
    fb.setupNameTable({'familyName': 'Falaj', 'styleName': weight, 'uniqueFontIdentifier': f'Falaj {weight} 1.0',
                       'fullName': f'Falaj {weight}', 'psName': ps, 'version': 'Version 1.000',
                       'copyright': 'Falaj, drawn for Liwa Twin', 'designer': 'Liwa Twin team',
                       'licenseDescription': 'SIL Open Font License 1.1', 'licenseInfoURL': 'https://openfontlicense.org'})
    fb.setupOS2(version=4, sTypoAscender=920, sTypoDescender=-300, sTypoLineGap=0, usWinAscent=920, usWinDescent=300,
                usWeightClass=css, sxHeight=X, sCapHeight=CAP, achVendID='LIWA', fsSelection=0x40 | 0x80,
                ulUnicodeRange1=(1 << 0) | (1 << 1) | (1 << 13), ulCodePageRange1=(1 << 0) | (1 << 6))
    fb.setupPost()
    fea = 'languagesystem DFLT dflt;\nlanguagesystem latn dflt;\nlanguagesystem arab dflt;\n'
    figs = [n for n, _, _ in FIGURES]
    fea += f'@figs = [{" ".join(figs)}];\n@figs_tab = [{" ".join(n + ".tnum" for n in figs)}];\n'
    fea += 'feature tnum {\n  sub @figs by @figs_tab;\n} tnum;\n'
    fea += gsub_fea + '\nfeature kern {\n' + KERN + '\n} kern;\n'
    addOpenTypeFeaturesFromString(fb.font, fea)
    out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
    if otf_dir:
        pathlib.Path(otf_dir).mkdir(parents=True, exist_ok=True)
        fb.save(str(pathlib.Path(otf_dir) / f'{ps}.otf'))
    fb.font.flavor = 'woff2'
    fb.save(str(out / f'falaj-{weight.lower()}.woff2'))
    return len(order)


if __name__ == '__main__':
    root = pathlib.Path(__file__).resolve().parents[2]
    otf = sys.argv[sys.argv.index('--otf') + 1] if '--otf' in sys.argv else None
    arabic = None
    try:
        from falaj_arabic import arabic_glyphs as arabic
    except ImportError:
        pass
    for wname in WEIGHTS:
        n = build(wname, root / 'site' / 'fonts', otf, arabic)
        print(f'Falaj {wname}: {n} glyphs')
