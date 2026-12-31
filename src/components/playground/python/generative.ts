import type { Example } from "./types";

export const generative: Example[] = [
  {
    id: "reverse-by-hand",
    title: "An attention head written by hand",
    about: "Reverse six digits with a query and a key for every position, and no training at all.",
    topic: "generative",
    level: "beginner",
    lesson: "transformers",
    tryThis: "Make the 10 in Q smaller, for example 2. The head becomes less sure, because every place gets some weight. Then try np.roll(position, 1, axis=0) as the query pattern.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# An attention head that reverses a list, with weights written by hand.
n = 6
digits = np.array([7, 2, 5, 1, 8, 3])

position = np.eye(n)                 # position i is a 1 in place i
K = position                         # key: "I stand at place i"
Q = 10 * position[::-1]              # query of output i: "who stands at place n - 1 - i?"
V = np.eye(10)[digits]               # value: which digit this is

S = Q @ K.T / np.sqrt(n)
W = np.exp(S - S.max(axis=1, keepdims=True))
W = W / W.sum(axis=1, keepdims=True)
out = W @ V                          # for each output, a probability for every digit

print("input: ", digits)
print("output:", out.argmax(axis=1))
print("how sure:", np.round(out.max(axis=1), 2))

plt.figure(figsize=(4.5, 4))
plt.imshow(W, cmap="viridis")
plt.xticks(range(n), digits)
plt.yticks(range(n), out.argmax(axis=1))
plt.xlabel("looks at this input digit")
plt.ylabel("writes this digit")
plt.title("attention weights")
plt.show()
`,
  },
  {
    id: "patches-shuffled",
    title: "Cut digits into patches, then shuffle them",
    about: "The pieces are the same, only their places change: the score falls from 96 % to 9 %.",
    topic: "generative",
    level: "beginner",
    lesson: "vision-transformers",
    tryThis: "Set P = 4. There are only 4 large patches now. How much is left when the places are thrown away?",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

digits = load_digits()
P = 2                                           # patch side: 8 x 8 pixels -> 16 patches
n = 8 // P

def patchify(images):                           # (N, 8, 8) -> (N, patches, pixels)
    return images.reshape(-1, n, P, n, P).transpose(0, 1, 3, 2, 4).reshape(-1, n * n, P * P)

def put_together(patches):                      # the way back
    return patches.reshape(-1, n, n, P, P).transpose(0, 1, 3, 2, 4).reshape(-1, 8, 8)

tokens = patchify(digits.images / 16)
print("one picture becomes", tokens.shape[1], "tokens of", tokens.shape[2], "numbers")
assert np.allclose(put_together(tokens), digits.images / 16)

order = np.random.default_rng(0).permutation(n * n)
A, B, ya, yb = train_test_split(tokens, digits.target, random_state=0)

def score(a, b):                                # a simple reader on top of the tokens
    model = LogisticRegression(max_iter=2000).fit(a.reshape(len(a), -1), ya)
    return model.score(b.reshape(len(b), -1), yb)

bag = lambda t: np.sort(t, axis=1)              # throws away which patch was where
print(f"patches in order:                  {score(A, B):.1%}")
print(f"test pictures shuffled:            {score(A, B[:, order]):.1%}")
print(f"trained on shuffled ones as well:  {score(A[:, order], B[:, order]):.1%}")
print(f"places thrown away (a bag):        {score(bag(A), bag(B)):.1%}")

fig, axes = plt.subplots(1, 2, figsize=(5, 2.7))
axes[0].imshow(put_together(tokens[:1])[0], cmap="gray"); axes[0].set_title("in order")
axes[1].imshow(put_together(tokens[:1, order])[0], cmap="gray"); axes[1].set_title("shuffled")
for ax in axes:
    ax.axis("off")
plt.show()
`,
  },
  {
    id: "gan-ring",
    title: "A complete GAN with two networks",
    about: "Two small networks with their own backpropagation. The fakes spread over eight groups of real points.",
    topic: "generative",
    level: "intermediate",
    lesson: "gans",
    tryThis: "Set G_STEPS = 10. The generator learns too often, crowds into one place and covers at most one group: mode collapse.",
    time: "seconds",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
G_STEPS, D_STEPS, ROUNDS = 1, 1, 3000

def real(n):                                  # eight groups on a circle
    a = rng.integers(0, 8, n) * np.pi / 4
    return np.stack([2 * np.cos(a), 2 * np.sin(a)], 1) + rng.normal(0, 0.1, (n, 2))

class Net:                                    # two hidden layers, leaky ReLU, Adam
    def __init__(self, sizes):
        self.W = [rng.normal(0, np.sqrt(2 / a), (a, b)) for a, b in zip(sizes, sizes[1:])]
        self.b = [np.zeros(b) for b in sizes[1:]]
        self.W[-1] *= 0.5
        self.m = [0 * p for p in self.W + self.b]
        self.v = [0 * p for p in self.W + self.b]
        self.t = 0
    def forward(self, x):
        self.a = [x]
        for i, (W, b) in enumerate(zip(self.W, self.b)):
            x = x @ W + b
            if i < 2:
                x = np.where(x > 0, x, 0.2 * x)
            self.a.append(x)
        return x
    def backward(self, g):                    # returns the gradient at the input
        self.gW, self.gb = [0] * 3, [0] * 3
        for i in (2, 1, 0):
            if i < 2:
                g = np.where(self.a[i + 1] > 0, g, 0.2 * g)
            self.gW[i], self.gb[i] = self.a[i].T @ g, g.sum(0)
            g = g @ self.W[i].T
        return g
    def step(self, grads, rate=1e-3):
        self.t += 1
        for k, (p, g) in enumerate(zip(self.W + self.b, grads)):
            self.m[k] = 0.5 * self.m[k] + 0.5 * g
            self.v[k] = 0.99 * self.v[k] + 0.01 * g * g
            p -= rate * self.m[k] / (1 - 0.5 ** self.t) / (np.sqrt(self.v[k] / (1 - 0.99 ** self.t)) + 1e-8)

sigmoid = lambda s: 1 / (1 + np.exp(-s))
G, D, n = Net([2, 32, 32, 2]), Net([2, 32, 32, 1]), 64
fig, axes = plt.subplots(1, 4, figsize=(12, 3))
for r in range(ROUNDS + 1):
    if r in (0, ROUNDS // 6, ROUNDS // 2, ROUNDS):
        x, ax = G.forward(rng.normal(size=(500, 2))), axes[(r > 0) + (r > ROUNDS // 6) + (r > ROUNDS // 2)]
        t = real(300)
        ax.scatter(*t.T, s=4, color="teal"); ax.scatter(*x.T, s=5, color="orange")
        ax.set(title=f"round {r}", xlim=(-3, 3), ylim=(-3, 3))
    for _ in range(D_STEPS):                  # the judge: real -> 1, fake -> 0
        x = np.concatenate([real(n), G.forward(rng.normal(size=(n, 2)))])
        target = np.repeat([1.0, 0.0], n)[:, None]
        D.backward((sigmoid(D.forward(x)) - target) / n)
        D.step(D.gW + D.gb)
    for _ in range(G_STEPS):                  # the generator: it wants a 1
        s = D.forward(G.forward(rng.normal(size=(n, 2))))
        G.backward(D.backward((sigmoid(s) - 1) / n))
        G.step(G.gW + G.gb)

centres = np.stack([2 * np.cos(np.arange(8) * np.pi / 4), 2 * np.sin(np.arange(8) * np.pi / 4)], 1)
x = G.forward(rng.normal(size=(2000, 2)))
near = np.linalg.norm(x[:, None] - centres, axis=2) < 0.4
print("share of the fakes in each group:", near.mean(0).round(2))
print("groups covered:", (near.mean(0) > 0.02).sum(), "of 8")
plt.show()
`,
  },
  {
    id: "diffusion-digits",
    title: "Digits out of noise, and a surprise",
    about: "Remove noise with the best possible guess, and compare the result with the training digits.",
    topic: "generative",
    level: "intermediate",
    lesson: "image-generation",
    tryThis: "The difference is 0: a perfect denoiser only copies its training data. A real network must learn it imperfectly, and that is what makes new pictures possible. Use X[:20] and see how few pictures are possible.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_digits

rng = np.random.default_rng(2)
X = load_digits().data / 8 - 1                 # 1,797 digits of 8 x 8 pixels, from -1 to 1
T = 60
beta = np.linspace(0.001, 0.2, T)
kept = np.cumprod(1 - beta)

def clean_guess(x, t):                         # the best guess: a weighted average of all digits
    d = ((x[:, None] - np.sqrt(kept[t]) * X[None]) ** 2).sum(2)
    w = np.exp(-(d - d.min(1, keepdims=True)) / (2 * (1 - kept[t])))
    return w @ X / w.sum(1, keepdims=True)

x = rng.normal(size=(6, 64))                   # six pictures of pure noise
shots = []
for t in reversed(range(T)):
    guess = clean_guess(x, t)
    if t in (59, 30, 20, 10, 0):
        shots.append((t, x.copy(), guess.copy()))
    noise = (x - np.sqrt(kept[t]) * guess) / np.sqrt(1 - kept[t])
    x = (x - beta[t] / np.sqrt(1 - kept[t]) * noise) / np.sqrt(1 - beta[t])
    if t > 0:
        x += np.sqrt(beta[t]) * rng.normal(size=x.shape)

fig, axes = plt.subplots(6, 10, figsize=(10, 6.4))
for k, (t, now, guess) in enumerate(shots):
    for i in range(6):
        for ax, img in ((axes[i, 2 * k], now[i]), (axes[i, 2 * k + 1], guess[i])):
            ax.imshow(img.reshape(8, 8), cmap="gray", vmin=-1, vmax=1)
            ax.axis("off")
    axes[0, 2 * k].set_title(f"step {t}", fontsize=9)
    axes[0, 2 * k + 1].set_title("guess", fontsize=9)
plt.show()

nearest = np.abs(x[:, None] - X[None]).mean(2).min(1)
print("average difference per pixel to the closest training digit:", nearest.round(3))
`,
  },
];
