"""Trains the small YOLO of the lesson "Features that nobody programmed" (needs: pip install torch numpy pillow).

It finds circles, squares and triangles in 64 x 64 pictures. The weights at seven moments of the training go to
public/models/mini-yolo.json, and a picture of the first-layer filters to public/images/yolo-filters.png.
About 3 minutes on two CPU cores. Run from the project folder: python scripts/train-mini-yolo.py [steps]
The demo in the browser draws its shapes with the same formulas: src/components/demos/inside/shapes.ts.
"""
import base64
import json
import sys

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image

SIDE, STRIDE, GRID = 64, 8, 8
WIDTHS = [12, 24, 40, 40]
STEPS = int(sys.argv[1]) if len(sys.argv) > 1 else 6000
SAVE = sorted({0, 100, 300, 600, 1000, 2000, STEPS})


# ---------- pictures ----------
def distance(kind, x, y, r):
    """Signed distance from (x, y) to a shape of half size r around 0; negative inside."""
    if kind == 0:
        return np.hypot(x, y) - r
    if kind == 1:
        return np.maximum(np.abs(x), np.abs(y)) - r
    return np.maximum((2 * np.abs(x) - (y + r)) / np.sqrt(5), y - r)


def background(rng):
    yy, xx = (np.mgrid[0:SIDE, 0:SIDE] + 0.5) / SIDE
    a, b = rng.uniform(0, 1, 3), rng.uniform(0, 1, 3)
    b = a + (b - a) * rng.uniform(0, 0.5)
    turn = rng.uniform(0, 2 * np.pi)
    t = np.clip(0.5 + (xx - 0.5) * np.cos(turn) + (yy - 0.5) * np.sin(turn), 0, 1)[..., None]
    img = a * (1 - t) + b * t
    if rng.random() < 0.4:  # stripes, so that an edge alone does not mean an object
        turn, f = rng.uniform(0, 2 * np.pi), rng.uniform(3, 9)
        img = img + 0.12 * np.sign(np.sin(2 * np.pi * f * (xx * np.cos(turn) + yy * np.sin(turn))))[..., None] * rng.uniform(0.3, 1)
    return np.clip(img + rng.normal(0, rng.uniform(0, 0.05), img.shape), 0, 1)


def scene(rng):
    """A picture and its boxes: x1, y1, x2, y2, class."""
    img = background(rng)
    yy, xx = np.mgrid[0:SIDE, 0:SIDE] + 0.5
    placed, n = [], rng.integers(1, 5)
    for _ in range(40):
        if len(placed) == n:
            break
        r = rng.uniform(4.5, 15) if rng.random() < 0.6 else rng.uniform(4.5, 9.75)
        cx, cy = rng.uniform(r + 1, SIDE - r - 1, 2)
        if any(max(abs(cx - o[1]), abs(cy - o[2])) < (r + o[3]) * 0.9 for o in placed):
            continue
        for _ in range(20):
            colour = rng.uniform(0, 1, 3)
            if np.abs(colour - img[int(cy), int(cx)]).sum() > 0.7:
                break
        else:
            continue
        placed.append((int(rng.integers(3)), cx, cy, r, colour))
    for kind, cx, cy, r, colour in placed:
        alpha = np.clip(0.5 - distance(kind, xx - cx, yy - cy, r), 0, 1)[..., None]
        img = img * (1 - alpha) + colour * alpha
    img = np.clip(img + rng.normal(0, 0.015, img.shape), 0, 1)
    boxes = np.array([[cx - r, cy - r, cx + r, cy + r, k] for k, cx, cy, r, _ in placed], np.float32).reshape(-1, 5)
    return img.astype(np.float32), boxes


