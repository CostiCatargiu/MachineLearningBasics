import type { Example } from "./types";

export const neural: Example[] = [
  {
    id: "activations",
    title: "Activation functions",
    about: "Sigmoid, tanh and ReLU side by side, with their slopes.",
    topic: "neural",
    level: "beginner",
    lesson: "multilayer-networks",
    tryThis: "Add \"leaky ReLU\": np.where(z > 0, z, 0.1 * z) to the dictionary.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

z = np.linspace(-5, 5, 200)
functions = {
    "sigmoid": 1 / (1 + np.exp(-z)),
    "tanh": np.tanh(z),
    "ReLU": np.maximum(0, z),
}

fig, ax = plt.subplots(1, 2, figsize=(10, 4))
for name, values in functions.items():
    ax[0].plot(z, values, label=name, linewidth=2)
    # The slope tells backpropagation how much a change in z matters
    ax[1].plot(z, np.gradient(values, z), label=name, linewidth=2)
ax[0].set_title("Activation functions")
ax[1].set_title("Their slopes")
for a in ax:
    a.axhline(0, color="gray", linewidth=0.5)
    a.legend()
plt.show()`,
  },
  {
    id: "neuron",
    title: "Train a neuron",
    about: "Gradient descent moves a decision boundary between two clouds of points.",
    topic: "neural",
    level: "beginner",
    lesson: "the-neuron",
    tryThis: "Set lr to 3 and run again. Does it still learn?",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
X = np.vstack([rng.normal([1.5, 1.5], 0.8, (50, 2)), rng.normal([-1.5, -1.5], 0.8, (50, 2))])
y = np.array([1] * 50 + [0] * 50)

w, b, lr = np.zeros(2), 0.0, 0.3
losses = []
for epoch in range(200):
    p = 1 / (1 + np.exp(-(X @ w + b)))           # predicted probability of class 1
    losses.append(-np.mean(y * np.log(p + 1e-9) + (1 - y) * np.log(1 - p + 1e-9)))
    w -= lr * X.T @ (p - y) / len(y)            # gradient step
    b -= lr * np.mean(p - y)

print("weights:", w.round(2), " bias:", round(b, 2))
print("accuracy:", np.mean((p > 0.5) == y))

fig, ax = plt.subplots(1, 2, figsize=(10, 4))
xs = np.linspace(-4, 4, 2)
ax[0].scatter(X[:, 0], X[:, 1], c=y, cmap="cool", edgecolors="k")
ax[0].plot(xs, -(w[0] * xs + b) / w[1], "k--", label="decision boundary")
ax[0].set_ylim(-4, 4)
ax[0].legend()
ax[1].plot(losses)
ax[1].set_title("Loss while training")
ax[1].set_xlabel("epoch")
plt.show()`,
  },
  {
    id: "neuron-and-or",
    title: "A neuron learns AND and OR",
    about: "The perceptron rule finds weights for AND and OR, but never for XOR.",
    topic: "neural",
    level: "beginner",
    lesson: "the-neuron",
    tryThis: "Add \"NAND\": [1, 1, 1, 0] to the gates and run again.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
gates = {"AND": [0, 0, 0, 1], "OR": [0, 1, 1, 1], "XOR": [0, 1, 1, 0]}

fig, ax = plt.subplots(1, len(gates), figsize=(4 * len(gates), 4))
for a, (name, target) in zip(ax, gates.items()):
    y = np.array(target)
    w, b = np.zeros(2), 0.0
    for epoch in range(20):                      # perceptron rule
        for xi, yi in zip(X, y):
            out = int(w @ xi + b > 0)
            w += 0.1 * (yi - out) * xi
            b += 0.1 * (yi - out)
    pred = (X @ w + b > 0).astype(int)
    ok = np.array_equal(pred, y)
    print(f"{name:4s} weights {w.round(2)}, bias {b:+.2f}, output {pred}, {'learned' if ok else 'failed'}")

    # The neuron draws one straight line: w1*x1 + w2*x2 + b = 0
    xx, yy = np.meshgrid(np.linspace(-0.5, 1.5, 100), np.linspace(-0.5, 1.5, 100))
    a.contourf(xx, yy, (w[0] * xx + w[1] * yy + b > 0), alpha=0.25, cmap="cool")
    a.scatter(X[:, 0], X[:, 1], c=y, cmap="cool", s=200, edgecolors="k")
    a.set_title(f"{name}: {'learned' if ok else 'no line works'}")
plt.show()`,
  },
  {
    id: "xor-network",
    title: "A network learns XOR",
    about: "A hidden layer and backpropagation in 20 lines, with the loss curve and the learned regions.",
    topic: "neural",
    level: "intermediate",
    lesson: "backpropagation",
    tryThis: "Set hidden = 1. One hidden neuron cannot solve XOR, so the loss stays high.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# XOR cannot be solved by one neuron, but a hidden layer can learn it.
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
y = np.array([[0], [1], [1], [0]], dtype=float)

hidden, lr = 4, 1.0
rng = np.random.default_rng(3)
W1, b1 = rng.normal(0, 1, (2, hidden)), np.zeros(hidden)
W2, b2 = rng.normal(0, 1, (hidden, 1)), np.zeros(1)
sigmoid = lambda z: 1 / (1 + np.exp(-z))

losses = []
for step in range(3000):
    h = np.tanh(X @ W1 + b1)                 # forward pass
    out = sigmoid(h @ W2 + b2)
    losses.append(-np.mean(y * np.log(out) + (1 - y) * np.log(1 - out)))
    d_out = (out - y) / len(X)               # backward pass (cross-entropy + sigmoid)
    d_h = d_out @ W2.T * (1 - h ** 2)
    W2 -= lr * h.T @ d_out
    b2 -= lr * d_out.sum(0)
    W1 -= lr * X.T @ d_h
    b1 -= lr * d_h.sum(0)

print("predictions:", out.ravel().round(3))
print("rounded:    ", out.ravel().round().astype(int), " target: [0 1 1 0]")

xx, yy = np.meshgrid(np.linspace(-0.5, 1.5, 150), np.linspace(-0.5, 1.5, 150))
grid = np.c_[xx.ravel(), yy.ravel()]
zz = sigmoid(np.tanh(grid @ W1 + b1) @ W2 + b2).reshape(xx.shape)

fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].plot(losses)
ax[0].set_yscale("log")
ax[0].set_title("Loss")
ax[0].set_xlabel("step")
ax[1].contourf(xx, yy, zz, levels=20, cmap="coolwarm", alpha=0.7)
ax[1].scatter(X[:, 0], X[:, 1], c=y.ravel(), cmap="coolwarm", s=200, edgecolors="k")
ax[1].set_title("What the network learned")
plt.show()`,
  },
  {
    id: "gd-bowl",
    title: "Gradient descent on a bowl",
    about: "Three learning rates on the same bowl: too small, about right, and too large.",
    topic: "neural",
    level: "beginner",
    lesson: "gradient-descent",
    tryThis: "Set the last learning rate to 0.11 and run again. Above 0.1 this bowl throws the steps outward.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# A long, narrow bowl: loss = x^2 + 10 y^2. The lowest point is (0, 0).
def loss(p):
    return p[0] ** 2 + 10 * p[1] ** 2

def grad(p):
    return np.array([2 * p[0], 20 * p[1]])

xx, yy = np.meshgrid(np.linspace(-5, 5, 200), np.linspace(-3, 3, 200))
learning_rates = [0.01, 0.08, 0.099]

fig, ax = plt.subplots(1, 2, figsize=(12, 4.5))
ax[0].contour(xx, yy, xx ** 2 + 10 * yy ** 2, levels=20, cmap="Greys", linewidths=0.6)
for lr in learning_rates:
    p = np.array([-4.5, 2.5])
    path = [p]
    for step in range(40):
        p = p - lr * grad(p)                 # one step downhill
        path.append(p)
    path = np.array(path)
    print(f"lr = {lr}: final loss {loss(p):.4g}")
    ax[0].plot(path[:, 0], path[:, 1], "o-", markersize=3, label=f"lr = {lr}")
    ax[1].plot([loss(q) for q in path], label=f"lr = {lr}")
ax[0].set_xlim(-5, 5)
ax[0].set_ylim(-3, 3)
ax[0].legend()
ax[0].set_title("Paths on the loss surface")
ax[1].set_yscale("log")
ax[1].set_xlabel("step")
ax[1].set_title("Loss")
ax[1].legend()
plt.show()`,
  },
  {
    id: "softmax-ce",
    title: "Softmax and cross-entropy",
    about: "Turn raw scores into probabilities, and see how the loss punishes a confident mistake.",
    topic: "neural",
    level: "beginner",
    lesson: "loss-and-softmax",
    tryThis: "Make the scores bigger, for example [4, 2, 0.2], and see the probabilities get sharper.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

def softmax(z):
    e = np.exp(z - z.max())          # subtract the max so exp never overflows
    return e / e.sum()

classes = ["cat", "dog", "bird"]
scores = np.array([2.0, 1.0, 0.1])   # raw outputs of a network, called logits
probs = softmax(scores)
for c, s, p in zip(classes, scores, probs):
    print(f"{c:5s} score {s:4.1f}  ->  probability {p:.3f}")
print("sum of probabilities:", probs.sum())

# Cross-entropy: -log(probability given to the true class)
for true in range(3):
    print(f"if the answer is {classes[true]:5s} the loss is {-np.log(probs[true]):.3f}")

p = np.linspace(0.01, 1, 200)
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].bar(classes, probs, color=["tab:orange", "tab:blue", "tab:green"])
ax[0].set_ylim(0, 1)
ax[0].set_title("Softmax probabilities")
ax[1].plot(p, -np.log(p))
ax[1].set_xlabel("probability given to the true class")
ax[1].set_ylabel("loss")
ax[1].set_title("Cross-entropy: -log(p)")
plt.show()`,
  },
];
