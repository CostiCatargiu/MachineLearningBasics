"""Trains the detectors of the lesson "One stage or two" (needs: pip install torch torchvision numpy).

Three small detectors with the same backbone learn the same pictures (circles, squares and triangles, 96 x 96) with the
same number of steps:
  one    one stage: every cell predicts a class and a box
  two    two stages: every cell proposes a box, then a second small network looks at each proposal
  wide   one stage again, with a larger head: about the work of "two" with 20 proposals

  python scripts/train-one-vs-two.py one 1        train one detector with one random seed (writes one-vs-two/one-1.pt)
  python scripts/train-one-vs-two.py report       test all of them and write public/models/one-vs-two.json
The browser reads the same weights in src/components/demos/inside/twoStage.ts.
"""
import base64
import json
import os
import sys

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision.ops import batched_nms, box_iou, nms

SIDE, STRIDE, GRID, ROI = 96, 8, 12, 5
STEPS, BATCH, POOL, TESTS = 4000, 32, 12000, 600
KEEP = 20  # proposals per picture, in training and in the main test
FOLDER = "one-vs-two"


# ---------- pictures ----------
def distance(kind, x, y, r):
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
    if rng.random() < 0.4:
        turn, f = rng.uniform(0, 2 * np.pi), rng.uniform(3, 9)
        img = img + 0.12 * np.sign(np.sin(2 * np.pi * f * (xx * np.cos(turn) + yy * np.sin(turn))))[..., None] * rng.uniform(0.3, 1)
    return np.clip(img + rng.normal(0, rng.uniform(0, 0.05), img.shape), 0, 1)


def scene(rng):
    """One to ten shapes of any size: a third small (5 to 9 pixels wide), a third medium, a third large (18 to 36)."""
    img = background(rng)
    yy, xx = np.mgrid[0:SIDE, 0:SIDE] + 0.5
    placed, n = [], rng.integers(1, 11)
    for _ in range(80):
        if len(placed) == n:
            break
        r = rng.uniform(*[(2.5, 4.5), (4.5, 9), (9, 18)][rng.integers(3)])
        cx, cy = rng.uniform(r + 1, SIDE - r - 1, 2)
        if any(max(abs(cx - o[1]), abs(cy - o[2])) < (r + o[3]) * 0.8 for o in placed):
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


