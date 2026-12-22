import { lessonOf, type Example } from "./types";

/** "lesson 3, Linear regression": numbered by the course order, the title cut at its colon. */
function from(slug: string) {
  const label = lessonOf(slug)?.label ?? slug;
  return label.replace(/^Lesson/, "lesson").split(":")[0];
}

export const fromLessons: Example[] = [
  {
    id: "house-prices-line",
    title: "The 5 houses and their best line",
    about: `The 5 houses of ${from("linear-regression")}: the best line, each house's error, and a price for 70 m².`,
    topic: "lessons",
    level: "beginner",
    lesson: "linear-regression",
    tryThis: "Change the price of the 120 m² house from 330 to 400 and see one house pull the slope up and the MSE grow.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# The 5 houses: area in m² and price in thousand euros
area = np.array([50, 80, 120, 65, 95], dtype=float)
price = np.array([150, 240, 330, 200, 270], dtype=float)

# The formula of the lesson: how x and y move together, divided by how x moves alone
x_mean, y_mean = area.mean(), price.mean()
top = np.sum((area - x_mean) * (price - y_mean))
bottom = np.sum((area - x_mean) ** 2)
w = top / bottom
b = y_mean - w * x_mean      # the line goes through the point of the means
print(f"point of the means: ({x_mean:.0f}, {y_mean:.0f})")
print(f"w = {top:.0f} / {bottom:.0f} = {w:.3f}")
print(f"b = {y_mean:.0f} - {w:.3f} * {x_mean:.0f} = {b:.2f}")
print()

# Check the line house by house
pred = w * area + b
res = price - pred
print("area  price  prediction  residual  squared")
for x, y, p, r in zip(area, price, pred, res):
    print(f"{x:4.0f}  {y:5.0f}  {p:10.1f}  {r:8.1f}  {r * r:7.1f}")
mse = np.mean(res ** 2)
print(f"\nMSE (mean of the last column) = {mse:.1f}")
print(f"a new 70 m² house: {w:.3f} * 70 + {b:.2f} = {w * 70 + b:.0f} thousand euros")

xs = np.linspace(40, 130, 2)
plt.figure(figsize=(7, 4.5))
plt.plot(xs, w * xs + b, color="crimson", label=f"y = {w:.3f}x + {b:.2f}")
plt.vlines(area, pred, price, color="gray", linestyle="--", label="errors (residuals)")
plt.scatter(area, price, s=50, zorder=3, label="the 5 houses")
plt.scatter([x_mean], [y_mean], marker="x", s=80, color="black", zorder=3, label="point of the means")
plt.scatter([70], [w * 70 + b], marker="*", s=200, color="gold", edgecolors="k", zorder=3, label="new 70 m² house")
plt.xlabel("area (m²)")
plt.ylabel("price (thousand €)")
plt.title(f"Best line, MSE = {mse:.1f}")
plt.legend()
plt.show()`,
  },
  {
    id: "descent-steps",
    title: "Gradient descent, step by step",
    about: `The table of steps on (w - 3)² of ${from("gradient-descent")}, drawn on the parabola.`,
    topic: "lessons",
    level: "beginner",
    lesson: "gradient-descent",
    tryThis: "Change the learning rate to 0.9 and see every step overshoot to the other side of 3. Then try 1.1 and see the steps run away.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

def loss(w):
    return (w - 3) ** 2

def slope(w):
    return 2 * (w - 3)       # the derivative of the loss

w = 0.0          # start
lr = 0.1         # learning rate
steps = 10

ws = [w]
print("step       w    loss   slope   new w")
for step in range(steps):
    new_w = w - lr * slope(w)          # step against the slope
    print(f"{step:4d}  {w:6.3f}  {loss(w):6.2f}  {slope(w):6.2f}  {new_w:6.3f}")
    w = new_w
    ws.append(w)

print(f"\nafter {steps} steps: w = {w:.3f}, loss = {loss(w):.4f}")
print(f"each step multiplies the distance to 3 by {(ws[2] - 3) / (ws[1] - 3):.1f}")

ws = np.array(ws)
lo, hi = min(ws.min(), 0) - 0.5, max(ws.max(), 6) + 0.5
grid = np.linspace(lo, hi, 300)
plt.figure(figsize=(7, 4.5))
plt.plot(grid, loss(grid), color="gray", label="loss (w - 3)²")
plt.plot(ws, loss(ws), "o-", color="crimson", label="steps")
for i in range(4):
    plt.annotate(str(i), (ws[i], loss(ws[i])), textcoords="offset points", xytext=(6, 6))
plt.axvline(3, color="green", linestyle=":", label="minimum at w = 3")
plt.xlabel("w")
plt.ylabel("loss")
plt.title(f"Gradient descent, learning rate {lr}")
plt.legend()
plt.show()`,
  },
  {
    id: "knn-fruits",
    title: "k-NN on 8 fruits: why scaling matters",
    about: `The 8 fruits of ${from("classic-classifiers")}: raw features vote orange, standardized features vote apple.`,
    topic: "lessons",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Change k from 3 to 1: the standardized vote becomes orange, because the nearest orange (0.74) beats the nearest apple (0.75) by a hair.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# Weight in grams and colour score from 1 (yellow) to 10 (deep red)
X = np.array([[170, 9], [180, 8], [135, 9],     # apples
              [148, 5], [155, 6], [160, 5],     # oranges
              [110, 2], [120, 1]], dtype=float) # lemons
names = np.array(["apple"] * 3 + ["orange"] * 3 + ["lemon"] * 2)
new = np.array([150, 8.0])
k = 3

def nearest(X, x, k):
    d = np.sqrt(((X - x) ** 2).sum(axis=1))
    idx = np.argsort(d)[:k]
    return idx, d[idx]

def vote(idx):
    labels, counts = np.unique(names[idx], return_counts=True)
    return labels[np.argmax(counts)]

print("Raw features, distances to (150 g, colour 8):")
idx_raw, d_raw = nearest(X, new, k)
for i, d in zip(idx_raw, d_raw):
    print(f"  {names[i]:6s} {X[i, 0]:.0f} g, colour {X[i, 1]:.0f}: {d:.2f}")
print("  vote:", vote(idx_raw))

# Standardize: subtract each column's mean, divide by its standard deviation
mu, sigma = X.mean(axis=0), X.std(axis=0)
print(f"\nweight: mean {mu[0]:.2f} g, std {sigma[0]:.2f} g")
print(f"colour: mean {mu[1]:.3f}, std {sigma[1]:.2f}")
Z, z_new = (X - mu) / sigma, (new - mu) / sigma
print(f"the new fruit becomes ({z_new[0]:.2f}, {z_new[1]:.2f})")

print("\nStandardized features:")
idx_std, d_std = nearest(Z, z_new, k)
for i, d in zip(idx_std, d_std):
    print(f"  {names[i]:6s} {X[i, 0]:.0f} g, colour {X[i, 1]:.0f}: {d:.2f}")
print("  vote:", vote(idx_std))

colours = {"apple": "crimson", "orange": "darkorange", "lemon": "gold"}
fig, ax = plt.subplots(1, 2, figsize=(11, 4.5))
for a, data, x, idx, title in [(ax[0], X, new, idx_raw, "raw"), (ax[1], Z, z_new, idx_std, "standardized")]:
    for i in idx:
        a.plot([x[0], data[i, 0]], [x[1], data[i, 1]], color="gray", linestyle="--")
    for name, c in colours.items():
        m = names == name
        a.scatter(data[m, 0], data[m, 1], color=c, edgecolors="k", s=60, label=name)
    a.scatter(*x, marker="*", s=250, color="purple", edgecolors="k", label="new fruit")
    a.set_title(f"{title} features: {k} nearest vote {vote(idx)}")
    a.legend(fontsize=8)
ax[0].set_xlabel("weight (g)")
ax[0].set_ylabel("colour score")
ax[1].set_xlabel("weight (standardized)")
ax[1].set_ylabel("colour (standardized)")
ax[1].set_aspect("equal")
plt.show()`,
  },
  {
    id: "kmeans-1d",
    title: "k-means on six numbers",
    about: `The six numbers of ${from("classic-classifiers")} with k = 2: watch the two centres move.`,
    topic: "lessons",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Start the centres at 1 and 12 instead of 2 and 4: k-means reaches 2.33 and 9.67 after a single update.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

points = np.array([1, 2, 4, 8, 9, 12], dtype=float)
centres = np.array([2.0, 4.0])      # the poor start of the lesson

def fmt(values):
    return ", ".join(f"{v:g}" for v in values)

history = [centres.copy()]
assignments = []
labels = None
for it in range(1, 20):
    # Assign: each point goes to its closest centre
    dist = np.abs(points[:, None] - centres[None, :])
    new_labels = dist.argmin(axis=1)
    if labels is not None and np.array_equal(new_labels, labels):
        print(f"Iteration {it}: nothing changes, so k-means stops.")
        break
    switched = [] if labels is None else np.where(new_labels != labels)[0]
    old = centres
    labels = new_labels
    assignments.append(labels)
    # Update: each centre moves to the mean of its points (a centre with no points stays)
    groups = [points[labels == j] for j in range(len(centres))]
    centres = np.array([g.mean() if len(g) else c for g, c in zip(groups, centres)])
    history.append(centres.copy())
    parts = "; ".join(f"[{fmt(g)}]" for g in groups)
    print(f"Iteration {it}: groups {parts} -> centres {', '.join(f'{c:.2f}' for c in centres)}")
    for i in switched:
        far = ", ".join(f"{d:g} from {c:g}" for d, c in zip(dist[i], old))
        print(f"  point {points[i]:g} switched: it is {far}")

plt.figure(figsize=(8, 3.5))
colours = ["tab:blue", "tab:orange", "tab:green", "tab:red"]
for row, (c, lab) in enumerate(zip(history[1:], assignments)):
    plt.scatter(points, np.full(len(points), row), c=[colours[j] for j in lab], s=60, zorder=3)
    for j in range(len(c)):
        old = history[row][j]
        plt.annotate("", xy=(c[j], row), xytext=(old, row - 0.35),
                     arrowprops=dict(arrowstyle="->", color=colours[j]))
        plt.scatter(c[j], row, marker="X", s=180, color=colours[j], edgecolors="k", zorder=4)
        plt.text(c[j], row + 0.2, f"{c[j]:.2f}", ha="center")
plt.scatter(history[0], np.full(len(history[0]), -0.35), marker="X", s=120, color="lightgray", edgecolors="k", label="start")
plt.yticks(range(len(assignments)), [f"iteration {i + 1}" for i in range(len(assignments))])
plt.gca().invert_yaxis()
plt.xlabel("value")
plt.title("Points coloured by their cluster; X marks the new centre")
plt.legend(loc="lower right")
plt.show()`,
  },
  {
    id: "spam-neuron",
    title: "A neuron as a spam filter",
    about: `The spam neuron of ${from("the-neuron")}: the same email scores 0.45 from a friend and 0.91 from a stranger.`,
    topic: "lessons",
    level: "beginner",
    lesson: "the-neuron",
    tryThis: "Change the bias from -1 to -3.5 and see the stranger's email go to the inbox too: the bias sets how strict the filter is.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

# Inputs: number of links, says "free" (1 or 0), sender in your contacts (1 or 0)
w = np.array([0.6, 1.5, -2.5])
b = -1.0

emails = {"from a friend": np.array([3, 1, 1]),
          "from a stranger": np.array([3, 1, 0])}
results = {}
for name, x in emails.items():
    z = w @ x + b                      # weighted sum plus bias
    p = sigmoid(z)
    results[name] = (z, p)
    verdict = "spam" if p >= 0.5 else "inbox"
    print(f"{name:16s} z = {z:.1f}   sigmoid(z) = {p:.2f}   -> {verdict}")

zs = np.linspace(-6, 6, 200)
plt.figure(figsize=(7, 4))
plt.plot(zs, sigmoid(zs), color="gray", label="sigmoid")
plt.axhline(0.5, color="black", linestyle=":", label="0.5: spam above, inbox below")
for (name, (z, p)), c in zip(results.items(), ["tab:green", "tab:red"]):
    plt.scatter(z, p, s=90, color=c, zorder=3)
    plt.annotate(f"{name}: {p:.2f}", (z, p), textcoords="offset points", xytext=(8, -12))
plt.xlabel("z = w · x + b")
plt.ylabel("spam probability")
plt.title("One neuron, two emails")
plt.legend(loc="upper left")
plt.show()`,
  },
  {
    id: "softmax-cat-dog-bird",
    title: "Softmax and temperature: cat, dog, bird",
    about: `The cat, dog and bird scores of ${from("loss-and-softmax")} at temperature 0.5, 1 and 2.`,
    topic: "lessons",
    level: "beginner",
    lesson: "loss-and-softmax",
    tryThis: "Add 0.1 and 10 to the list of temperatures: near 0 the cat takes almost everything, at 10 the three classes get almost a third each.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

classes = ["cat", "dog", "bird"]
logits = np.array([2.0, 1.0, 0.1])
temperatures = [0.5, 1, 2]

def softmax(z):
    e = np.exp(z - z.max())      # subtracting the max keeps exp from overflowing
    return e / e.sum()

def fmt(values, digits=None):
    return ", ".join(f"{v:.{digits}f}" if digits else f"{v:g}" for v in values)

print("T     logits / T       probabilities (cat, dog, bird)")
probs = {}
for T in temperatures:
    z = logits / T
    probs[T] = softmax(z)
    print(f"{T:<4}  {fmt(z):15s}  {fmt(probs[T], 3)}")

# Cross-entropy at T = 1: minus the log of the true class's probability
p = softmax(logits)
print(f"\nloss if the photo shows a cat:  -log {p[0]:.3f} = {-np.log(p[0]):.3f}")
print(f"loss if the photo shows a bird: -log {p[2]:.3f} = {-np.log(p[2]):.2f}")

x = np.arange(len(classes))
width = 0.8 / len(temperatures)
plt.figure(figsize=(7, 4))
for i, T in enumerate(temperatures):
    bars = plt.bar(x + (i - (len(temperatures) - 1) / 2) * width, probs[T], width, label=f"T = {T}")
    plt.bar_label(bars, fmt="%.3f", fontsize=7)
plt.xticks(x, classes)
plt.ylabel("probability")
plt.title("Low temperature: sharper. High temperature: flatter.")
plt.legend()
plt.show()`,
  },
  {
    id: "blur-speck",
    title: "A blur removes a speck",
    about: `The speck of ${from("convolutions")}: the 1/9 box blur turns a 190 speck on a 100 wall into 110.`,
    topic: "lessons",
    level: "beginner",
    lesson: "convolutions",
    tryThis: "Make the speck 1000 instead of 190: after the blur it is 100 + 900 / 9 = 200, so a very bright speck still leaves a clear smudge.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

wall, speck = 100, 190
img = np.full((7, 7), float(wall))
img[3, 3] = speck
kernel = np.ones((3, 3)) / 9          # nine equal weights of 1/9

# Slide the kernel over the image: multiply and add at every pixel
padded = np.pad(img, 1, mode="edge")
out = np.zeros_like(img)
for i in range(img.shape[0]):
    for j in range(img.shape[1]):
        out[i, j] = np.sum(padded[i:i + 3, j:j + 3] * kernel)

patch = img[2:5, 2:5]
print("3 x 3 patch around the speck:")
print(patch.astype(int))
print(f"8 * {wall} / 9 + {speck} / 9 = {np.sum(patch) / 9:.0f}")
print(f"\nmiddle pixel: {img[3, 3]:.0f} -> {out[3, 3]:.0f}")
print(f"it stands out by {img[3, 3] - wall:.0f} before and {out[3, 3] - wall:.0f} after")
changed = np.round(out) > wall
print(f"extra brightness: {np.sum(img - wall):.0f} in 1 pixel -> {out[3, 3] - wall:.0f} in each of {changed.sum()} pixels = {np.sum(out - wall):.0f}")
print("\nafter the blur:")
print(np.round(out).astype(int))

fig, ax = plt.subplots(1, 2, figsize=(9, 4.5))
for a, data, title in [(ax[0], img, "before"), (ax[1], out, "after the 1/9 blur")]:
    a.imshow(data, cmap="gray", vmin=wall, vmax=max(speck, wall + 1))
    for i in range(7):
        for j in range(7):
            v = data[i, j]
            a.text(j, i, f"{v:.0f}", ha="center", va="center", fontsize=8,
                   color="black" if v > (wall + speck) / 2 else "white")
    a.set_title(title)
    a.axis("off")
plt.show()`,
  },
  {
    id: "rare-disease-precision",
    title: "A good test for a rare disease",
    about: `The screening example of ${from("classification-metrics")}: recall 0.9 and 5 % false alarms give a precision of only 0.15.`,
    topic: "lessons",
    level: "beginner",
    lesson: "classification-metrics",
    tryThis: "Change prevalence from 0.01 to 0.2 (a clinic where 1 in 5 is sick): the same test now has a precision of about 0.82.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

people = 10_000
prevalence = 0.01     # 1 % of the people are sick
recall = 0.9          # the test finds 90 % of the sick
fpr = 0.05            # and wrongly flags 5 % of the healthy

sick = round(people * prevalence)
healthy = people - sick
tp = round(recall * sick)
fn = sick - tp
fp = round(fpr * healthy)
tn = healthy - fp
print(f"{sick} sick, {healthy} healthy")
print(f"TP = {tp}, FN = {fn}, FP = {fp}, TN = {tn}")

accuracy = (tp + tn) / people
precision = tp / (tp + fp)
print(f"accuracy  = ({tp} + {tn}) / {people} = {accuracy:.2f}")
print(f"precision = {tp} / ({tp} + {fp}) = {precision:.2f}")
print(f"of the people told 'you may be sick', only about {precision * 100:.0f} in 100 really are")

# The same test at other prevalences
prev = np.logspace(-3, np.log10(0.5), 200)
prec = recall * prev / (recall * prev + fpr * (1 - prev))

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
bars = ax[0].bar(["really sick (TP)", "healthy (FP)"], [tp, fp], color=["tab:red", "tab:gray"])
ax[0].bar_label(bars)
ax[0].set_title(f"The {tp + fp} people the test flags")
ax[1].semilogx(prev, prec)
ax[1].scatter([prevalence], [precision], color="crimson", zorder=3, label=f"{prevalence:.0%} sick: precision {precision:.2f}")
ax[1].set_xlabel("share of sick people (log scale)")
ax[1].set_ylabel("precision")
ax[1].set_title("Same test, recall 0.9, false-positive rate 0.05")
ax[1].legend()
plt.show()`,
  },
  {
    id: "iou-nms-lesson",
    title: "IoU and NMS by hand",
    about: `The IoU and NMS worked examples of ${from("object-detection")}, round by round.`,
    topic: "lessons",
    level: "beginner",
    lesson: "object-detection",
    tryThis: "Change threshold to 0.05: A now also removes D, and the second person is lost.",
    code: String.raw`import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

# Boxes are (x1, y1, x2, y2)
def area(r):
    return (r[2] - r[0]) * (r[3] - r[1])

def intersection(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    return w * h

def iou(a, b):
    inter = intersection(a, b)
    return inter / (area(a) + area(b) - inter)

# IoU example 1: boxes as corners
pred, truth = (70, 60, 170, 160), (50, 50, 150, 150)
inter = intersection(pred, truth)
print(f"Example 1: intersection {inter}, union {area(pred) + area(truth) - inter}, IoU {iou(pred, truth):.4f}")

# IoU example 2: boxes as (x, y, w, h), converted to corners first
def xywh_to_xyxy(b):
    x, y, w, h = b
    return (x, y, x + w, y + h)

gt2, pred2 = xywh_to_xyxy((40, 30, 120, 80)), xywh_to_xyxy((60, 50, 120, 80))
print(f"Example 2: {gt2} and {pred2}, IoU {iou(gt2, pred2):.3f}")

# NMS on the six boxes A to F
names = "ABCDEF"
boxes = [(10, 10, 110, 110), (20, 15, 120, 115), (200, 40, 280, 140),
         (60, 60, 160, 160), (205, 50, 290, 150), (70, 65, 165, 170)]
scores = [0.95, 0.90, 0.85, 0.80, 0.70, 0.60]
threshold = 0.5

def nms(threshold, verbose=False):
    order = sorted(range(len(boxes)), key=lambda i: scores[i], reverse=True)
    keep = []
    while order:
        best = order.pop(0)              # the highest score left
        keep.append(best)
        if verbose:
            print(f"\nRound {len(keep)}: keep {names[best]} ({scores[best]:.2f})")
        rest = []
        for i in order:
            inter = intersection(boxes[best], boxes[i])
            v = iou(boxes[best], boxes[i])
            if verbose and inter > 0:
                union = area(boxes[best]) + area(boxes[i]) - inter
                note = "  -> remove" if v > threshold else ""
                print(f"  IoU with {names[i]}: {inter} / {union} = {v:.2f}{note}")
            if v <= threshold:
                rest.append(i)
        order = rest
    return keep

print(f"\nNMS with threshold {threshold}:", end="")
keep = nms(threshold, verbose=True)
print("\nkept:", ", ".join(names[i] for i in keep))
for t in (0.7, 0.05):
    print(f"with threshold {t}: kept", ", ".join(names[i] for i in nms(t)))

def draw(ax, shown, title):
    for i in shown:
        x1, y1, x2, y2 = boxes[i]
        ax.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, lw=2, ec=f"C{i}"))
        ax.text(x1 + 2, y1 + 12, f"{names[i]} {scores[i]:.2f}", color=f"C{i}", fontsize=9)
    ax.set_xlim(0, 300)
    ax.set_ylim(180, 0)              # image y points down
    ax.set_aspect("equal")
    ax.set_title(title)

fig, ax = plt.subplots(1, 3, figsize=(14, 4))
for box, c, label in [(truth, "tab:green", "ground truth"), (pred, "tab:red", "prediction")]:
    ax[0].add_patch(Rectangle(box[:2], box[2] - box[0], box[3] - box[1], fill=False, lw=2, ec=c, label=label))
ix1, iy1 = max(pred[0], truth[0]), max(pred[1], truth[1])
ix2, iy2 = min(pred[2], truth[2]), min(pred[3], truth[3])
ax[0].add_patch(Rectangle((ix1, iy1), ix2 - ix1, iy2 - iy1, color="gold", alpha=0.5, label="intersection"))
ax[0].set_xlim(30, 190)
ax[0].set_ylim(180, 30)
ax[0].set_aspect("equal")
ax[0].legend(fontsize=8, loc="lower left")
ax[0].set_title(f"Example 1: IoU = {iou(pred, truth):.4f}")
draw(ax[1], range(len(boxes)), "Before NMS")
draw(ax[2], keep, f"After NMS at {threshold}")
plt.show()`,
  },
  {
    id: "ap-eight-predictions",
    title: "AP from 8 predictions",
    about: `The 8 car boxes of ${from("detection-metrics")}: 4 TP, 4 FP, car B missed, and the area under the PR curve.`,
    topic: "lessons",
    level: "intermediate",
    lesson: "detection-metrics",
    tryThis: "Change iou_thr from 0.5 to 0.6: the box at rank 7 (IoU 0.57) becomes a false positive and AP drops to 0.55.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

def iou(a, b):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, x2 - x1) * max(0, y2 - y1)
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / (area(a) + area(b) - inter)

# Ground truth: image -> list of (name, box). 5 cars in 2 images.
gts = {1: [("A", (50, 60, 150, 140)), ("B", (300, 80, 380, 150))],
       2: [("C", (40, 100, 160, 180)), ("D", (220, 90, 300, 160)), ("E", (400, 110, 470, 170))]}
# Predictions: (image, score, box)
preds = [(1, 0.95, (55, 62, 152, 145)), (2, 0.90, (45, 105, 165, 178)),
         (1, 0.80, (40, 50, 140, 135)), (2, 0.70, (232, 98, 305, 170)),
         (1, 0.60, (200, 200, 260, 250)), (1, 0.50, (320, 95, 410, 165)),
         (2, 0.40, (410, 115, 485, 180)), (2, 0.30, (500, 20, 560, 70))]
n_gt = sum(len(v) for v in gts.values())
iou_thr = 0.5

# Step 1: walk down the boxes from the highest score; each may claim one free car
matched = set()
flags = []
print("rank image score  IoU  result")
for rank, (img, score, box) in enumerate(sorted(preds, key=lambda p: -p[1]), start=1):
    ious = [(iou(box, g), name) for name, g in gts[img]]
    free = [(v, name) for v, name in ious if name not in matched and v >= iou_thr]
    best, best_name = max(ious)
    if free:
        v, name = max(free)
        matched.add(name)
        flags.append(1)
        why = f"TP, matches {name}"
    else:
        flags.append(0)
        why = "FP, duplicate" if best >= iou_thr else ("FP, IoU too low" if best > 0 else "FP, no car")
    with_name = f" with {best_name}" if best > 0 and not free else ""
    print(f"{rank:4d} {img:5d} {score:5.2f} {best:4.2f}  {why}{with_name}")
missed = [name for v in gts.values() for name, _ in v if name not in matched]
print(f"\nTP = {sum(flags)}, FP = {len(flags) - sum(flags)}, FN = {len(missed)} (missed: {', '.join(missed)})")

# Step 2: precision and recall after each box
flags = np.array(flags)
tp = np.cumsum(flags)
precision = tp / np.arange(1, len(flags) + 1)
recall = tp / n_gt
print("\nrank  precision  recall")
for k in range(len(flags)):
    print(f"{k + 1:4d}  {tp[k]}/{k + 1} = {precision[k]:.3f}   {recall[k]:.1f}")

# Step 3: the envelope (best precision from here to the end), and the area under it
envelope = np.maximum.accumulate(precision[::-1])[::-1]
steps = np.diff(np.concatenate([[0], recall]))
ap = np.sum(steps * envelope)
r11 = np.arange(11) / 10
p11 = [precision[recall >= r].max() if np.any(recall >= r) else 0 for r in r11]
print(f"\nall-point AP = {ap:.3f}")
print(f"11-point AP  = {np.mean(p11):.3f}")

fig, ax = plt.subplots(1, 3, figsize=(15, 4), gridspec_kw={"width_ratios": [1.3, 1.3, 1]})
for a, img in zip(ax[:2], (1, 2)):
    for name, (x1, y1, x2, y2) in gts[img]:
        a.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, lw=3, ec="tab:green"))
        a.text(x1, y2 + 14, name, color="tab:green", fontsize=11, weight="bold")
    for rank, (pi, score, (x1, y1, x2, y2)) in enumerate(sorted(preds, key=lambda p: -p[1]), start=1):
        if pi == img:
            c = "tab:blue" if flags[rank - 1] else "tab:red"
            a.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, fill=False, lw=1.5, ec=c, ls="--"))
            a.text(x1, y1 - 4, f"#{rank} {score:.2f}", color=c, fontsize=8)
    a.set_xlim(0, 580)
    a.set_ylim(270, 0)
    a.set_aspect("equal")
    a.set_title(f"Image {img}: green = car, blue = TP, red = FP")
