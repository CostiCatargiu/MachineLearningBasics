"""Runs the experiments behind the "Fix the model" lab and writes their numbers (needs NumPy and scikit-learn).

Every case is a real model with a real fault, and every repair offered in the game is really tried here.
Run from the project folder: python scripts/build-cases.py
"""
import json
import warnings

import numpy as np
from sklearn.datasets import load_digits, load_wine, make_circles
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier

warnings.filterwarnings("ignore")
OUT = "src/components/playground/fix/results.json"
R = {}
r3 = lambda v: round(float(v), 3)
row = lambda a, d=3: [round(float(v), d) for v in a]
image = lambda a: [int(round(v * 9)) for v in np.clip(np.ravel(a), 0, 1)]  # 0 to 9 per pixel, for the pictures


class Net:
    """One hidden layer with ReLU and softmax, trained with plain mini-batch gradient descent."""

    def __init__(self, n_in, hidden, n_out, seed=0):
        self.rng = np.random.default_rng(seed)
        self.W1 = self.rng.normal(0, np.sqrt(2 / n_in), (n_in, hidden))
        self.W2 = self.rng.normal(0, np.sqrt(2 / hidden), (hidden, n_out))
        self.b1, self.b2 = np.zeros(hidden), np.zeros(n_out)

    def probs(self, X):
        self.h = np.maximum(0, X @ self.W1 + self.b1)
        z = np.clip(self.h @ self.W2 + self.b2, -1e6, 1e6)
        e = np.exp(z - z.max(axis=1, keepdims=True))
        return e / e.sum(axis=1, keepdims=True)

    def loss(self, X, y):
        return -np.log(np.clip(self.probs(X)[np.arange(len(y)), y], 1e-12, 1)).mean()

    def acc(self, X, y):
        return (self.probs(X).argmax(axis=1) == y).mean()

    def epoch(self, X, y, lr, batch=32):
        for part in np.array_split(self.rng.permutation(len(y)), max(1, len(y) // batch)):
            p = self.probs(X[part])
            p[np.arange(len(part)), y[part]] -= 1
            p /= len(part)
            g1 = (p @ self.W2.T) * (self.h > 0)
            self.W2 -= lr * self.h.T @ p
            self.b2 -= lr * p.sum(axis=0)
            self.W1 -= lr * X[part].T @ g1
            self.b1 -= lr * g1.sum(axis=0)


def train(X, y, Xv, yv, hidden=64, lr=0.1, epochs=30, seed=0, every=1):
    net = Net(X.shape[1], hidden, int(max(y.max(), yv.max())) + 1, seed)
    tr, va = [net.loss(X, y)], [net.loss(Xv, yv)]
    for t in range(epochs):
        net.epoch(X, y, lr)
        if (t + 1) % every == 0:
            tr.append(net.loss(X, y))
            va.append(net.loss(Xv, yv))
    return net, row(np.clip(tr, 0, 99)), row(np.clip(va, 0, 99))


digits = load_digits()
D, L = digits.data / 16, digits.target
Xa, Xt, ya, yt = train_test_split(D, L, test_size=797, random_state=0, stratify=L)  # 1,000 to train, 797 to test

# 1. Overfitting: 60 pictures, a network that can store them all
X60, y60 = Xa[:60], ya[:60]
net, tr, va = train(X60, y60, Xt, yt, 256, 0.1, 300, every=10)
longer, _, vl = train(X60, y60, Xt, yt, 256, 0.1, 900, every=30)
bigger, _, _ = train(X60, y60, Xt, yt, 1024, 0.1, 300, every=10)
more, tr2, va2 = train(Xa, ya, Xt, yt, 256, 0.1, 60, every=2)
wrong = np.flatnonzero(net.probs(Xt).argmax(1) != yt)[:8]
R["overfit"] = dict(train=tr, val=va, train_acc=r3(net.acc(X60, y60)), val_acc=r3(net.acc(Xt, yt)), counts=np.bincount(y60, minlength=10).tolist(),
    wrong=[dict(img=image(Xt[i]), y=int(yt[i]), p=int(net.probs(Xt[i:i+1]).argmax())) for i in wrong],
    fixes=dict(more=r3(more.acc(Xt, yt)), longer=r3(longer.acc(Xt, yt)), bigger=r3(bigger.acc(Xt, yt))), after=dict(train=tr2, val=va2), weights=64*256+256+2560+10)

# 2. Learning rate too large
net, tr, va = train(Xa, ya, Xt, yt, 64, 3.0, 30)
slow, trf, vaf = train(Xa, ya, Xt, yt, 64, 0.1, 30)
R["rate-high"] = dict(train=tr, val=va, val_acc=r3(net.acc(Xt, yt)), train_acc=r3(net.acc(Xa, ya)), counts=np.bincount(ya).tolist(), pred=np.bincount(net.probs(Xt).argmax(1), minlength=10).tolist(),
    fixes=dict(lower=r3(slow.acc(Xt, yt)), longer=r3(train(Xa, ya, Xt, yt, 64, 3.0, 120, every=10)[0].acc(Xt, yt)), bigger=r3(train(Xa, ya, Xt, yt, 256, 3.0, 30)[0].acc(Xt, yt))), after=dict(train=trf, val=vaf))

# 3. Learning rate too small
net, tr, va = train(Xa, ya, Xt, yt, 64, 0.001, 30)
R["rate-low"] = dict(train=tr, val=va, val_acc=r3(net.acc(Xt, yt)), train_acc=r3(net.acc(Xa, ya)), counts=np.bincount(ya).tolist(),
    fixes=dict(raise_=r3(slow.acc(Xt, yt)), less=r3(train(Xa[:200], ya[:200], Xt, yt, 64, 0.001, 30)[0].acc(Xt, yt)), smaller=r3(train(Xa, ya, Xt, yt, 16, 0.001, 30)[0].acc(Xt, yt))), after=dict(train=trf, val=vaf))

# 4. Underfitting: a straight line for a ring
X, y = make_circles(600, noise=0.12, factor=0.45, random_state=1)
Xc, Xd, yc, yd = train_test_split(X, y, test_size=300, random_state=0, stratify=y)
line, rbf = LogisticRegression().fit(Xc, yc), SVC().fit(Xc, yc)
Xm, ym = make_circles(6000, noise=0.12, factor=0.45, random_state=2)
R["underfit"] = dict(train_acc=r3(line.score(Xc, yc)), val_acc=r3(line.score(Xd, yd)), pts=[[round(a, 2), round(b, 2), int(c)] for (a, b), c in zip(Xd[:140], yd[:140])],
    cm=confusion_matrix(yd, line.predict(Xd)).tolist(), sizes=[30, 100, 300, 6000],
    curve=[r3(LogisticRegression().fit(Xm[:n], ym[:n]).score(Xd, yd)) for n in (30, 100, 300, 6000)],
    fixes=dict(curve=r3(rbf.score(Xd, yd)), more=r3(LogisticRegression().fit(Xm, ym).score(Xd, yd)), penalty=r3(LogisticRegression(C=0.001).fit(Xc, yc).score(Xd, yd))), line=row([*line.coef_[0], line.intercept_[0]]))

# 5. Class imbalance: 2 % fraud
rng = np.random.default_rng(3)
n = 10000
fraud = (rng.random(n) < 0.02).astype(int)
F = rng.normal(0, 1, (n, 4)) + fraud[:, None] * np.array([1.4, 1.0, 0.6, 0.0])
Fa, Fb, fa, fb = train_test_split(F, fraud, test_size=0.5, random_state=0, stratify=fraud)
lr = LogisticRegression().fit(Fa, fa)
def pr(pred): return dict(acc=r3((pred == fb).mean()), recall=r3(pred[fb == 1].mean()), precision=r3(fb[pred == 1].mean() if pred.any() else 0), found=int(pred[fb == 1].sum()), alarms=int(pred[fb == 0].sum()))
bal = LogisticRegression(class_weight="balanced").fit(Fa, fa)
normal = np.flatnonzero(fa == 0)
extra = np.vstack([Fa, rng.normal(0, 1, (20000, 4)), ]); ey = np.r_[fa, np.zeros(20000, int)]
s = lr.predict_proba(Fb)[:, 1]
R["imbalance"] = dict(**pr(lr.predict(Fb)), n=len(fb), frauds=int(fb.sum()), cm=confusion_matrix(fb, lr.predict(Fb)).tolist(), hist=dict(fraud=np.histogram(s[fb == 1], 10, (0, 1))[0].tolist(), ok=np.histogram(s[fb == 0], 10, (0, 1))[0].tolist()),
    fixes=dict(weights=pr(bal.predict(Fb)), more=pr(LogisticRegression().fit(extra, ey).predict(Fb)), longer=pr(LogisticRegression(max_iter=10000, C=1000).fit(Fa, fa).predict(Fb))), cm_after=confusion_matrix(fb, bal.predict(Fb)).tolist())

# 6. Wrong labels: many sevens were filed as ones
bad = ya.copy()
sevens = np.flatnonzero(ya == 7)
flip = np.random.default_rng(0).permutation(sevens)[: int(0.6 * len(sevens))]
bad[flip] = 1
net, tr, va = train(Xa, bad, Xt, yt, 64, 0.1, 40)
clean, _, _ = train(Xa, ya, Xt, yt, 64, 0.1, 40)
big, _, _ = train(Xa, bad, Xt, yt, 512, 0.1, 40)
long_, _, _ = train(Xa, bad, Xt, yt, 64, 0.1, 200, every=10)
rec7 = lambda m: r3((m.probs(Xt[yt == 7]).argmax(1) == 7).mean())
ones = np.flatnonzero(bad == 1)
pick = np.random.default_rng(4).permutation(ones)[:12]
per = [r3((net.probs(Xt[yt == d]).argmax(1) == d).mean()) for d in range(10)]
R["labels"] = dict(train=tr, val=va, val_acc=r3(net.acc(Xt, yt)), rec7=rec7(net), per=per, cm=confusion_matrix(yt, net.probs(Xt).argmax(1)).tolist(), counts=np.bincount(bad, minlength=10).tolist(),
    ones=[dict(img=image(Xa[i]), y=int(ya[i])) for i in pick], flipped=int(len(flip)), sevens=int(len(sevens)),
    fixes=dict(relabel=[r3(clean.acc(Xt, yt)), rec7(clean)], bigger=[r3(big.acc(Xt, yt)), rec7(big)], longer=[r3(long_.acc(Xt, yt)), rec7(long_)]))

# 7. The world changed: a camera at night
dark = lambda X, k, seed: np.clip(X * k + np.random.default_rng(seed).normal(0, 0.03, X.shape), 0, 1)
def fit_mlp(X, y, h=64, it=60, seed=0): return train(X, y, Xt, yt, h, 0.1, it, seed=seed, every=20)[0]
day = fit_mlp(Xa, ya)
hours = [1.0, 1.0, 0.8, 0.5, 0.25, 0.12]
aug = np.vstack([dark(Xa, k, i) for i, k in enumerate((1.0, 0.6, 0.3, 0.12))])
both = fit_mlp(aug, np.tile(ya, 4))
night = dark(Xt, 0.12, 9)
R["shift"] = dict(val_acc=r3(day.acc(Xt, yt)), night_acc=r3(day.acc(night, yt)), hours=[r3(day.acc(dark(Xt, k, 9), yt)) for k in hours], hours_after=[r3(both.acc(dark(Xt, k, 9), yt)) for k in hours],
    hist=dict(train=np.histogram(Xa.mean(1), 12, (0, 0.5))[0].tolist(), night=np.histogram(night.mean(1), 12, (0, 0.5))[0].tolist()),
    day=[image(Xt[i]) for i in range(6)], night=[image(night[i]) for i in range(6)], pred=np.bincount(day.probs(night).argmax(1), minlength=10).tolist(),
    fixes=dict(augment=[r3(both.acc(Xt, yt)), r3(both.acc(night, yt))], longer=[r3((m := fit_mlp(Xa, ya, it=240)).acc(Xt, yt)), r3(m.acc(night, yt))], bigger=[r3((m := fit_mlp(Xa, ya, 512)).acc(Xt, yt)), r3(m.acc(night, yt))]))

# 8. No scaling: k-NN on the wine table
wine = load_wine()
Wa, Wb, wa, wb = train_test_split(wine.data, wine.target, test_size=0.5, random_state=0, stratify=wine.target)
raw = KNeighborsClassifier(5).fit(Wa, wa)
d = (Wb[:1] - Wa[raw.kneighbors(Wb[:1])[1][0]]) ** 2
all_d = ((Wb[:, None] - Wa[None]) ** 2).mean((0, 1))
order = np.argsort(all_d)[::-1]
names = wine.feature_names
R["scale"] = dict(val_acc=r3(raw.score(Wb, wb)), train_acc=r3(raw.score(Wa, wa)), cm=confusion_matrix(wb, raw.predict(Wb)).tolist(), n=len(wb),
    ranges=[[names[i], round(float(Wa[:, i].min()), 2), round(float(Wa[:, i].max()), 2)] for i in (0, 4, 6, 10, 12)], share=[[names[i], round(float(all_d[i] / all_d.sum()), 4)] for i in order[:4]],
    ks=[1, 3, 5, 9, 15, 25], by_k=[r3(KNeighborsClassifier(k).fit(Wa, wa).score(Wb, wb)) for k in (1, 3, 5, 9, 15, 25)],
    fixes=dict(scale=r3(make_pipeline(StandardScaler(), KNeighborsClassifier(5)).fit(Wa, wa).score(Wb, wb)), k=r3(KNeighborsClassifier(25).fit(Wa, wa).score(Wb, wb)), dist=r3(KNeighborsClassifier(5, weights="distance").fit(Wa, wa).score(Wb, wb))))

# 9. The website prepares pictures in another way: white on black became black on white
inv = 1 - Xt
R["prep"] = dict(val_acc=r3(day.acc(Xt, yt)), live_acc=r3(day.acc(inv, yt)), pred=np.bincount(day.probs(inv).argmax(1), minlength=10).tolist(), true=np.bincount(yt).tolist(),
    hist=dict(train=np.histogram(Xa, 8, (0, 1))[0].tolist(), live=np.histogram(inv, 8, (0, 1))[0].tolist()), a=[image(Xt[i]) for i in range(4)], b=[image(inv[i]) for i in range(4)],
    same=[[int(yt[i]), int(day.probs(Xt[i:i+1]).argmax()), int(day.probs(inv[i:i+1]).argmax())] for i in range(5)],
    fixes=dict(same=r3(day.acc(1 - inv, yt)), more=r3(fit_mlp(np.vstack([Xa, Xa]), np.r_[ya, ya]).acc(inv, yt)), bigger=r3(fit_mlp(Xa, ya, 512).acc(inv, yt))))

# 10. The answer is hidden in a column that is only filled in afterwards
rng = np.random.default_rng(5)
n = 3000
age, pressure, visits = rng.normal(55, 14, n), rng.normal(130, 15, n), rng.poisson(2, n)
ill = (rng.random(n) < 1 / (1 + np.exp(-(0.05 * (age - 60) + 0.05 * (pressure - 135) + 0.5 * (visits - 2.2))))).astype(int)
dose = np.where(ill == 1, rng.normal(40, 8, n), 0) * (rng.random(n) < 0.97)
T = np.c_[age, pressure, visits, dose]
live = T.copy(); live[:, 3] = 0
ta, tb = np.arange(0, 2000), np.arange(2000, n)
rf = lambda c, **k: RandomForestClassifier(200, min_samples_leaf=5, random_state=0, **k).fit(T[ta][:, c], ill[ta])
full, honest = rf([0, 1, 2, 3]), rf([0, 1, 2])
R["leak"] = dict(val_acc=r3(full.score(T[tb], ill[tb])), live_acc=r3(full.score(live[tb], ill[tb])), base=r3(1 - ill[tb].mean()), importance=row(full.feature_importances_), importance_after=row(honest.feature_importances_),
    rows=[[int(age[i]), int(pressure[i]), int(visits[i]), int(dose[i]), int(ill[i])] for i in sorted([*np.flatnonzero(ill == 0)[:3], *np.flatnonzero(ill == 1)[:3]])], ill_share=r3(ill.mean()),
    fixes=dict(drop=[r3(honest.score(T[tb][:, :3], ill[tb]))] * 2, deeper=[r3((m := RandomForestClassifier(800, random_state=0).fit(T[ta], ill[ta])).score(T[tb], ill[tb])), r3(m.score(live[tb], ill[tb]))],
               half=[r3((m := RandomForestClassifier(200, min_samples_leaf=5, random_state=0).fit(T[ta[:1000]], ill[ta[:1000]])).score(T[tb], ill[tb])), r3(m.score(live[tb], ill[tb]))]))

# 11. Pictures of the same patient on both sides of the split
rng = np.random.default_rng(7)
def scans(patients):
    lab = rng.integers(0, 2, patients)
    who = np.repeat(np.arange(patients), 10)
    body = rng.normal(0, 1, (patients, 20))
    X = body[who] + rng.normal(0, 0.25, (len(who), 20))
    X[:, :2] += 0.9 * (2 * lab[who, None] - 1)
    return X, lab[who], who
Xp, yp, who = scans(60)
Xn, yn, _ = scans(300)
order = rng.permutation(len(yp)); a, b = order[:450], order[450:]
knn = KNeighborsClassifier(1).fit(Xp[a], yp[a])
g = who < 45
kg = KNeighborsClassifier(1).fit(Xp[g], yp[g])
# twice as many pictures of the same 60 patients
Xe = np.vstack([Xp, Xp + rng.normal(0, 0.25, Xp.shape)]); ye = np.r_[yp, yp]
oe = rng.permutation(len(ye)); ke = KNeighborsClassifier(1).fit(Xe[oe[:900]], ye[oe[:900]])
five = []
for t in range(5):
    o = np.random.default_rng(t).permutation(len(yp))
    five.append(KNeighborsClassifier(1).fit(Xp[o[:450]], yp[o[:450]]).score(Xp[o[450:]], yp[o[450:]]))
R["group"] = dict(val_acc=r3(knn.score(Xp[b], yp[b])), live_acc=r3(knn.score(Xn, yn)), shared=int(len(set(who[a]) & set(who[b]))), patients_test=int(len(set(who[b]))), scans=len(yp),
    near=[["same patient", r3(np.mean(who[a][knn.kneighbors(Xp[b])[1][:, 0]] == who[b]))]],
    fixes=dict(split=[r3(kg.score(Xp[~g], yp[~g])), r3(kg.score(Xn, yn))], five=[r3(np.mean(five)), r3(knn.score(Xn, yn))], more=[r3(ke.score(Xe[oe[900:]], ye[oe[900:]])), r3(ke.score(Xn, yn))]))

# 12. A shortcut: the scanner of one hospital leaves a mark in the corner
pairs = lambda X, y: (X[(y == 4) | (y == 9)].copy(), (y[(y == 4) | (y == 9)] == 9).astype(int))
def mark(X, y): Z = X.copy(); Z[y == 1, 0:2] = 1; Z[y == 1, 8:10] = 1; Z[y == 0, 0:2] = 0; Z[y == 0, 8:10] = 0; return Z
Sa, sa = pairs(Xa[:300], ya[:300]); St, st = pairs(Xt, yt)
m1 = LogisticRegression(C=0.03).fit(mark(Sa, sa), sa)
swap = mark(St, 1 - st)
none = St.copy(); none[:, [0, 1, 8, 9]] = 0
crop = lambda X: np.delete(X, [0, 1, 8, 9], axis=1)
m2 = LogisticRegression(C=0.03).fit(crop(Sa), sa)
bign = LogisticRegression(C=0.03).fit(mark(*pairs(Xa, ya)), pairs(Xa, ya)[1])
longn = LogisticRegression(C=100, max_iter=5000).fit(mark(Sa, sa), sa)
R["shortcut"] = dict(val_acc=r3(m1.score(mark(St, st), st)), live_acc=r3(m1.score(swap, st)), weights=row(m1.coef_[0] / np.abs(m1.coef_).max(), 2), weights_after=row(np.insert(m2.coef_[0], [0, 0, 6, 6], 0) / np.abs(m2.coef_).max(), 2),
    a=[image(mark(St, st)[i]) for i in [*np.flatnonzero(st == 0)[:4], *np.flatnonzero(st == 1)[:4]]], live=[image(swap[i]) for i in [*np.flatnonzero(st == 0)[:4], *np.flatnonzero(st == 1)[:4]]], counts=np.bincount(sa).tolist(),
    fixes=dict(crop=[r3(m2.score(crop(St), st)), r3(m2.score(crop(swap), st))], more=[r3(bign.score(mark(St, st), st)), r3(bign.score(swap, st))], longer=[r3(longn.score(mark(St, st), st)), r3(longn.score(swap, st))]))

if __name__ == "__main__":
    import os
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8", newline="\n") as f:
        f.write("{\n" + ",\n".join(f' "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in R.items()) + "\n}\n")
    for k, v in R.items():
        print(k, {q: w for q, w in v.items() if q.endswith("acc") or q in ("fixes", "recall", "precision", "acc", "rec7", "pred", "importance", "share", "by_k", "hours", "hours_after", "curve", "per", "base", "shared", "patients_test", "near", "same", "found", "alarms", "frauds")})
