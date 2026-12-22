import type { Example } from "./types";

export const detection: Example[] = [
  {
    id: "iou",
    title: "IoU of two boxes",
    about: "Intersection over union, the overlap score every detector uses, drawn and computed.",
    topic: "detection",
    level: "beginner",
    lesson: "object-detection",
    tryThis: "Move the predicted box to [60, 60, 140, 140] and see IoU drop to 0.",
    code: String.raw`import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

def iou(a, b):
    """Boxes are [x1, y1, x2, y2]: top-left and bottom-right corners."""
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    return inter / (area_a + area_b - inter), (ix1, iy1, ix2, iy2), inter

truth = [10, 10, 50, 60]
pred = [25, 20, 65, 70]
score, (ix1, iy1, ix2, iy2), inter = iou(truth, pred)
print("intersection area:", inter)
print(f"IoU = {score:.3f}  ->  {'match' if score >= 0.5 else 'miss'} at the usual 0.5 threshold")

fig, ax = plt.subplots(figsize=(5, 5))
ax.add_patch(Rectangle(truth[:2], truth[2] - truth[0], truth[3] - truth[1], fill=False, lw=3, ec="tab:green", label="ground truth"))
ax.add_patch(Rectangle(pred[:2], pred[2] - pred[0], pred[3] - pred[1], fill=False, lw=3, ec="tab:red", label="prediction"))
if ix2 > ix1 and iy2 > iy1:
    ax.add_patch(Rectangle((ix1, iy1), ix2 - ix1, iy2 - iy1, color="gold", alpha=0.5, label="intersection"))
ax.set_xlim(0, 150)
ax.set_ylim(150, 0)      # image coordinates: y grows downward
ax.set_aspect("equal")
ax.legend(loc="lower right")
ax.set_title(f"IoU = {score:.2f}")
plt.show()`,
  },
  {
    id: "nms",
    title: "Non-maximum suppression",
    about: "A detector fires many boxes on each object. NMS keeps the best and removes the duplicates.",
    topic: "detection",
    level: "intermediate",
    lesson: "object-detection",
    tryThis: "Lower iou_threshold to 0.1 and see a correct box on the overlapping pair get removed.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

# Boxes [x1, y1, x2, y2] and confidence scores for three objects
rng = np.random.default_rng(4)
objects = np.array([[20, 30, 90, 110], [70, 50, 140, 120], [160, 20, 230, 80]])
boxes, scores = [], []
for obj in objects:
    for _ in range(5):                       # 5 noisy guesses per object
        boxes.append(obj + rng.normal(0, 6, 4))
        scores.append(rng.uniform(0.4, 0.95))
boxes, scores = np.array(boxes), np.array(scores)

def iou(a, b):
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / (area(a) + area(b) - inter)

def nms(boxes, scores, iou_threshold=0.5):
    order = list(np.argsort(scores)[::-1])   # best score first
    keep = []
    while order:
        best = order.pop(0)
        keep.append(best)
        # drop every remaining box that overlaps the kept one too much
        order = [i for i in order if iou(boxes[best], boxes[i]) < iou_threshold]
    return keep

keep = nms(boxes, scores, iou_threshold=0.5)
print(f"{len(boxes)} boxes in, {len(keep)} boxes out")
for i in keep:
    print("kept box", boxes[i].round(), "score", scores[i].round(2))

fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for a, idx, title in [(ax[0], range(len(boxes)), "before NMS"), (ax[1], keep, "after NMS")]:
    for i in idx:
        b = boxes[i]
        a.add_patch(Rectangle(b[:2], b[2] - b[0], b[3] - b[1], fill=False, lw=1 + 2 * scores[i],
                              ec=plt.cm.plasma(scores[i])))
        if title == "after NMS":
            a.text(b[0], b[1] - 3, f"{scores[i]:.2f}", fontsize=9)
    a.set_xlim(0, 250)
    a.set_ylim(140, 0)
    a.set_aspect("equal")
    a.set_title(title)
plt.show()`,
  },
  {
    id: "precision-recall-ap",
    title: "Precision-recall curve and AP",
    about: "Rank detections by score, walk down the list, and measure the area under the curve.",
    topic: "detection",
    level: "intermediate",
    lesson: "detection-metrics",
    tryThis: "Flip the first True in hits to False (a confident mistake) and see how much AP drops.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# 12 detections sorted by score. True = matched a real object (IoU >= 0.5).
scores = np.array([0.98, 0.95, 0.91, 0.88, 0.80, 0.72, 0.66, 0.60, 0.51, 0.43, 0.35, 0.22])
hits = np.array([True, True, False, True, True, False, True, False, False, True, False, False])
n_objects = 8            # objects in the images; 2 of them were never detected

tp = np.cumsum(hits)                 # true positives so far
fp = np.cumsum(~hits)                # false positives so far
precision = tp / (tp + fp)
recall = tp / n_objects
print(" rank  score  hit    precision  recall")
for i in range(len(scores)):
    print(f"{i + 1:5d}  {scores[i]:.2f}   {str(hits[i]):5s}  {precision[i]:9.2f}  {recall[i]:6.2f}")

# AP: make precision never go up as recall grows, then sum the area under the steps
r = np.concatenate([[0], recall, [recall[-1]]])
p = np.concatenate([[1], precision, [0]])
p_env = np.maximum.accumulate(p[::-1])[::-1]
ap = np.sum((r[1:] - r[:-1]) * p_env[1:])
print(f"\nAP = {ap:.3f}   (max recall {recall[-1]:.2f}, because 2 objects were missed)")

plt.plot(recall, precision, "o--", color="gray", label="precision at each rank")
plt.step(r, p_env, where="pre", color="crimson", label="envelope used for AP")
plt.fill_between(r, p_env, step="pre", alpha=0.15, color="crimson")
plt.xlim(0, 1.02)
plt.ylim(0, 1.05)
plt.xlabel("recall")
plt.ylabel("precision")
plt.title(f"Precision-recall curve, AP = {ap:.2f}")
plt.legend()
plt.show()`,
  },
];
