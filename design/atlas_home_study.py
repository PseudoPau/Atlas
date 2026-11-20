from PIL import Image, ImageDraw, ImageFont
import math
from pathlib import Path

W, H = 1600, 1000
BG = (244, 244, 237)
INK = (50, 55, 51)
MUTED = (119, 124, 116)
LIGHT = (190, 194, 184)
PALE = (224, 226, 216)
WARM = (190, 119, 83)
TEAL = (92, 130, 131)
BLUE = (125, 157, 161)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)
font = "C:/Windows/Fonts/segoeui.ttf"
font_b = "C:/Windows/Fonts/segoeuib.ttf"
def F(size, bold=False):
    return ImageFont.truetype(font_b if bold else font, size)

def line(points, fill=INK, width=2, joint="curve"):
    d.line(points, fill=fill, width=width, joint=joint)

def poly(points, fill=None, outline=INK, width=2):
    d.polygon(points, fill=fill)
    if outline:
        d.line(points + [points[0]], fill=outline, width=width, joint="curve")

def label(x, y, text, size=14, fill=INK, bold=False, anchor="la"):
    d.text((x, y), text, font=F(size, bold), fill=fill, anchor=anchor)

def dashed(points, fill=LIGHT, width=2, dash=12, gap=10):
    for a, b in zip(points, points[1:]):
        dx, dy = b[0]-a[0], b[1]-a[1]
        dist = math.hypot(dx, dy)
        ux, uy = dx/dist, dy/dist
        t = 0
        while t < dist:
            t2 = min(t+dash, dist)
            line([(a[0]+ux*t, a[1]+uy*t), (a[0]+ux*t2, a[1]+uy*t2)], fill, width)
            t += dash + gap

# Ground plane: only a few short traces, leaving the field quiet for the objects.
line([(170, 819), (525, 744)], PALE, 1)
line([(1085, 744), (1450, 820)], PALE, 1)
line([(135, 860), (1450, 860)], (218, 220, 211), 2)

# Rear archive wall, a continuous arc of thin panels.
arc = []
cx, cy, rx, ry = 780, 300, 520, 160
for deg in range(198, 343, 2):
    rad = math.radians(deg)
    arc.append((cx + rx*math.cos(rad), cy + ry*math.sin(rad)))
line(arc, (143, 148, 139), 3)
arc2 = [(x, y+10) for x, y in arc]
line(arc2, (207, 209, 200), 1)
for px, py, pw, ph in [(300, 392, 74, 58), (415, 340, 58, 50), (535, 305, 84, 68), (678, 285, 65, 52), (820, 296, 80, 62), (945, 330, 60, 50), (1055, 390, 70, 56)]:
    d.rectangle((px, py, px+pw, py+ph), outline=(170, 174, 164), width=2)
    d.rectangle((px+8, py+8, px+pw-8, py+ph-8), outline=(222, 223, 215), width=1)
    line([(px+pw*.18, py+ph*.7), (px+pw*.52, py+ph*.32), (px+pw*.84, py+ph*.66)], (207, 154, 117), 1)
label(1012, 208, "PAST PROJECTS / ARCHIVE", 12, MUTED, True)

# Small About worktable at the left edge, referencing the second mother image.
poly([(75, 672), (225, 640), (299, 660), (145, 695)], (223, 212, 192), (109, 101, 90), 2)
line([(95, 686), (73, 842)], (112, 104, 93), 3)
line([(263, 670), (296, 820)], (112, 104, 93), 3)
line([(156, 694), (144, 835)], (112, 104, 93), 3)
poly([(98, 652), (177, 635), (209, 647), (130, 666)], (250, 248, 239), (137, 137, 126), 1)
line([(112, 658), (166, 646)], WARM, 2)
poly([(216, 655), (274, 643), (297, 654), (239, 668)], (232, 229, 214), (131, 133, 122), 1)
line([(228, 658), (267, 650)], TEAL, 2)
label(76, 875, "ABOUT / WORKTABLE", 12, MUTED, True)
label(76, 896, "architectural work, choices, traces", 11, MUTED)

# A quiet top-left identity, small rather than a hero headline.
label(72, 54, "ATLAS", 23, INK, True)
label(73, 84, "a field of ongoing work", 13, MUTED)
label(1360, 57, "SPARK", 13, INK, True)
line([(1358, 80), (1415, 80)], WARM, 2)
label(1360, 91, "notes / essays", 11, MUTED)
label(1480, 57, "CV", 13, INK, True)