# ---------- networks ----------
def block(a, b, k, s, pad=None):
    return nn.Sequential(nn.Conv2d(a, b, k, s, k // 2 if pad is None else pad, bias=False), nn.BatchNorm2d(b), nn.SiLU())


class Detector(nn.Module):
    def __init__(self, kind):
        super().__init__()
        self.kind = kind
        self.blocks = nn.ModuleList([block(3, 12, 7, 2), block(12, 24, 3, 2), block(24, 40, 3, 2), block(40, 40, 3, 1)])
        if kind == "wide":
            self.fine, self.mix = block(24, 24, 3, 2), block(64, 34, 3, 1)
        self.head = nn.Conv2d(34 if kind == "wide" else 40, 5 if kind == "two" else 8, 1)  # object, (3 classes), 4 sides
        nn.init.zeros_(self.head.bias)
        if kind == "two":
            self.look = block(64, 32, 3, 1, 0)  # on a 5 x 5 crop, without padding: 3 x 3 left
            self.full = nn.Linear(32 * 9, 48)
            self.out = nn.Linear(48, 8)  # background, 3 classes, 4 corrections
            nn.init.zeros_(self.out.weight)
            nn.init.zeros_(self.out.bias)

    def forward(self, x):
        x = x - 0.5
        maps = []
        for b in self.blocks:
            x = b(x)
            maps.append(x)
        if self.kind == "wide":
            x = self.mix(torch.cat([self.fine(maps[1]), x], 1))
        return self.head(x), maps

    def second(self, maps, boxes):
        """The second stage: cut 5 x 5 values out of two maps for each box, then class scores and a corrected box."""
        crops = cut([maps[1], maps[3]], boxes)
        out = self.out(F.silu(self.full(self.look(crops).flatten(1))))
        return out[:, :4], move(torch.cat(boxes), out[:, 4:])


def cut(maps, boxes):
    """RoIAlign to 5 x 5 with 2 x 2 points per value: the numbers of torchvision.ops.roi_align, but faster on a CPU."""
    most = max(len(b) for b in boxes)
    b = torch.stack([F.pad(b, (0, 0, 0, most - len(b))) for b in boxes])[:, :, None]
    at = (torch.arange(2 * ROI) + 0.5) / (2 * ROI)
    x, y = b[..., 0] + at * (b[..., 2] - b[..., 0]), b[..., 1] + at * (b[..., 3] - b[..., 1])
    grid = torch.stack([x[:, :, None].expand(-1, -1, 2 * ROI, -1), y[:, :, :, None].expand(-1, -1, -1, 2 * ROI)], -1) * 2 / SIDE - 1
    used = torch.arange(most) < torch.tensor([len(b) for b in boxes])[:, None]
    values = torch.cat([F.grid_sample(m, grid.flatten(1, 2), padding_mode="border", align_corners=False) for m in maps], 1)
    return values.unflatten(3, (ROI, 2)).mean(4).unflatten(2, (most, ROI, 2)).mean(4).transpose(1, 2)[used]


def move(b, t):
    w, h = b[:, 2] - b[:, 0], b[:, 3] - b[:, 1]
    x, y = (b[:, 0] + b[:, 2]) / 2 + t[:, 0] * w * 0.2, (b[:, 1] + b[:, 3]) / 2 + t[:, 1] * h * 0.2
    w, h = w * torch.exp((t[:, 2] * 0.2).clamp(-2, 2)), h * torch.exp((t[:, 3] * 0.2).clamp(-2, 2))
    return torch.stack([x - w / 2, y - h / 2, x + w / 2, y + h / 2], 1)


def cells_to_boxes(raw):
    """Distances to the four sides (logarithms, in cells) to corners. raw: n x 4 x 12 x 12."""
    m = (torch.arange(GRID) + 0.5) * STRIDE
    d = torch.exp(raw.clamp(-4, 4)) * STRIDE
    return torch.stack([m[None, None] - d[:, 0], m[None, :, None] - d[:, 1], m[None, None] + d[:, 2], m[None, :, None] + d[:, 3]], -1).flatten(1, 2)


@torch.no_grad()
def proposals(out, keep):
    boxes, score = cells_to_boxes(out[:, 1:]).clamp(0, SIDE), out[:, 0].flatten(1)
    chosen = []
    for b, s in zip(boxes, score):
        ok = ((b[:, 2] - b[:, 0]) > 1) & ((b[:, 3] - b[:, 1]) > 1)
        b, s = b[ok], s[ok]
        chosen.append(b[nms(b, s, 0.7)[:keep]])
    return chosen


# ---------- losses ----------
def assign(boxes):
    target = np.full((len(boxes), GRID, GRID), -1)
    middle = (np.arange(GRID) + 0.5) * STRIDE
    for i, b in enumerate(boxes):
        order = np.argsort(-(b[:, 2] - b[:, 0]))
        centre = (b[:, :2] + b[:, 2:4]) / 2
        for j in order:
            reach = min((b[j, 2] - b[j, 0]) / 2 * 0.9, STRIDE)
            near = np.abs(middle[:, None] - centre[j]) < reach
            target[i][near[:, 1][:, None] & near[:, 0][None]] = j
        for j in order:
            x, y = np.minimum(centre[j] // STRIDE, GRID - 1).astype(int)
            target[i, y, x] = j
    return torch.from_numpy(target)


def iou_loss(p, t):
    w = (torch.minimum(p[:, 2], t[:, 2]) - torch.maximum(p[:, 0], t[:, 0])).clamp(0)
    h = (torch.minimum(p[:, 3], t[:, 3]) - torch.maximum(p[:, 1], t[:, 1])).clamp(0)
    area = lambda b: (b[:, 2] - b[:, 0]) * (b[:, 3] - b[:, 1])
    return 1 - w * h / (area(p) + area(t) - w * h)


def loss_of(net, x, boxes, gen):
    out, maps = net(x)
    target = assign(boxes)
    yes = target >= 0
    n = yes.sum()
    i, y, c = torch.where(yes)
    true = torch.stack([torch.from_numpy(boxes[a][b]) for a, b in zip(i.tolist(), target[yes].tolist())])
    total = F.binary_cross_entropy_with_logits(out[:, 0], yes.float(), reduction="sum") / n
    if net.kind != "two":
        total = total + F.binary_cross_entropy_with_logits(out[i, 1:4, y, c], F.one_hot(true[:, 4].long(), 3).float(), reduction="sum") / n
    total = total + 3 * iou_loss(cells_to_boxes(out[:, -4:])[i, y * GRID + c], true).mean()
    if net.kind != "two":
        return total
    # the second stage learns from 32 boxes per picture, at most one in four with an object
    rois, label, goal = [], [], []
    for p, b in zip(proposals(out, 60), boxes):
        t = torch.from_numpy(b)
        size = (t[:, 2] - t[:, 0])[:, None]
        near = t[:, :4].repeat(3, 1) + (torch.rand(3 * len(t), 4, generator=gen) - 0.5) * 0.3 * size.repeat(3, 1)
        p = torch.cat([p, near])
        best, j = box_iou(p, t[:, :4]).max(1)
        good, bad = torch.where(best >= 0.5)[0], torch.where(best < 0.5)[0]
        good = good[torch.randperm(len(good), generator=gen)[:8]]
        bad = bad[torch.randperm(len(bad), generator=gen)[: 32 - len(good)]]
        pick = torch.cat([good, bad])
        rois.append(p[pick])
        label.append(torch.where(best[pick] >= 0.5, t[j[pick], 4].long() + 1, 0))
        goal.append(t[j[pick], :4])
    label, goal = torch.cat(label), torch.cat(goal)
    score, box = net.second(maps, rois)
    good = label > 0
    return total + F.cross_entropy(score, label) * 2 + 3 * iou_loss(box[good], goal[good]).mean()


# ---------- test ----------
@torch.no_grad()
def detect(net, x, keep=KEEP, low=0.02):
    """Per picture: boxes, scores and classes after non-maximum suppression."""
    if len(x) > 100:
        return [f for part in x.split(100) for f in detect(net, part, keep, low)]
    out, maps = net(x)
    found = []
    if net.kind == "two":
        rois = proposals(out, keep)
        score, box = net.second(maps, rois)
        p = score.softmax(1)[:, 1:]
        parts = zip(box.split([len(r) for r in rois]), p.split([len(r) for r in rois]))
    else:
        parts = zip(cells_to_boxes(out[:, 4:]), (out[:, :1].sigmoid() * out[:, 1:4].sigmoid()).flatten(2).transpose(1, 2))
    for b, p in parts:
        s, k = p.max(1)
        ok = s > low
        b, s, k = b[ok], s[ok], k[ok]
        j = batched_nms(b, s, k, 0.5)
        found.append((b[j].numpy(), s[j].numpy(), k[j].numpy()))
    return found


def average_precision(found, boxes, limit, sizes=(0, 1e9)):
    """AP over the three classes. Objects outside the sizes are left out, with the boxes that find them (as COCO does)."""
    result = []
    for k in range(3):
        rows, total = [], 0
        for (b, s, c), t in zip(found, boxes):
            t = t[t[:, 4] == k]
            b, s = b[c == k], s[c == k]
            wide = t[:, 2] - t[:, 0]
            inside = (wide >= sizes[0]) & (wide < sizes[1])
            total += inside.sum()
            used = np.zeros(len(t), bool)
            m = box_iou(torch.from_numpy(b), torch.from_numpy(t[:, :4])).numpy() if len(b) and len(t) else np.zeros((len(b), len(t)))
            for i in np.argsort(-s):
                best, at = -1, limit
                for j in range(len(t)):
                    if not used[j] and m[i, j] >= at and not (best >= 0 and inside[best] and not inside[j]):
                        best, at = j, m[i, j]
                if best >= 0:
                    used[best] = True
                    if inside[best]:
                        rows.append((s[i], 1))
                elif sizes[0] <= np.sqrt(max(0, (b[i, 2] - b[i, 0]) * (b[i, 3] - b[i, 1]))) < sizes[1]:
                    rows.append((s[i], 0))
        rows.sort(key=lambda q: -q[0])
        hits = np.cumsum([h for _, h in rows])
        if not len(hits):
            result.append(0.0)
            continue
        precision = np.maximum.accumulate((hits / np.arange(1, len(hits) + 1))[::-1])[::-1]
        result.append(float(np.sum(np.diff(np.r_[0, hits / total]) * precision)))
    return 100 * float(np.mean(result))


def train(kind, seed):
    torch.manual_seed(seed)
    rng, gen = np.random.default_rng(seed), torch.Generator().manual_seed(seed)
    net = Detector(kind)
    opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=0.02)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=STEPS, pct_start=0.1)
    pool = [scene(rng) for _ in range(POOL)]
    for step in range(STEPS):
        pictures, boxes = [], []
        for i in rng.integers(POOL, size=BATCH):
            img, b = pool[i][0], pool[i][1].copy()
            if rng.random() < 0.5:
                img, b[:, [0, 2]] = img[:, ::-1], SIDE - b[:, [2, 0]]
            pictures.append(img[..., rng.permutation(3)])
            boxes.append(b)
        loss = loss_of(net, torch.from_numpy(np.stack(pictures)).permute(0, 3, 1, 2), boxes, gen)
        opt.zero_grad()
        loss.backward()
        opt.step()
        plan.step()
        if step % 500 == 499:
            print(kind, seed, step + 1, round(loss.item(), 3), flush=True)
    os.makedirs(FOLDER, exist_ok=True)
    torch.save(net.state_dict(), f"{FOLDER}/{kind}-{seed}.pt")


def test_set():
    t = [scene(np.random.default_rng(10**6 + i)) for i in range(TESTS)]
    return torch.from_numpy(np.stack([a for a, _ in t])).permute(0, 3, 1, 2), [b for _, b in t]


# ---------- report ----------
def merged(layer):
    """A convolution with its batch normalisation folded in, or a plain layer, as 8-bit integers with one scale per filter."""
    if isinstance(layer, nn.Sequential):
        conv, bn = layer[0], layer[1]
        k = bn.weight / torch.sqrt(bn.running_var + bn.eps)
        w, b = conv.weight * k.view(-1, 1, 1, 1), bn.bias - bn.running_mean * k
    else:
        w, b = layer.weight, layer.bias
    scale = w.flatten(1).abs().amax(1) / 127
    q = torch.round(w / scale.view(-1, *[1] * (w.dim() - 1))).to(torch.int8)
    return {"w": base64.b64encode(q.numpy().tobytes()).decode(), "s": [float(f"{v:.5g}") for v in scale], "b": [float(f"{v:.5g}") for v in b]}


@torch.no_grad()
def report(seeds):
    x, boxes = test_set()
    count = np.array([len(b) for b in boxes])
    result = {k: [] for k in ("one", "two", "wide")}
    nets = {}
    for kind in result:
        for seed in seeds:
            net = Detector(kind)
            net.load_state_dict(torch.load(f"{FOLDER}/{kind}-{seed}.pt"))
            net.eval()
            if seed == 1:
                nets[kind] = net
            ap = lambda f, v, s=(0, 1e9), pick=None: round(average_precision(f if pick is None else [f[i] for i in pick], boxes if pick is None else [boxes[i] for i in pick], v, s), 1)
            f = detect(net, x)
            row = {"iou": [ap(f, v) for v in (0.5, 0.6, 0.7, 0.75, 0.8, 0.9)]}
            row["size"] = [[ap(f, v, s) for s in ((0, 9), (9, 18), (18, 99))] for v in (0.5, 0.75)]
            row["crowd"] = [[ap(f, v, pick=np.where((count >= a) & (count <= b))[0]) for a, b in ((1, 3), (4, 7), (8, 10))] for v in (0.5, 0.75)]
            if kind == "two":
                row["keep"] = [[ap(g, v) for g in [detect(net, x, n)] for v in (0.5, 0.75, 0.9)] for n in (1, 2, 5, 10, 20, 50)]
                out, maps = net(x[:200])
                looks = []
                rois = proposals(out, KEEP)
                n = [len(r) for r in rois]
                for look in range(4):
                    q = [box_iou(r, torch.from_numpy(b[:, :4])).max(1)[0] for r, b in zip(rois, boxes)]
                    if look == 0:
                        on = torch.cat(q) >= 0.5
                    score, box = net.second(maps, list(rois))
                    looks.append(round(float(torch.cat(q)[on].mean()), 3))
                    rois = list(box.split(n))
                row["looks"], row["on"] = looks, int(on.sum())
                row["positive"] = round(float(on.float().mean()), 3)
            result[kind].append(row)
            print(kind, seed, json.dumps(row), flush=True)
    target = assign(boxes) >= 0
    out = {"cells": round(float(target.float().mean()), 3), "results": result, "weights": {k: sum(p.numel() for p in n.parameters()) for k, n in nets.items()}}
    out["nets"] = {}
    for k, n in nets.items():
        parts = [*n.blocks, *([n.fine, n.mix] if k == "wide" else []), n.head, *([n.look, n.full, n.out] if k == "two" else [])]
        out["nets"][k] = [merged(p) for p in parts]
    with open("public/models/one-vs-two.json", "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print("saved public/models/one-vs-two.json")


if __name__ == "__main__" and sys.argv[1:2] == ["report"]:
    report(range(1, 6))
elif __name__ == "__main__":
    torch.set_num_threads(1)
    x, boxes = test_set()
    kind, seed = sys.argv[1], int(sys.argv[2])
    train(kind, seed)
    net = Detector(kind)
    net.load_state_dict(torch.load(f"{FOLDER}/{kind}-{seed}.pt"))
    found = detect(net.eval(), x)
    print(kind, seed, "weights", sum(p.numel() for p in net.parameters()), "AP at 0.5, 0.75, 0.9:", [round(average_precision(found, boxes, v), 1) for v in (0.5, 0.75, 0.9)], flush=True)