r_steps = np.concatenate([[0], recall])
p_steps = np.concatenate([[envelope[0]], envelope])
ax[2].fill_between(r_steps, p_steps, step="pre", alpha=0.25, label=f"area = AP = {ap:.3f}")
ax[2].plot(recall, precision, "o-", color="tab:pink", label="raw precision")
ax[2].step(r_steps, p_steps, where="pre", color="tab:orange", lw=2.5, label="envelope")
ax[2].set_xlabel("recall")
ax[2].set_ylabel("precision")
ax[2].set_xlim(0, 1.02)
ax[2].set_ylim(0, 1.05)
ax[2].legend(loc="lower left", fontsize=8)
ax[2].set_title("PR curve")
plt.show()`,
  },
  {
    id: "iou-after-shift",
    title: "A 4-pixel shift on small and large boxes",
    about: `The shifted boxes of ${from("small-object-detection")}: IoU 0.6 for a 16 px box, 0.939 for a 128 px box.`,
    topic: "lessons",
    level: "beginner",
    lesson: "small-object-detection",
    tryThis: "Change shift from 4 to 2: the 16-pixel box now gets 0.778 and passes the 0.75 threshold.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

def box_iou(a, b):
    # boxes as (x1, y1, x2, y2)
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = w * h
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / (area(a) + area(b) - inter)

shift = 4
sizes = [16, 32, 128]
for size in sizes:
    true = (100, 100, 100 + size, 100 + size)
    pred = (100 + shift, 100, 100 + shift + size, 100 + size)   # the same box, moved right
    print(f"side {size:>3} px: IoU after a {shift}-pixel shift = {box_iou(true, pred):.3f}"
          f"   (formula (S - d) / (S + d) = {size - shift}/{size + shift})")

# How far can a box move and still pass? Solve (S - d) / (S + d) = t for d.
print()
for t in (0.75, 0.5):
    tol = ", ".join(f"{s} px box {s * (1 - t) / (1 + t):.1f}" for s in sizes)
    print(f"largest shift that keeps IoU {t}: {tol}")

shifts = np.arange(0, 17)
plt.figure(figsize=(7, 4.5))
for size in sizes:
    ious = [box_iou((0, 0, size, size), (d, 0, d + size, size)) for d in shifts]
    plt.plot(shifts, ious, marker="o", label=f"{size} px box")
plt.axvline(shift, color="crimson", alpha=0.4, label=f"shift of {shift} px")
plt.axhline(0.75, color="gray", ls="--", label="IoU 0.75")
plt.axhline(0.5, color="gray", ls=":", label="IoU 0.5")
plt.xlabel("shift in pixels")
plt.ylabel("IoU")
plt.title("The same error costs a small box much more")
plt.legend()
plt.show()`,
  },
  {
    id: "harbor-nms",
    title: "Two ships: upright or rotated boxes",
    about: `The two moored ships of ${from("oriented-object-detection")}: upright IoU 0.5509 makes NMS delete one, rotated IoU is 0.`,
    topic: "lessons",
    level: "intermediate",
    lesson: "oriented-object-detection",
    tryThis: "Change angle_deg from 45 to 0: the upright boxes now fit the ships, their IoU drops to 0, and upright NMS keeps both.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

def corners(cx, cy, w, h, angle):
    # the 4 corners of a rotated box; angle in radians, image y points down
    c, s = np.cos(angle), np.sin(angle)
    v1 = np.array([w / 2 * c, w / 2 * s])
    v2 = np.array([-h / 2 * s, h / 2 * c])
    ctr = np.array([cx, cy])
    return np.array([ctr + v1 + v2, ctr + v1 - v2, ctr - v1 - v2, ctr - v1 + v2])

def shoelace(p):
    # area of a polygon from its corners in order
    if len(p) < 3:
        return 0.0
    x, y = p[:, 0], p[:, 1]
    return abs(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y)) / 2

