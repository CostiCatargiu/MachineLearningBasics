import type { Example } from "./types";

export const classify: Example[] = [
  {
    id: "compare-classifiers",
    title: "Six classifiers on real data",
    about: "Logistic regression, k-NN, naive Bayes, SVM, a tree and a forest on the same medical table, with cross-validation.",
    topic: "classify",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Remove StandardScaler() from the k-NN line and see how much k-NN loses without scaling.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier

# 569 tumours, 30 measurements each: malignant or benign
X, y = load_breast_cancer(return_X_y=True)

# Methods that use distances or weights get scaled features
models = {
    "logistic regression": make_pipeline(StandardScaler(), LogisticRegression()),
    "k-NN (k = 5)": make_pipeline(StandardScaler(), KNeighborsClassifier(5)),
    "naive Bayes": GaussianNB(),
    "SVM (RBF)": make_pipeline(StandardScaler(), SVC()),
    "decision tree": DecisionTreeClassifier(max_depth=4, random_state=0),
    "random forest": RandomForestClassifier(100, random_state=0),
}

names, means, stds = [], [], []
for name, model in models.items():
    s = cross_val_score(model, X, y, cv=5)      # 5 scores on unseen folds
    names.append(name); means.append(s.mean()); stds.append(s.std())
    print(f"{name:20s} {s.mean():.3f}  +/- {s.std():.3f}")

plt.barh(names[::-1], means[::-1], xerr=stds[::-1], color="slateblue", alpha=0.8, capsize=4)
plt.xlim(0.85, 1)
plt.xlabel("accuracy, 5-fold cross-validation")
plt.title("A simple linear model is hard to beat here")
plt.tight_layout()
plt.show()`,
  },
  {
    id: "digits-mistakes",
    title: "Read handwritten digits, and see the mistakes",
    about: "An SVM learns 8 × 8 digit images; the plot shows the ones it gets wrong.",
    topic: "classify",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Change gamma to 0.01. The training accuracy goes up and the test accuracy collapses: overfitting.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.svm import SVC

digits = load_digits()
X_train, X_test, y_train, y_test, _, img = train_test_split(
    digits.data, digits.target, digits.images, test_size=0.4, random_state=0)

model = SVC(gamma=0.001).fit(X_train, y_train)
pred = model.predict(X_test)
wrong = np.flatnonzero(pred != y_test)
print(f"train accuracy {model.score(X_train, y_train):.3f}")
print(f"test accuracy  {np.mean(pred == y_test):.3f}")
print(f"{len(wrong)} mistakes in {len(y_test)} images")

n = min(10, len(wrong))
fig, axes = plt.subplots(2, 5, figsize=(8, 3.8))
for ax in axes.ravel():
    ax.axis("off")
for ax, i in zip(axes.ravel(), wrong[:n]):
    ax.imshow(img[i], cmap="gray_r")
    ax.set_title(f"is {y_test[i]}, said {pred[i]}", fontsize=10)
plt.suptitle("Would you have read these correctly?")
plt.tight_layout()
plt.show()`,
  },
  {
    id: "choose-threshold",
    title: "Choose a threshold by its cost",
    about: "A missed fraud costs 50 times as much as a false alarm. Which threshold is cheapest?",
    topic: "classify",
    level: "intermediate",
    lesson: "classification-metrics",
    tryThis: "Set the cost of a miss to 2 instead of 50 and watch the best threshold move to the right.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# Scores of a fraud model: 5,000 payments, 2 % of them fraud
rng = np.random.default_rng(0)
fraud = np.arange(5000) < 100
score = np.where(fraud, rng.beta(5, 3, 5000), rng.beta(2, 7, 5000))

cost_miss, cost_alarm = 50, 1

thresholds = np.linspace(0, 1, 101)
cost, recall, precision = [], [], []
for t in thresholds:
    flag = score >= t
    miss = np.sum(~flag & fraud)
    alarm = np.sum(flag & ~fraud)
    cost.append(cost_miss * miss + cost_alarm * alarm)
    recall.append(np.sum(flag & fraud) / fraud.sum())
    precision.append(np.sum(flag & fraud) / max(1, flag.sum()))

best = int(np.argmin(cost))
print(f"best threshold {thresholds[best]:.2f}, cost {cost[best]}")
print(f"  recall {recall[best]:.2f}, precision {precision[best]:.2f}")
print(f"at 0.50 the cost is {cost[50]}")

plt.plot(thresholds, cost, color="crimson", lw=2, label="total cost")
plt.axvline(thresholds[best], ls="--", color="gray", label="cheapest")
plt.xlabel("threshold")
plt.ylabel("cost")
plt.title("0.5 is only a default, not the best choice")
plt.legend()
plt.show()`,
  },
  {
    id: "roc-by-hand",
    title: "ROC curve and AUC by hand",
    about: "Build the ROC curve threshold by threshold, and check what AUC really means.",
    topic: "classify",
    level: "intermediate",
    lesson: "classification-metrics",
    tryThis: "Change the 1.5 to 0. The classes then overlap completely and the AUC falls to about 0.5.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
neg = rng.normal(0, 1, 300)       # scores of the negatives
pos = rng.normal(1.5, 1, 100)     # scores of the positives

# Lower the threshold step by step and count
order = np.sort(np.concatenate([neg, pos]))[::-1]
tpr = np.array([0] + [np.mean(pos >= t) for t in order])
fpr = np.array([0] + [np.mean(neg >= t) for t in order])
auc = np.sum(np.diff(fpr) * (tpr[1:] + tpr[:-1]) / 2)

# The meaning: a random positive scores above a random negative
pairs = np.mean(pos[:, None] > neg[None, :])
print(f"area under the curve           {auc:.4f}")
print(f"share of pairs ranked correctly {pairs:.4f}")

plt.plot(fpr, tpr, lw=2.5, color="slateblue", label=f"AUC {auc:.2f}")
plt.fill_between(fpr, tpr, alpha=0.15, color="slateblue")
plt.plot([0, 1], [0, 1], "--", color="gray", label="guessing")
plt.xlabel("false positive rate")
plt.ylabel("true positive rate (recall)")
plt.legend()
plt.title("AUC: how often a positive outranks a negative")
plt.show()`,
  },
  {
    id: "rare-class",
    title: "When one class is rare",
    about: "95 % accuracy that finds almost nothing, and how class weights fix it.",
    topic: "classify",
    level: "intermediate",
    lesson: "classification-metrics",
    tryThis: "Raise n to 60000 and set the rare share to 0.01. Which of the two models still finds the rare class?",
    code: String.raw`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
n, rare = 6000, 0.05
y = (rng.random(n) < rare).astype(int)
X = rng.normal(0, 1, (n, 2)) + 1.2 * y[:, None]     # the classes overlap
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.5, random_state=0, stratify=y)

print(f"always answer 'common': accuracy {np.mean(y_test == 0):.3f}, recall 0.000\n")
for weight in (None, "balanced"):
    model = LogisticRegression(class_weight=weight).fit(X_train, y_train)
    tn, fp, fn, tp = confusion_matrix(y_test, model.predict(X_test)).ravel()
    print(f"class_weight = {weight}")
    print(f"  accuracy  {(tp + tn) / len(y_test):.3f}")
    print(f"  recall    {tp / (tp + fn):.3f}   ({tp} of {tp + fn} rare cases found)")
    print(f"  precision {tp / (tp + fp):.3f}   ({fp} false alarms)\n")
print("The balanced model has the lower accuracy and is the useful one.")`,
  },
  {
    id: "forest-importance",
    title: "Which features matter?",
    about: "A random forest on wine data, and what happens to its accuracy when one column is shuffled.",
    topic: "classify",
    level: "intermediate",
    lesson: "classic-classifiers",
    tryThis: "Keep only the three best columns: X = X[:, order[:3]]. How much accuracy is left?",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_wine
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

wine = load_wine()
X, y = wine.data, wine.target
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.4, random_state=0, stratify=y)
forest = RandomForestClassifier(200, random_state=0).fit(X_train, y_train)
base = forest.score(X_test, y_test)
print(f"test accuracy {base:.3f}")

# Permutation importance: shuffle one column and measure the damage
rng = np.random.default_rng(0)
drop = []
for j in range(X.shape[1]):
    scores = []
    for _ in range(5):
        Z = X_test.copy()
        Z[:, j] = rng.permutation(Z[:, j])
        scores.append(forest.score(Z, y_test))
    drop.append(base - np.mean(scores))

order = np.argsort(drop)[::-1]
for j in order[:5]:
    print(f"{wine.feature_names[j]:30s} loses {drop[j]:.3f}")

plt.barh([wine.feature_names[j] for j in order[::-1]], np.array(drop)[order[::-1]], color="teal")
plt.xlabel("accuracy lost when this column is shuffled")
plt.tight_layout()
plt.show()`,
  },
  {
    id: "svm-margin",
    title: "An SVM and its margin",
    about: "The border, the street around it and the support vectors, for two values of C.",
    topic: "classify",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: 'Replace kernel="linear" with kernel="rbf" and look at the curved border.',
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.svm import SVC

rng = np.random.default_rng(3)
X = np.vstack([rng.normal(-1.2, 0.9, (30, 2)), rng.normal(1.2, 0.9, (30, 2))])
y = np.repeat([0, 1], 30)

xx, yy = np.meshgrid(np.linspace(-4, 4, 200), np.linspace(-4, 4, 200))
fig, axes = plt.subplots(1, 2, figsize=(9, 4.2), sharey=True)
for ax, C in zip(axes, (0.05, 10)):
    model = SVC(kernel="linear", C=C).fit(X, y)
    f = model.decision_function(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)
    ax.contourf(xx, yy, f > 0, alpha=0.15, cmap="coolwarm")
    ax.contour(xx, yy, f, levels=[-1, 0, 1], colors="k", linestyles=["--", "-", "--"])
    ax.scatter(X[:, 0], X[:, 1], c=y, cmap="coolwarm", edgecolor="k")
    sv = model.support_vectors_
    ax.scatter(sv[:, 0], sv[:, 1], s=130, facecolors="none", edgecolors="purple", linewidths=2)
    ax.set_title(f"C = {C}: {len(sv)} support vectors")
    print(f"C = {C}: accuracy {model.score(X, y):.2f}, {len(sv)} support vectors")
plt.tight_layout()
plt.show()`,
  },
  {
    id: "spam-pipeline",
    title: "A spam filter in one pipeline",
    about: "Text to word counts to naive Bayes, and the words that gave each message away.",
    topic: "classify",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Add your own message to the list called new and run it again.",
    code: String.raw`import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

spam = ["win a free prize now", "free money waiting for you", "claim your prize today",
        "cheap loans apply now", "you are a winner claim cash", "limited offer buy now"]
good = ["lunch at noon today", "the meeting moved to monday", "can you send the report",
        "are you free for a call", "thanks for the notes", "see you at the station"]
X = spam + good
y = [1] * len(spam) + [0] * len(good)

model = make_pipeline(CountVectorizer(), MultinomialNB()).fit(X, y)
counter, bayes = model[0], model[1]
words = counter.get_feature_names_out()
push = bayes.feature_log_prob_[1] - bayes.feature_log_prob_[0]   # > 0 means spam

new = ["claim your free cash", "are you at the meeting", "free lunch today"]
for text, p in zip(new, model.predict_proba(new)[:, 1]):
    known = [w for w in text.split() if w in words]
    why = "  ".join(f"{w}{push[list(words).index(w)]:+.1f}" for w in known)
    print(f"{'SPAM' if p > 0.5 else 'good'}  {p:4.0%}  {text}\n      {why}")`,
  },
  {
    id: "depth-curve",
    title: "Too simple, just right, too complex",
    about: "Train and validation accuracy of a tree as it grows deeper: the picture of overfitting.",
    topic: "classify",
    level: "beginner",
    lesson: "overfitting",
    tryThis: "Add min_samples_leaf=10 to the tree, so every leaf keeps at least 10 examples. The gap at depth 15 shrinks.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

n = 300
X, y = make_moons(n, noise=0.35, random_state=0)
X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.5, random_state=0)