# ---------- network ----------
class MiniYolo(nn.Module):
    def __init__(self):
        super().__init__()

        def block(a, b, k, s):
            return nn.Sequential(nn.Conv2d(a, b, k, s, k // 2, bias=False), nn.BatchNorm2d(b), nn.SiLU())

        a, b, c, d = WIDTHS
        self.blocks = nn.ModuleList([block(3, a, 7, 2), block(a, b, 3, 2), block(b, c, 3, 2), block(c, d, 3, 1)])
        self.head = nn.Conv2d(d, 8, 1)  # object, 3 classes, 4 sides
        nn.init.zeros_(self.head.bias)

    def forward(self, x):
        x = x - 0.5
        for block in self.blocks:
            x = block(x)
        return self.head(x)


# ---------- loss ----------
def assign(boxes):
    """For each cell of each picture: the index of its object, or -1. Up to four cells near the centre learn it."""
    target = np.full((len(boxes), GRID, GRID), -1)
    middle = (np.arange(GRID) + 0.5) * STRIDE
    for i, b in enumerate(boxes):
        order = np.argsort(-(b[:, 2] - b[:, 0]))  # large first, so small ones keep their cells
        centre = (b[:, :2] + b[:, 2:4]) / 2
        for j in order:
            reach = min((b[j, 2] - b[j, 0]) / 2 * 0.9, STRIDE)
            near = np.abs(middle[:, None] - centre[j]) < reach
            target[i][near[:, 1][:, None] & near[:, 0][None]] = j
        for j in order:
            x, y = np.minimum(centre[j] // STRIDE, GRID - 1).astype(int)
            target[i, y, x] = j
    return torch.from_numpy(target)


def losses(out, boxes):
    target = assign(boxes)
    yes = target >= 0
    n = yes.sum()
    obj = F.binary_cross_entropy_with_logits(out[:, 0], yes.float(), reduction="sum") / n
    i, y, x = torch.where(yes)
    true = torch.stack([torch.from_numpy(boxes[a][b]) for a, b in zip(i.tolist(), target[yes].tolist())])
    p = out[i, :, y, x]
    cls = F.binary_cross_entropy_with_logits(p[:, 1:4], F.one_hot(true[:, 4].long(), 3).float(), reduction="sum") / n
    mx, my = (x + 0.5) * STRIDE, (y + 0.5) * STRIDE
    d = torch.exp(p[:, 4:].clamp(-4, 4)) * STRIDE
    t = torch.stack([mx - true[:, 0], my - true[:, 1], true[:, 2] - mx, true[:, 3] - my], 1)
    w = torch.minimum(d[:, 0], t[:, 0]) + torch.minimum(d[:, 2], t[:, 2])
    h = torch.minimum(d[:, 1], t[:, 1]) + torch.minimum(d[:, 3], t[:, 3])
    inter = w.clamp(0) * h.clamp(0)
    union = (d[:, 0] + d[:, 2]) * (d[:, 1] + d[:, 3]) + (t[:, 0] + t[:, 2]) * (t[:, 1] + t[:, 3]) - inter
    return obj, cls, (1 - inter / union).mean()


# ---------- test ----------
def iou(a, b):
    w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
    if w <= 0 or h <= 0:
        return 0.0
    return w * h / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - w * h)


def detect(out, low=0.05):
    out = out.numpy()
    score = 1 / (1 + np.exp(-out[:, :4]))
    d = np.exp(np.clip(out[:, 4:], -4, 4)) * STRIDE
    middle = (np.arange(GRID) + 0.5) * STRIDE
    found = []
    for i in range(len(out)):
        rows = []
        for y in range(GRID):
            for x in range(GRID):
                k = score[i, 1:4, y, x].argmax()
                s = score[i, 0, y, x] * score[i, 1 + k, y, x]
                if s > low:
                    rows.append([middle[x] - d[i, 0, y, x], middle[y] - d[i, 1, y, x], middle[x] + d[i, 2, y, x], middle[y] + d[i, 3, y, x], k, s])
        keep = []
        for r in sorted(rows, key=lambda q: -q[5]):
            if all(r[4] != q[4] or iou(r, q) <= 0.5 for q in keep):
                keep.append(r)
        found.append(keep)
    return found


def average_precision(found, boxes, limit):
    result = []
    for k in range(3):
        total = sum(int((b[:, 4] == k).sum()) for b in boxes)
        rows = sorted(((r[5], i, r) for i, f in enumerate(found) for r in f if r[4] == k), key=lambda q: -q[0])
        used, hits = set(), []
        for _, i, r in rows:
            best = max(((iou(r, b), j) for j, b in enumerate(boxes[i]) if b[4] == k and (i, j) not in used), default=(0, -1))
            hits.append(best[0] >= limit)
            if hits[-1]:
                used.add((i, best[1]))
        if not hits:
            result.append(0.0)
            continue
        good = np.cumsum(hits)
        precision = np.maximum.accumulate((good / np.arange(1, len(good) + 1))[::-1])[::-1]
        result.append(float(np.sum(np.diff(np.r_[0, good / total]) * precision)))
    return float(np.mean(result))


# ---------- training ----------
def merged(net):
    """Every convolution with its batch normalisation folded in, as 8-bit integers with one scale per filter."""
    layers = []
    for block in net.blocks:
        conv, bn = block[0], block[1]
        k = bn.weight / torch.sqrt(bn.running_var + bn.eps)
        layers.append((conv.weight * k.view(-1, 1, 1, 1), bn.bias - bn.running_mean * k))
    layers.append((net.head.weight, net.head.bias))
    out = []
    for w, b in layers:
        scale = w.flatten(1).abs().amax(1) / 127
        q = torch.round(w / scale.view(-1, 1, 1, 1)).to(torch.int8)
        out.append({"w": base64.b64encode(q.numpy().tobytes()).decode(), "s": [float(f"{v:.5g}") for v in scale], "b": [float(f"{v:.5g}") for v in b]})
    return out


torch.manual_seed(1)
torch.set_num_threads(2)
rng = np.random.default_rng(0)
test = [scene(np.random.default_rng(10**6 + i)) for i in range(300)]
test_x = torch.from_numpy(np.stack([t[0] for t in test])).permute(0, 3, 1, 2)
test_boxes = [t[1] for t in test]
net = MiniYolo()
print(f"{sum(p.numel() for p in net.parameters()):,} weights")
opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=0.3)  # strong decay: smooth filters that can be read
plan = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=STEPS, pct_start=0.1)
pool = [scene(rng) for _ in range(12000)]
stages, log = [], []
for step in range(STEPS + 1):
    if step in SAVE:
        net.eval()
        with torch.no_grad():
            out = net(test_x)
            parts = [round(float(v), 3) for v in losses(out, test_boxes)]
            found = detect(out)
            ap, ap75 = (round(average_precision(found, test_boxes, v), 3) for v in (0.5, 0.75))
            stages.append({"step": step, "ap": ap, "ap75": ap75, "loss": parts, "layers": merged(net)})
        print(f"step {step:5d}: AP50 {ap:.3f}, AP75 {ap75:.3f}, losses {parts}", flush=True)
        net.train()
    if step == STEPS:
        break
    pictures, boxes = [], []
    for i in rng.integers(len(pool), size=32):
        img, b = pool[i][0], pool[i][1].copy()
        if rng.random() < 0.5:  # mirror
            img = img[:, ::-1]
            b[:, [0, 2]] = SIDE - b[:, [2, 0]]
        pictures.append(img[..., rng.permutation(3)])  # and swap the colour channels
        boxes.append(b)
    obj, cls, box = losses(net(torch.from_numpy(np.stack(pictures)).permute(0, 3, 1, 2)), boxes)
    opt.zero_grad()
    (obj + cls + 3 * box).backward()
    opt.step()
    plan.step()
    log.append([obj.item(), cls.item(), box.item()])

log = np.array(log)
marks = [*range(0, min(400, STEPS), 20), *range(400, STEPS, 200)]
curve = [[i, *[round(float(v), 3) for v in log[max(0, i - 10) : i + 40].mean(0)]] for i in marks]
a, b, c, d = WIDTHS
shapes = [[3, a, 7, 2], [a, b, 3, 2], [b, c, 3, 2], [c, d, 3, 1], [d, 8, 1, 1]]
with open("public/models/mini-yolo.json", "w") as f:
    json.dump({"layers": shapes, "stages": stages, "curve": curve}, f, separators=(",", ":"))
rows = []
for s in stages:
    w = np.frombuffer(base64.b64decode(s["layers"][0]["w"]), np.int8).reshape(a, 3, 7, 7).astype(float)
    w = (w / np.abs(w).max((1, 2, 3), keepdims=True) + 1) / 2 * 255
    rows.append(np.concatenate(list(w.round().astype(np.uint8).transpose(0, 2, 3, 1)), 1))
Image.fromarray(np.concatenate(rows, 0)).save("public/images/yolo-filters.png")
print("saved public/models/mini-yolo.json and public/images/yolo-filters.png")