def cross(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def clip(subject, clipper):
    # cut away the part of subject outside each edge of clipper; what is left is the overlap
    turn = np.sign(cross(clipper[0], clipper[1], clipper[2]))
    out = list(subject)
    for k in range(len(clipper)):
        a, b = clipper[k], clipper[(k + 1) % len(clipper)]
        pts, out = out, []
        for i in range(len(pts)):
            p, q = pts[i], pts[(i + 1) % len(pts)]
            cp, cq = turn * cross(a, b, p), turn * cross(a, b, q)
            if cp >= 0:
                out.append(p)
            if (cp >= 0) != (cq >= 0):
                out.append(p + cp / (cp - cq) * (q - p))
        if not out:
            break
    return np.array(out)

def rotated_iou(p, q):
    inter = shoelace(clip(p, q))
    return inter / (shoelace(p) + shoelace(q) - inter)

def upright(p):
    (x1, y1), (x2, y2) = p.min(axis=0), p.max(axis=0)
    return np.array([[x1, y1], [x2, y1], [x2, y2], [x1, y2]])

def upright_iou(p, q):
    return rotated_iou(upright(p), upright(q))

def nms(boxes, scores, threshold, iou_fn):
    order = sorted(range(len(boxes)), key=lambda i: scores[i], reverse=True)
    keep = []
    while order:
        best = order.pop(0)
        keep.append(best)
        order = [i for i in order if iou_fn(boxes[best], boxes[i]) <= threshold]
    return keep

length, width = 60, 10
angle_deg = 45
spacing = 11              # distance between the centre lines of the two ships
angle = np.radians(angle_deg)
side = np.array([-np.sin(angle), np.cos(angle)])     # across the ship
c1 = np.array([100.0, 100.0])
c2 = c1 + spacing * side
ships = [corners(*c1, length, width, angle), corners(*c2, length, width, angle)]
scores = [0.9, 0.8]
threshold = 0.5

box = upright(ships[0])
print(f"two {length} x {width} ships at {angle_deg} degrees, {spacing} px apart: a gap of {spacing - width} px")
print(f"upright box of each ship: {box[1, 0] - box[0, 0]:.1f} x {box[2, 1] - box[0, 1]:.1f} px")
print(f"upright IoU: {upright_iou(*ships):.4f}")
print(f"rotated IoU: {rotated_iou(*ships):.4f}")
for name, fn in [("upright", upright_iou), ("rotated", rotated_iou)]:
    keep = nms(ships, scores, threshold, fn)
    print(f"{name} NMS at {threshold}: keeps {len(keep)} of 2 ships")

plt.figure(figsize=(6, 6))
ov = clip(upright(ships[0]), upright(ships[1]))
if len(ov) >= 3:
    plt.fill(*ov.T, color="gold", alpha=0.5, label="overlap of the upright boxes")
for i, (p, c) in enumerate(zip(ships, ["tab:blue", "tab:red"])):
    plt.fill(*p.T, color=c, alpha=0.5, label=f"ship {i + 1} (score {scores[i]})")
    u = np.vstack([upright(p), upright(p)[:1]])
    plt.plot(*u.T, "--", color=c)
plt.gca().invert_yaxis()
plt.gca().set_aspect("equal")
plt.title(f"Upright IoU {upright_iou(*ships):.4f}, rotated IoU {rotated_iou(*ships):.4f}")
plt.legend(loc="upper left", fontsize=8)
plt.show()`,
  },
  {
    id: "cheap-flights-cosine",
    title: "Cheap flights: embeddings vs word counts",
    about: `The search example of ${from("embeddings")}: "low-cost airfare" scores 0.996 and "cheap pizza" 0.597.`,
    topic: "lessons",
    level: "beginner",
    lesson: "embeddings",
    tryThis: "Add \"cheap airfare\" to texts: embeddings give it 0.999, but word counting gives 0.5, the same as \"cheap pizza\".",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# Example word vectors with 3 numbers: "low price", "air travel", "food"
vectors = {"cheap":    [0.9, 0.1, 0.1],
           "flights":  [0.1, 0.9, 0.0],
           "low-cost": [0.8, 0.0, 0.2],
           "airfare":  [0.2, 0.9, 0.0],
           "pizza":    [0.1, 0.0, 0.9]}

query = "cheap flights"
texts = ["low-cost airfare", "cheap pizza"]

def embed(text):
    # a simple sentence vector: the average of its word vectors
    return np.mean([vectors[w] for w in text.split()], axis=0)

def cosine(a, b):
    na, nb = np.linalg.norm(a), np.linalg.norm(b)
    return float(a @ b / (na * nb)) if na and nb else 0.0

a = embed(query)
print(f"{query!r:20s} -> {np.round(a, 3)}, length {np.linalg.norm(a):.3f}")
emb = {}
for t in texts:
    b = embed(t)
    emb[t] = cosine(a, b)
    print(f"{t!r:20s} -> {np.round(b, 3)}, length {np.linalg.norm(b):.3f}, dot {a @ b:.3f}, cosine {emb[t]:.3f}")

# Bag of words: count the words, then the same cosine
vocab = sorted({w for t in [query] + texts for w in t.split()})
def counts(text):
    return np.array([text.split().count(w) for w in vocab], dtype=float)

bow = {t: cosine(counts(query), counts(t)) for t in texts}
print("\ncosine with", repr(query))
for t in texts:
    print(f"  {t!r:20s} embeddings {emb[t]:.3f}   word counts {round(bow[t], 3):g}")

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
dims = ["low price", "air travel", "food"]
x = np.arange(len(dims))
all_texts = [query] + texts
width = 0.8 / len(all_texts)
for i, t in enumerate(all_texts):
    ax[0].bar(x + (i - (len(all_texts) - 1) / 2) * width, embed(t), width, label=t)
ax[0].set_xticks(x, dims)
ax[0].set_title("Sentence vectors (average of word vectors)")
ax[0].legend()
x = np.arange(len(texts))
b1 = ax[1].bar(x - 0.2, [emb[t] for t in texts], 0.4, label="embeddings")
b2 = ax[1].bar(x + 0.2, [bow[t] for t in texts], 0.4, label="word counts")
ax[1].bar_label(b1, fmt="%.3f")
ax[1].bar_label(b2, fmt="%.1f")
ax[1].set_xticks(x, texts)
ax[1].set_ylim(0, 1.1)
ax[1].set_title(f"Cosine similarity with {query!r}")
ax[1].legend()
plt.show()`,
  },
];