# Central navigable Cube. Small enough to remain a vehicle for the field, with a clear landing shadow.
d.ellipse((746, 783, 874, 814), fill=(215, 215, 205))
poly([(760, 711), (813, 697), (863, 715), (809, 730)], (191, 213, 209), TEAL, 2)
poly([(760, 711), (809, 730), (809, 800), (760, 775)], (126, 165, 166), TEAL, 2)
poly([(809, 730), (863, 715), (863, 785), (809, 800)], (168, 190, 184), TEAL, 2)
line([(809, 730), (809, 800)], (67, 99, 101), 2)
label(810, 832, "MOVE / TURN / ENTER", 11, TEAL, True, "ma")

# Three project thresholds on a shared curved path.
path = [(450, 762), (620, 703), (807, 665), (1010, 690), (1210, 770)]
# Route reserved for movement feedback in the interactive prototype.

def threshold(x, y, w=132, h=144, color=INK):
    # two thin jambs and a lintel; no heavy UI card.
    line([(x-w/2, y+h), (x-w/2, y)], color, 3)
    line([(x+w/2, y+h), (x+w/2, y)], color, 3)
    line([(x-w/2, y), (x+w/2, y)], color, 3)
    line([(x-w/2+10, y+8), (x+w/2-10, y+8)], (202, 203, 194), 1)

# CreateJunior: chair + dimension line as visual identity.
threshold(470, 564, 142, 148, WARM)
label(470, 536, "01", 12, WARM, True, "ma")
poly([(416, 681), (456, 670), (496, 680), (456, 691)], (237, 230, 216), (137, 130, 119), 1)
line([(428, 648), (456, 633), (491, 643), (466, 657), (428, 648)], WARM, 3)
line([(438, 648), (438, 713)], WARM, 3)
line([(480, 654), (480, 717)], WARM, 3)
line([(438, 713), (480, 717)], WARM, 2)
line([(421, 630), (502, 630)], (150, 148, 136), 1)
line([(421, 624), (421, 636)], (150, 148, 136), 1)
line([(502, 624), (502, 636)], (150, 148, 136), 1)
label(470, 742, "CREATEJUNIOR", 14, INK, True, "ma")
label(470, 763, "chair / change / making", 11, MUTED, False, "ma")

# Chair back differentiates the representative object from a stool.
line([(428, 648), (428, 600), (456, 586), (456, 633)], WARM, 2)
line([(429, 613), (455, 600)], WARM, 2)

# Spatial Canvas: a real 2D route abstraction, not fake 3D scenery.
threshold(807, 492, 154, 148, TEAL)
label(807, 464, "02", 12, TEAL, True, "ma")
d.rounded_rectangle((743, 547, 872, 627), radius=7, outline=(149, 164, 153), width=2)
line([(761, 592), (800, 570), (839, 595), (856, 560)], TEAL, 3)
for p in [(761,592),(800,570),(839,595),(856,560)]:
    d.ellipse((p[0]-6,p[1]-6,p[0]+6,p[1]+6), fill=BG, outline=TEAL, width=2)
label(807, 650, "SPATIAL CANVAS", 14, INK, True, "ma")
label(807, 671, "path / pause / return", 11, MUTED, False, "ma")

# Graybox: frame, writing plane and small source object.
threshold(1136, 554, 152, 156, (112, 119, 111))
label(1136, 526, "03", 12, (112, 119, 111), True, "ma")
poly([(1086, 652), (1160, 630), (1204, 648), (1128, 673)], (236, 235, 225), (145, 144, 132), 1)
line([(1103, 624), (1103, 574), (1172, 554), (1172, 617)], (128, 137, 130), 2)
line([(1103, 574), (1150, 591), (1172, 554)], (180, 137, 117), 2)
line([(1120, 606), (1156, 596)], TEAL, 2)
label(1136, 742, "GRAYBOX", 14, INK, True, "ma")
label(1136, 763, "questions / writing / space", 11, MUTED, False, "ma")

# A restrained orientation annotation, no dashboard-like UI.
line([(1270, 903), (1442, 903)], (161, 165, 156), 1)
label(1270, 923, "DESIGN STUDY / PROPOSED LAYOUT", 11, MUTED, True)
label(1270, 943, "objects are spatial placeholders, not project renders", 10, MUTED)

out = Path(__file__).with_name("atlas-home-study.png")
img.save(out, "PNG", optimize=True)
print(out)