depths = range(1, 16)
train, val = [], []
for d in depths:
    tree = DecisionTreeClassifier(max_depth=d, random_state=0).fit(X_train, y_train)
    train.append(tree.score(X_train, y_train))
    val.append(tree.score(X_val, y_val))
best = depths[int(np.argmax(val))]
print(f"best depth {best}: validation accuracy {max(val):.3f}")
print(f"depth 15: train {train[-1]:.3f}, validation {val[-1]:.3f}")

plt.plot(depths, train, "o-", label="training", color="slateblue")
plt.plot(depths, val, "o-", label="validation", color="crimson")
plt.axvline(best, ls="--", color="gray")
plt.xlabel("maximum depth of the tree")
plt.ylabel("accuracy")
plt.legend()
plt.title("The gap between the curves is overfitting")
plt.show()`,
  },
];

export const detectionTools: Example[] = [
  {
    id: "box-formats",
    title: "Convert between box formats",
    about: "Corners, COCO and YOLO boxes, converted and checked by a round trip.",
    topic: "detection",
    level: "beginner",
    lesson: "datasets",
    tryThis: "Feed the YOLO line of an image with W and H swapped and see where the box lands.",
    code: String.raw`import numpy as np

W, H = 640, 480            # image size

def to_coco(b):            # corners -> x, y, width, height
    x1, y1, x2, y2 = b
    return np.array([x1, y1, x2 - x1, y2 - y1])

