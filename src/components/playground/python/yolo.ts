import type { Example } from "./types";

export const yolo: Example[] = [
  {
    id: "yolo-numpy",
    title: "A YOLO in 60 lines of NumPy",
    about: "Train a tiny one-pass detector from random numbers: a grid, a score, two classes and a box for every cell. No framework.",
    topic: "yolo",
    level: "intermediate",
    lesson: "yolo-training",
    tryThis: "Set STEPS = 100 and look at the filters: still noise. Then set BOX = 0 and see that the network finds and names the shapes, but draws useless boxes.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

STEPS, BOX = 1200, 3.0          # training steps, weight of the box loss
S, ST, G, W = 32, 8, 4, 16      # picture side, stride, grid side, window of a cell
rng = np.random.default_rng(0)

def scene():                    # one square (class 0) or cross (class 1)
    r, k = rng.integers(3, 7), rng.integers(2)
    cx, cy = rng.integers(r, S - r, 2)
    y, x = np.mgrid[:S, :S]
    near = (abs(x - cx) <= r) & (abs(y - cy) <= r)
    if k: near &= (abs(x - cx) <= 1) | (abs(y - cy) <= 1)
    return near + rng.normal(0, 0.1, (S, S)), (cx - r, cy - r, cx + r + 1, cy + r + 1, k)

def windows(img):               # what each of the 16 cells sees: 16 x 16 pixels
    p = np.pad(img, 4)
    return np.array([p[i*ST:i*ST+W, j*ST:j*ST+W].ravel() for i in range(G) for j in range(G)])

# the same weights look at every cell, like a convolution
A = rng.normal(0, 0.06, (W * W, 24)); a = np.zeros(24)       # 24 filters
B = rng.normal(0, 0.05, (24, 7)); b = np.zeros(7); b[0] = -2  # object, 2 classes, 4 sides
P = [A, a, B, b]; M = [np.zeros_like(p) for p in P]; V = [np.zeros_like(p) for p in P]
mid = np.array([[(j + .5) * ST, (i + .5) * ST] for i in range(G) for j in range(G)])
sig = lambda s: 1 / (1 + np.exp(-s))

for step in range(1, STEPS + 1):
    data = [scene() for _ in range(32)]
    X = np.concatenate([windows(im) for im, _ in data])
    H = X @ A + a; F = np.maximum(H, 0); O = F @ B + b        # one pass for all cells
    D = np.zeros_like(O); D[:, 0] = sig(O[:, 0])              # slopes: say "nothing" ...
    loss = 0
    for n, (_, (x1, y1, x2, y2, k)) in enumerate(data):       # ... except the cell with the centre
        c = n * 16 + int((y1 + y2) // 2 // ST) * G + int((x1 + x2) // 2 // ST)
        D[c, 0] -= 1
        D[c, 1:3] = sig(O[c, 1:3]) - (np.arange(2) == k)
        mx, my = mid[c % 16]
        t = np.array([mx - x1, my - y1, x2 - mx, y2 - my]) / ST   # true distances, in cells
        d = np.exp(O[c, 3:])                                      # predicted ones
        D[c, 3:] = BOX * np.sign(np.log(d) - np.log(np.maximum(t, 0.05))) * 0.3
        loss += abs(d - t).mean() * ST / 32
    grads = [X.T @ (D @ B.T * (H > 0)), (D @ B.T * (H > 0)).sum(0), F.T @ D, D.sum(0)]
    for p, g, m, v in zip(P, grads, M, V):                    # Adam
        m += 0.1 * (g / 32 - m); v += 0.001 * ((g / 32) ** 2 - v)
        p -= 0.004 * (m / (1 - 0.9 ** step)) / (np.sqrt(v / (1 - 0.999 ** step)) + 1e-8)
    if step in (1, 100, 300, 600, 1200): print(f"step {step:4d}: sides off by {loss:.1f} pixels")

fig, ax = plt.subplots(2, 6, figsize=(11, 4))
right = 0
for i in range(100):
    im, (x1, y1, x2, y2, k) = scene()
    o = np.maximum(windows(im) @ A + a, 0) @ B + b
    c = o[:, 0].argmax(); d = np.exp(o[c, 3:]) * ST; mx, my = mid[c]
    p = (mx - d[0], my - d[1], mx + d[2], my + d[3])
    w = max(0, min(x2, p[2]) - max(x1, p[0])) * max(0, min(y2, p[3]) - max(y1, p[1]))
    iou = w / ((x2-x1) * (y2-y1) + (p[2]-p[0]) * (p[3]-p[1]) - w)
    right += o[c, 1:3].argmax() == k and iou >= 0.5
    if i < 6:
        ax[0, i].imshow(im, cmap="gray"); ax[0, i].axis("off")
        ax[0, i].add_patch(plt.Rectangle((p[0]-.5, p[1]-.5), p[2]-p[0], p[3]-p[1], fill=False, ec="orange", lw=2))
        ax[0, i].set_title(f"{['square', 'cross'][o[c, 1:3].argmax()]} {sig(o[c, 0]):.2f}")
strong = np.argsort(-abs(B[:, 0]))[:6]
for i, f in enumerate(strong):
    ax[1, i].imshow(A[:, f].reshape(W, W), cmap="RdBu"); ax[1, i].axis("off"); ax[1, i].set_title(f"filter {f}")
print(f"right class and IoU of at least 0.5: {right} of 100 new pictures")
plt.tight_layout(); plt.show()
`,
  },
  {
    id: "yolo-output",
    title: "From 3,549 rows to three boxes",
    about: "The code that every YOLO needs after the network: decode the cells, drop weak ones, remove doubles.",
    topic: "yolo",
    level: "intermediate",
    lesson: "yolo-one-pass",
    tryThis: "Lower CONF to 0.05: weak false boxes appear. Then set IOU = 0.9: the doubles stay.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

CONF, IOU = 0.3, 0.45
names = ["person", "dog", "car"]
rng = np.random.default_rng(1)

# A made-up output like the one of YOLOX: one row per cell, for grids of 52, 26 and 13.
cells = np.concatenate([np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2) for g in (52, 26, 13)])
stride = np.concatenate([np.full(g * g, s) for g, s in ((52, 8), (26, 16), (13, 32))])[:, None]
out = np.zeros((len(cells), 5 + 3))
out[:, 4] = rng.random(len(out)) ** 12 * 0.2                # weak noise everywhere
out[:, 5:] = rng.random((len(out), 3)) * 0.6
true = [(90, 150, 80, 210, 0), (250, 270, 120, 90, 1), (330, 90, 60, 36, 2)]   # x, y, w, h, class
for x, y, w, h, k in true:                                  # several cells find each object
    size = 8 if w * h < 4000 else 16 if w * h < 12000 else 32
    near = np.where((stride[:, 0] == size) & (abs((cells + .5) * stride - (x, y)) < size * 1.2).all(1))[0]
    for i in near:
        jitter = rng.normal(0, 0.05, 4)
        out[i, :2] = (np.array([x, y]) / size - cells[i]) + jitter[:2]
        out[i, 2:4] = np.log(np.array([w, h]) / size) + jitter[2:]
        out[i, 4], out[i, 5 + k] = rng.uniform(0.6, 0.95), rng.uniform(0.8, 0.99)

# 1. decode: where is the box, in pixels?
xy = (out[:, :2] + cells) * stride
wh = np.exp(out[:, 2:4]) * stride
box = np.hstack([xy - wh / 2, xy + wh / 2])
cls = out[:, 5:].argmax(1)
score = out[:, 4] * out[:, 5:].max(1)
# 2. drop the cells that are not sure
ok = np.where(score >= CONF)[0]
ok = ok[np.argsort(-score[ok])]
# 3. non-maximum suppression, class by class
keep = []
for i in ok:
    double = False
    for j in keep:
        lt, rb = np.maximum(box[i, :2], box[j, :2]), np.minimum(box[i, 2:], box[j, 2:])
        inter = np.prod(np.maximum(0, rb - lt))
        union = np.prod(wh[i]) + np.prod(wh[j]) - inter
        double |= cls[i] == cls[j] and inter / union > IOU
    if not double:
        keep.append(i)
print(f"{len(out):,} answers -> {len(ok)} with a score of at least {CONF} -> {len(keep)} boxes")
for i in keep:
    print(f"{names[cls[i]]:7s} {score[i]:.2f}  from the grid with stride {stride[i, 0]:2d}  box {box[i].round().astype(int)}")

fig, ax = plt.subplots(1, 3, figsize=(11, 3.8))
for a, idx, title in zip(ax, [range(0, len(out), 3), ok, keep], ["every third answer", "sure enough", "after NMS"]):
    a.set_xlim(0, 416); a.set_ylim(416, 0); a.set_aspect("equal"); a.set_title(title)
    for i in idx:
        a.add_patch(plt.Rectangle(box[i, :2], *wh[i], fill=False, ec=f"C{cls[i]}", lw=0.3 if a is ax[0] else 1.6))
plt.tight_layout(); plt.show()
`,
  },
  {
    id: "yolo-weights",
    title: "Count the weights of YOLOv8",
    about: "Rebuild the layer list of YOLOv8 with nothing but arithmetic and get its exact number of weights, for any size.",
    topic: "yolo",
    level: "intermediate",
    lesson: "yolo-blocks",
    tryThis: "Set classes = 1 for a detector of a single kind of object. Which part becomes smaller, and by how much?",
    code: String.raw`import math

classes = 80
def conv(k, a, b):               # convolution without bias, plus batch norm
    return k * k * a * b + 2 * b
def c2f(a, b, n):                # split, n residual blocks, join
    h = b // 2
    return conv(1, a, b) + n * 2 * conv(3, h, h) + conv(1, (2 + n) * h, b)
def sppf(a, b):
    return conv(1, a, a // 2) + conv(1, 2 * a, b)
def branch(a, mid, out):         # two 3 x 3 layers and a plain 1 x 1 layer
    return conv(3, a, mid) + conv(3, mid, mid) + mid * out + out

def yolov8(depth, width, largest):
    w = lambda c: math.ceil(min(c, largest) * width / 8) * 8      # number of maps
    d = lambda n: max(round(n * depth), 1)                        # number of repeats
    c1, c2, c3, c4, c5 = (w(c) for c in (64, 128, 256, 512, 1024))
    backbone = (conv(3, 3, c1) + conv(3, c1, c2) + c2f(c2, c2, d(3)) + conv(3, c2, c3) + c2f(c3, c3, d(6))
                + conv(3, c3, c4) + c2f(c4, c4, d(6)) + conv(3, c4, c5) + c2f(c5, c5, d(3)) + sppf(c5, c5))
    neck = (c2f(c5 + c4, c4, d(3)) + c2f(c4 + c3, c3, d(3)) + conv(3, c3, c3) + c2f(c3 + c4, c4, d(3))
            + conv(3, c4, c4) + c2f(c4 + c5, c5, d(3)))
    box, cls = max(16, c3 // 4, 64), max(c3, min(classes, 100))
    head = sum(branch(c, box, 64) + branch(c, cls, classes) for c in (c3, c4, c5)) + 16   # 16: the fixed DFL weights
    return backbone, neck, head

print(f"YOLOv8 with {classes} classes")
print("size    backbone        neck        head       total")
for name, *size in [("n", .33, .25, 1024), ("s", .33, .5, 1024), ("m", .67, .75, 768), ("l", 1, 1, 512), ("x", 1, 1.25, 512)]:
    parts = yolov8(*size)
    print(f"  {name} " + "".join(f"{p:12,}" for p in (*parts, sum(parts))))
`,
  },
  {
    id: "box-loss-race",
    title: "IoU, GIoU and CIoU race",
    about: "Three losses push the same 200 random boxes to their targets. Which one gets them there?",
    topic: "yolo",
    level: "intermediate",
    lesson: "yolo-training",
    tryThis: "Change the spread of the start boxes from 0.8 to 0.3, so that most of them overlap their target. Now plain IoU is almost as good.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

def losses(p, t):                       # boxes as x, y, w, h; one row per box
    p1, p2, t1, t2 = p[:, :2] - p[:, 2:] / 2, p[:, :2] + p[:, 2:] / 2, t[:, :2] - t[:, 2:] / 2, t[:, :2] + t[:, 2:] / 2
    inter = np.prod(np.maximum(0, np.minimum(p2, t2) - np.maximum(p1, t1)), 1)
    union = np.prod(p[:, 2:], 1) + np.prod(t[:, 2:], 1) - inter
    hull = np.maximum(p2, t2) - np.minimum(p1, t1)
    iou = inter / union
    area = np.prod(hull, 1)
    far = ((p[:, :2] - t[:, :2]) ** 2).sum(1) / (hull ** 2).sum(1)
    v = 4 / np.pi ** 2 * (np.arctan(t[:, 2] / t[:, 3]) - np.arctan(p[:, 2] / p[:, 3])) ** 2
    return {"IoU": 1 - iou, "GIoU": 1 - iou + (area - union) / area, "CIoU": 1 - iou + far + v * v / (1 - iou + v + 1e-9)}, iou

rng = np.random.default_rng(0)
n = 200
target = np.c_[np.zeros((n, 2)), rng.uniform(0.2, 0.6, (n, 2))]
start = np.c_[rng.uniform(-0.8, 0.8, (n, 2)), rng.uniform(0.2, 0.6, (n, 2))]
print("boxes that touch their target at the start:", int((losses(start, target)[1] > 0).sum()), "of", n)

for name in ("IoU", "GIoU", "CIoU"):
    p, curve = start.copy(), []
    for step in range(400):
        slope = np.zeros_like(p)
        for k in range(4):              # measure the slope with a tiny change of each number
            e = np.zeros(4); e[k] = 1e-4
            slope[:, k] = (losses(p + e, target)[0][name] - losses(p - e, target)[0][name]) / 2e-4
        iou = losses(p, target)[1]
        p -= 0.0025 * ((2 - iou) * np.minimum(1, 0.05 + 3 * (1 - iou)))[:, None] * slope
        p[:, 2:] = np.maximum(p[:, 2:], 0.02)
        curve.append(iou.mean())
    iou = losses(p, target)[1]
    plt.plot(curve, label=name)
    print(f"{name:5s} mean IoU {iou.mean():.2f}, still no contact: {int((iou == 0).sum())} boxes")
plt.xlabel("training step"); plt.ylabel("mean IoU"); plt.legend(); plt.show()
`,
  },
  {
    id: "detector-cost",
    title: "The work of one stage and two stages",
    about: "Count the multiplications of Faster R-CNN, RetinaNet and FCOS for any picture size and any number of proposals.",
    topic: "yolo",
    level: "intermediate",
    lesson: "one-vs-two-stage",
    tryThis: "Set FC = 25088 * 4096 + 4096 * 4096, the second stage of 2015 with VGG-16. With 1,000 proposals it now costs as much as everything else together.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

SIDE, CLASSES = 800, 91               # picture side in pixels, classes (with background)
FC = 256 * 7 * 7 * 1024 + 1024 * 1024 # the two layers of the second stage, for one proposal

def places(strides):                  # how many cells do the maps have together?
    return sum(int(np.ceil(SIDE / s)) ** 2 for s in strides)

scale = (SIDE / 800) ** 2
body = 52.1e9 * scale                 # ResNet-50, counted once at 800 x 800
conv = 256 * 256 * 9                  # one 3 x 3 layer with 256 maps, for one place

fine = places([4, 8, 16, 32, 64])     # Faster R-CNN also uses the finest map
rest = places([8, 16, 32, 64, 128])
rpn = fine * (conv + 256 * 15)        # one layer, then 3 scores and 12 box numbers
retina = rest * (8 * conv + 256 * 9 * (9 * CLASSES + 36))
fcos = rest * (8 * conv + 256 * 9 * (CLASSES + 5))
each = FC + 1024 * (CLASSES + 4 * CLASSES)

print(f"{SIDE} x {SIDE} pixels, in billions of multiplications")
print(f"places: Faster R-CNN {fine:,}, RetinaNet and FCOS {rest:,}")
print(f"RetinaNet: {(body + 10.2e9 * scale + retina) / 1e9:6.1f}")
print(f"FCOS:      {(body + 10.2e9 * scale + fcos) / 1e9:6.1f}")
counts = [10, 50, 100, 300, 1000, 2000]
total = [body + 36.2e9 * scale + rpn + n * each for n in counts]
for n, t in zip(counts, total):
    print(f"Faster R-CNN with {n:5,} proposals: {t / 1e9:6.1f}, second stage {100 * n * each / t:4.1f} %")

plt.plot(counts, np.array(total) / 1e9, "o-", color="tab:purple", label="Faster R-CNN")
plt.axhline((body + 10.2e9 * scale + retina) / 1e9, color="tab:blue", label="RetinaNet")
plt.axhline((body + 10.2e9 * scale + fcos) / 1e9, color="tab:green", label="FCOS")
plt.xlabel("proposals"); plt.ylabel("billions of multiplications"); plt.ylim(0); plt.legend(); plt.show()
`,
  },
  {
    id: "proposal-recall",
    title: "How many proposals are enough?",
    about: "A made-up first stage scores 1,000 places. How many must go on so that no object is lost?",
    topic: "yolo",
    level: "beginner",
    lesson: "one-vs-two-stage",
    tryThis: "Set OBJECTS = 30, a crowded street. The number of proposals that you need grows with it. Then set SKILL = 1.5, a poor first stage.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

OBJECTS, SKILL = 6, 3.0        # objects per picture; how well the first stage scores them
PLACES, PICTURES = 1000, 400
rng = np.random.default_rng(0)

counts = [1, 2, 5, 10, 20, 50, 100, 300]
kept = np.zeros(len(counts))
for _ in range(PICTURES):
    score = rng.normal(0, 1, PLACES)
    score[:OBJECTS] += SKILL                      # the first places hold the objects
    rank = np.empty(PLACES, int)
    rank[np.argsort(-score)] = np.arange(PLACES)  # 0: the best score of the picture
    kept += [(rank[:OBJECTS] < n).mean() for n in counts]
kept /= PICTURES

print(f"{OBJECTS} objects per picture")
for n, k in zip(counts, kept):
    print(f"{n:4d} proposals: {100 * k:5.1f} % of the objects reach the second stage")
print("The second stage can never find more than that, however good it is.")

plt.plot(counts, 100 * kept, "o-"); plt.xscale("log"); plt.ylim(0, 102)
plt.xlabel("proposals"); plt.ylabel("% of objects that go on"); plt.show()
`,
  },
];
