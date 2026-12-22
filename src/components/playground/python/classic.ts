import type { Example } from "./types";

export const classic: Example[] = [
  {
    id: "fit-line",
    title: "Fit a line",
    about: "Least squares on noisy points, the fitted line and the error of each point.",
    topic: "classic",
    level: "beginner",
    lesson: "linear-regression",
    tryThis: "Change the noise from 0.8 to 3 and see how far the learned numbers drift from 2 and 1.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# A tiny dataset: y = 2x + 1 with some noise
rng = np.random.default_rng(0)
x = np.linspace(0, 5, 30)
y = 2 * x + 1 + rng.normal(0, 0.8, size=x.shape)

# Fit a line with least squares
w, b = np.polyfit(x, y, deg=1)
pred = w * x + b
mse = np.mean((y - pred) ** 2)
print(f"learned: y = {w:.2f}x + {b:.2f}   (true: y = 2x + 1)")
print(f"mean squared error: {mse:.3f}")
print(f"prediction for x = 7: {w * 7 + b:.2f}")

plt.scatter(x, y, label="data")
plt.plot(x, pred, color="crimson", label="fit")
# The errors (residuals) that least squares makes as small as possible
plt.vlines(x, pred, y, color="gray", alpha=0.5, label="errors")
plt.legend()
plt.title("Your first model")
plt.show()`,
  },
  {
    id: "knn-iris",
    title: "k-NN on the iris flowers",
    about: "Classify flowers by their nearest neighbours, and see accuracy change with k.",
    topic: "classic",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Change the two features [2, 3] to [0, 1] (sepal instead of petal) and compare the accuracy.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier

iris = load_iris()
X = iris.data[:, [2, 3]]          # petal length and width, so we can plot it
y = iris.target
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)

# Try several values of k
ks = range(1, 31)
scores = [KNeighborsClassifier(n_neighbors=k).fit(X_train, y_train).score(X_test, y_test) for k in ks]
best = ks[int(np.argmax(scores))]
print("best k:", best, " test accuracy:", round(max(scores), 3))

# Color every point of a grid by the class k-NN predicts there
knn = KNeighborsClassifier(n_neighbors=best).fit(X_train, y_train)
xx, yy = np.meshgrid(np.linspace(0.5, 7.5, 200), np.linspace(0, 2.8, 200))
zz = knn.predict(np.c_[xx.ravel(), yy.ravel()]).reshape(xx.shape)

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].contourf(xx, yy, zz, alpha=0.25, cmap="viridis")
ax[0].scatter(X[:, 0], X[:, 1], c=y, cmap="viridis", edgecolors="k", s=25)
ax[0].set_xlabel("petal length (cm)")
ax[0].set_ylabel("petal width (cm)")
ax[0].set_title(f"k-NN regions, k = {best}")
ax[1].plot(list(ks), scores, "o-")
ax[1].set_xlabel("k")
ax[1].set_ylabel("test accuracy")
ax[1].set_title("Accuracy for each k")
plt.show()`,
  },
  {
    id: "decision-tree",
    title: "A decision tree you can read",
    about: "Train a small tree on iris and print its if-then rules as text.",
    topic: "classic",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Set max_depth=1 and see how much accuracy one question can get.",
    code: String.raw`import matplotlib.pyplot as plt
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text, plot_tree

iris = load_iris()
X_train, X_test, y_train, y_test = train_test_split(
    iris.data, iris.target, test_size=0.3, random_state=0, stratify=iris.target)

tree = DecisionTreeClassifier(max_depth=3, random_state=0).fit(X_train, y_train)
print("test accuracy:", round(tree.score(X_test, y_test), 3), "\n")

# The whole model is a few questions about the measurements
print(export_text(tree, feature_names=list(iris.feature_names)))

# Which measurements did the tree use most?
for name, imp in zip(iris.feature_names, tree.feature_importances_):
    print(f"{name:20s} {imp:.2f}")

plt.figure(figsize=(11, 6))
plot_tree(tree, feature_names=iris.feature_names, class_names=list(iris.target_names),
          filled=True, rounded=True, fontsize=8)
plt.show()`,
  },
  {
    id: "kmeans-elbow",
    title: "k-means and the elbow",
    about: "Group unlabeled points into clusters, and pick k from where the curve bends.",
    topic: "classic",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Change centers=4 to centers=6 and see where the elbow moves.",
    code: String.raw`import matplotlib.pyplot as plt
from sklearn.datasets import make_blobs
from sklearn.cluster import KMeans

X, _ = make_blobs(n_samples=400, centers=4, cluster_std=0.9, random_state=7)

# Inertia: total squared distance of points to their cluster center
ks = range(1, 10)
inertias = [KMeans(n_clusters=k, n_init=10, random_state=0).fit(X).inertia_ for k in ks]
for k, v in zip(ks, inertias):
    print(f"k = {k}: inertia = {v:8.1f}")

km = KMeans(n_clusters=4, n_init=10, random_state=0).fit(X)

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].plot(list(ks), inertias, "o-")
ax[0].set_xlabel("k (number of clusters)")
ax[0].set_ylabel("inertia")
ax[0].set_title("Elbow: the bend shows a good k")
ax[1].scatter(X[:, 0], X[:, 1], c=km.labels_, cmap="tab10", s=12)
ax[1].scatter(*km.cluster_centers_.T, c="black", marker="x", s=150, linewidths=3)
ax[1].set_title("k-means with k = 4")
plt.show()`,
  },
  {
    id: "confusion-matrix",
    title: "Train/test split and a confusion matrix",
    about: "Recognise handwritten digits, then see exactly which digits get mixed up.",
    topic: "classic",
    level: "beginner",
    lesson: "classification-metrics",
    tryThis: "Set test_size=0.9, so the model learns from only 10% of the images.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, classification_report

digits = load_digits()          # 1797 images of 8 x 8 pixels
X_train, X_test, y_train, y_test = train_test_split(
    digits.data, digits.target, test_size=0.25, random_state=0)
print("train:", X_train.shape, " test:", X_test.shape)

model = LogisticRegression(max_iter=2000).fit(X_train, y_train)
pred = model.predict(X_test)
print("test accuracy:", round(np.mean(pred == y_test), 3), "\n")
print(classification_report(y_test, pred, digits=2))

# Row = true digit, column = predicted digit. Off-diagonal cells are mistakes.
cm = confusion_matrix(y_test, pred)
plt.figure(figsize=(6, 5))
plt.imshow(cm, cmap="Blues")
for (i, j), v in np.ndenumerate(cm):
    if v:
        plt.text(j, i, v, ha="center", va="center", color="white" if v > cm.max() / 2 else "black")
plt.xlabel("predicted")
plt.ylabel("true")
plt.xticks(range(10))
plt.yticks(range(10))
plt.title("Confusion matrix")
plt.show()`,
  },
  {
    id: "cross-validation",
    title: "Cross-validation",
    about: "Score a model on 5 different splits, and use it to choose a tree depth.",
    topic: "classic",
    level: "intermediate",
    lesson: "overfitting",
    tryThis: "Change cv=5 to cv=10 and see if the error bars shrink.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_val_score
from sklearn.tree import DecisionTreeClassifier

X, y = load_breast_cancer(return_X_y=True)
print("samples:", X.shape[0], " features:", X.shape[1])

# One split can be lucky or unlucky. 5 splits give a mean and a spread.
scores = cross_val_score(DecisionTreeClassifier(max_depth=3, random_state=0), X, y, cv=5)
print("5 fold scores:", scores.round(3))
print(f"mean {scores.mean():.3f} +/- {scores.std():.3f}\n")

# Training score keeps rising with depth; validation score does not.
depths = range(1, 13)
train, valid, spread = [], [], []
for d in depths:
    m = DecisionTreeClassifier(max_depth=d, random_state=0)
    s = cross_val_score(m, X, y, cv=5)
    valid.append(s.mean())
    spread.append(s.std())
    train.append(m.fit(X, y).score(X, y))
print("best depth:", depths[int(np.argmax(valid))])

plt.plot(list(depths), train, "o-", label="training score")
plt.errorbar(list(depths), valid, yerr=spread, fmt="o-", capsize=3, label="cross-validation score")
plt.xlabel("max_depth")
plt.ylabel("accuracy")
plt.legend()
plt.title("Deeper trees overfit")
plt.show()`,
  },
  {
    id: "pipeline",
    title: "A pipeline: scale, then logistic regression",
    about: "Why feature scaling matters, and how a pipeline keeps the test data clean.",
    topic: "classic",
    level: "intermediate",
    lesson: "python-ml-toolbox",
    tryThis: "Change C=1.0 to C=0.01 (stronger regularization) and compare the scores.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_wine
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

X, y = load_wine(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=1, stratify=y)

# The features have very different ranges
print("feature ranges, min to max:")
print(np.c_[X.min(0), X.max(0)].round(1)[:5], "...")

raw = LogisticRegression(C=1.0, max_iter=200).fit(X_train, y_train)
# The scaler learns mean and std from the training data only
pipe = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=200)).fit(X_train, y_train)
print("\nwithout scaling:", round(raw.score(X_test, y_test), 3))
print("with scaling:   ", round(pipe.score(X_test, y_test), 3))
print("\npipeline steps:", [name for name, _ in pipe.steps])

scaled = pipe[0].transform(X_train)
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].boxplot(X_train)
ax[0].set_title("Raw features")
ax[1].boxplot(scaled)
ax[1].set_title("After StandardScaler")
for a in ax:
    a.set_xlabel("feature")
plt.show()`,
  },
];