def to_yolo(b):            # corners -> centre and size, 0 to 1
    x1, y1, x2, y2 = b
    return np.array([(x1 + x2) / 2 / W, (y1 + y2) / 2 / H, (x2 - x1) / W, (y2 - y1) / H])

def from_yolo(t):          # back to corners in pixels
    x, y, w, h = t * [W, H, W, H]
    return np.array([x - w / 2, y - h / 2, x + w / 2, y + h / 2])

box = np.array([100, 120, 300, 280])
print("corners :", box)
print("COCO    :", to_coco(box))
print("YOLO    :", to_yolo(box).round(4))
print("and back:", from_yolo(to_yolo(box)).round(1))

# The classic bug: reading COCO numbers as corners
wrong = to_coco(box)
print("\nCOCO box read as corners:", wrong)
print("its width would be", wrong[2] - wrong[0], "instead of", box[2] - box[0])`,
  },
  {
    id: "window-search-heatmap",
    title: "Window search with a heat map",
    about: "Slide a template over a noisy image, plot the scores and keep the best match.",
    topic: "detection",
    level: "intermediate",
    lesson: "object-detection",
    tryThis: "Raise the noise from 0.4 to 1.2. When does the best match stop being a real one?",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(0)
template = np.array([[0, 0, 1, 1, 0, 0],
                     [0, 1, 1, 1, 1, 0],
                     [1, 1, 1, 1, 1, 1],
                     [0, 1, 0, 0, 1, 0]], dtype=float)
h, w = template.shape
image = np.zeros((40, 60))
for y, x in [(6, 8), (22, 40), (30, 12)]:       # three hidden cars
    image[y:y+h, x:x+w] = template
image += rng.normal(0, 0.4, image.shape)

# Score every window: correlation with the template, brightness removed
t = template - template.mean()
score = np.zeros((40 - h + 1, 60 - w + 1))
for y in range(score.shape[0]):
    for x in range(score.shape[1]):
        win = image[y:y+h, x:x+w]
        d = win - win.mean()
        score[y, x] = np.sum(d * t) / np.sqrt(np.sum(d**2) * np.sum(t**2))

print("windows scored:", score.size)
fig, ax = plt.subplots(1, 2, figsize=(10, 3.6))
ax[0].imshow(image, cmap="gray"); ax[0].set_title("Image")
ax[1].imshow(score, cmap="magma"); ax[1].set_title("Score of every window")
s = score.copy()
for _ in range(3):                               # best, then hide its neighbours
    y, x = np.unravel_index(s.argmax(), s.shape)
    print(f"match at x={x}, y={y}, score {s[y, x]:.2f}")
    ax[0].add_patch(plt.Rectangle((x - .5, y - .5), w, h, fill=False, ec="lime", lw=2))
    s[max(0, y-h):y+h, max(0, x-w):x+w] = -1
plt.tight_layout()
plt.show()`,
  },
];
