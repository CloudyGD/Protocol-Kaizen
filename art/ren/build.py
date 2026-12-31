"""Turns Ren's source painting into the files the app uses.

    python -m pip install pillow numpy scipy opencv-python-headless
    python art/ren/build.py

Reads source/neutral.webp, a figure on plain light paper. Writes the cut-out in both accent colours,
a closed-eyes patch for blinking, and reference.png, the image to upload when making new expressions.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "packages/ui/src/ren/art"
ACCENTS = {"signal": (127, 224, 207), "ascend": (165, 131, 255)}
OUTLINE, OUTLINE_PX = (230, 236, 235), 4

rgb = np.array(Image.open(HERE / "source/neutral.webp").convert("RGB"))
H, W = rgb.shape[:2]
lab = cv2.cvtColor(rgb.astype("float32") / 255, cv2.COLOR_RGB2LAB)
L, chroma = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
smooth = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)


def cut_out():
    """Finds the paper by flooding inwards from the edges and stopping at the ink outline."""
    edge = np.concatenate([lab[:40].reshape(-1, 3), lab[:, :40].reshape(-1, 3), lab[:, -40:].reshape(-1, 3)])
    paper = np.median(edge, 0)
    floor = np.full((H, W), 59.0)
    floor[1050:] = 46  # the pencilled shadow under the boots is darker than the paper
    is_paper = (L > floor) & (L < paper[0] + 3.5) & (np.hypot(lab[..., 1] - paper[1], lab[..., 2] - paper[2]) < 7)
    is_paper &= ~nd.binary_dilation(L < 36, iterations=1)
    lb, n = nd.label(is_paper)
    size, centre = nd.sum(is_paper, lb, range(1, n + 1)), nd.center_of_mass(is_paper, lb, range(1, n + 1))
    keep = set(np.unique(np.r_[lb[0], lb[-1], lb[:, 0], lb[:, -1]])) - {0}
    keep |= {i + 1 for i in range(n) if size[i] > 4000 and centre[i][0] > 700}  # the gap between the legs
    paper_mask = np.isin(lb, list(keep))
    paper_mask |= nd.binary_dilation(paper_mask) & (L > 44)
    figure = (~paper_mask).astype("uint8")
    opened = cv2.morphologyEx(figure, cv2.MORPH_OPEN, np.ones((2, 2), "uint8"))
    opened[1048:] = cv2.morphologyEx(figure, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))[1048:]
    lb, n = nd.label(opened)
    figure = lb == 1 + int(np.argmax(nd.sum(opened, lb, range(1, n + 1))))
    holes, n = nd.label(~figure)
    for i in range(1, n + 1):
        if (holes == i).sum() < 350:
            figure |= holes == i
    return (np.clip(cv2.GaussianBlur(figure.astype(float), (0, 0), 0.8) * 1.5 - 0.45, 0, 1) * 255).astype("uint8")


def region(points):
    m = np.zeros((H * 4, W * 4), "uint8")
    cv2.fillPoly(m, [np.int32(np.array(points) * 4)], 255)
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA) / 255.0


STREAK = [(458, 94), (464.4, 94.4), (472.4, 114), (477.6, 132), (480.4, 150), (482.8, 164), (481.6, 184), (474.4, 212), (461, 248), (456.4, 247), (466.8, 217), (467.2, 194), (470, 174), (470.4, 150), (468, 124)]
CLIPS = [(446, 120), (473, 115), (479, 133), (462, 152), (445, 132)]
FINS = [[(378, 35), (391.6, 35), (390, 58), (377.2, 58)], [(476, 32), (488, 35), (492.4, 57), (478.4, 48)]]
LIDS = [
    [(383, 169), (388, 163.5), (397, 161), (406, 163), (411.5, 171), (410.5, 180), (400, 183), (389, 181), (384, 175)],
    [(438, 172), (444, 164), (454, 160), (465, 160.5), (471, 164), (470, 174), (463, 181), (450, 182), (442, 178)],
]
EYES = [(402, 173.6, 8), (453.2, 169.6, 8.8)]


def tint(colour):
    """Colours the pale streak, clips, fin tips and irises, keeping their pencil shading."""
    accent = cv2.cvtColor(np.float32([[colour]]) / 255, cv2.COLOR_RGB2LAB)[0, 0]
    out, neutral, blue = lab.copy(), smooth(14 - chroma, 0, 5), rgb[..., 2].astype(float) - rgb[..., 0]
    lift = min(1.0, accent[0] / 82)  # violet is darker than mint, so its shading starts lower

    def apply(mask, dark):
        t, s = lab.copy(), np.clip(L / 88, 0, 1.05)
        t[..., 0] = L * dark * lift
        t[..., 1], t[..., 2] = accent[1] * s * 1.15, accent[2] * s * 1.15
        out[:] = out * (1 - mask[..., None]) + t * mask[..., None]

    apply(region(STREAK) * smooth(L, 48, 64) * neutral, 0.95)
    apply(region(CLIPS) * smooth(L, 72, 86) * neutral, 0.95)
    for fin in FINS:
        apply(region(fin) * smooth(L, 52, 66) * neutral, 0.95)
    for x, y, r in EYES:
        disc = region([(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 40)])
        apply(disc * smooth(blue, -2, 8) * smooth(L, 20, 34) * smooth(92 - L, 0, 6), 1.04)
    return np.clip(cv2.cvtColor(out, cv2.COLOR_LAB2RGB) * 255, 0, 255).astype("uint8")


def closed_eyes():
    """Paints skin over both eyes and draws the lashes lower down."""
    lids = np.zeros((H * 4, W * 4), "uint8")
    for lid in LIDS:
        cv2.fillPoly(lids, [np.int32(np.array(lid) * 4)], 255)
    lids = cv2.resize(lids, (W, H), interpolation=cv2.INTER_AREA)
    skin = np.median(rgb[172:190, 424:434].reshape(-1, 3), 0).astype("uint8")
    big = np.full((H * 4, W * 4, 3), skin, "uint8")
    for curve in ([(382, 172), (390, 179), (401, 180), (411, 175)], [(439, 174), (448, 180), (461, 179), (471, 170)]):
        t = np.linspace(0, 1, 40)[:, None]
        p = [np.array(c, float) for c in curve]
        line = (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t**2 * p[2] + t**3 * p[3]
        cv2.polylines(big, [np.int32(line * 4)], False, (30, 27, 30), 7, cv2.LINE_AA)
    painted = cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)
    lashes = (np.abs(painted.astype(int) - skin).sum(2) > 40).astype("uint8") * 255
    alpha = np.maximum(cv2.GaussianBlur(lids, (0, 0), 0.9), cv2.GaussianBlur(lashes, (0, 0), 0.5))
    return Image.fromarray(np.dstack([painted, alpha]))


alpha = cut_out()
pad = 10
box = None
OUT.mkdir(parents=True, exist_ok=True)
for name, colour in ACCENTS.items():
    figure = Image.fromarray(np.dstack([tint(colour), alpha]))
    if name == "signal":
        reference = Image.new("RGB", (W, H), (214, 214, 210))
        reference.paste(figure, (0, 0), figure)
        reference.save(HERE / "reference.png", optimize=True)
    canvas = Image.new("RGBA", (W + 2 * pad, H + 2 * pad))
    canvas.paste(figure, (pad, pad))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * OUTLINE_PX + 1,) * 2)
    halo = cv2.GaussianBlur(cv2.dilate(np.array(canvas)[..., 3], kernel), (0, 0), 0.8)
    outlined = Image.fromarray(np.dstack([np.full_like(halo, c) for c in OUTLINE] + [halo]))
    outlined.alpha_composite(canvas)
    box = box or outlined.getbbox()
    outlined.crop(box).save(OUT / f"neutral-{name}.webp", quality=88, method=6)

blink = Image.new("RGBA", (W + 2 * pad, H + 2 * pad))
blink.paste(closed_eyes(), (pad, pad))
eyes = (375 + pad, 150 + pad, 480 + pad, 190 + pad)
blink.crop(eyes).save(OUT / "blink.webp", quality=90, method=6)
w, h = box[2] - box[0], box[3] - box[1]
print(f"figure {w}x{h}; blink patch at {(eyes[0]-box[0])/w:.4%} {(eyes[1]-box[1])/h:.4%}, width {(eyes[2]-eyes[0])/w:.4%}, height {(eyes[3]-eyes[1])/h:.4%}")
