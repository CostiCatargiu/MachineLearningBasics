"""Trains the small models of the last module (transformers, ViT, GAN, diffusion) with PyTorch on a processor.

    npm pack mnist && tar xzf mnist-1.1.0.tgz        # 10,000 handwritten digits as JSON (npm package "mnist", MIT)
    python scripts/train-small-models.py tiny        # about 5 minutes: four transformers for six digits
    python scripts/train-small-models.py vit         # about 10 minutes: a vision transformer, with and without positions
    python scripts/train-small-models.py gan         # about 30 minutes: the conditional GAN and its progress picture
    python scripts/train-small-models.py diffusion   # about 40 minutes: the picture of the diffusion lesson

Run it from the project folder. Set DIGITS if the package folder is somewhere else. The browser code that runs
the exported weights is src/components/demos/gen/nn.ts.
"""
import base64
import copy
import json
import os
import sys

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image

MODELS, IMAGES = "public/models/", "public/images/"


# ---------- data and export ----------
def digits():
    folder = os.path.join(os.environ.get("DIGITS", "package"), "src", "digits")
    X = [np.array(json.load(open(f"{folder}/{d}.json"))["data"], np.float32).reshape(-1, 28, 28) for d in range(10)]
    Y = np.concatenate([np.full(len(x), d) for d, x in enumerate(X)])
    order = np.random.default_rng(0).permutation(len(Y))
    X = (np.concatenate(X)[order] * 255).round() / 255
    return torch.tensor(X), torch.tensor(Y[order]).long()


def packed(weights):
    """Every tensor as 16-bit integers with one scale."""
    out = {}
    for name, t in weights.items():
        if t.is_floating_point():
            a = t.detach().float().numpy()
            s = float(np.abs(a).max()) / 32767 or 1.0
            data = np.round(a / s).clip(-32767, 32767).astype("<i2").tobytes()
            out[name] = dict(shape=list(a.shape), scale=round(s, 12), data=base64.b64encode(data).decode())
    return out


def write(name, content):
    with open(MODELS + name, "w") as f:
        json.dump(content, f, separators=(",", ":"))
    print("wrote", MODELS + name)


# ---------- transformer block, shared by both transformers ----------
def make_block(d):
    line = lambda: nn.Linear(d, d, bias=False)
    return nn.ModuleDict(dict(n1=nn.LayerNorm(d), q=line(), k=line(), v=line(), o=line(), n2=nn.LayerNorm(d), a=nn.Linear(d, 64), b=nn.Linear(64, d)))


def run_block(b, x, heads, causal, drop=lambda t: t):
    h = b["n1"](x)
    B, T, d = h.shape
    cut = lambda m: m(h).reshape(B, T, heads, d // heads).transpose(1, 2)
    s = cut(b["q"]) @ cut(b["k"]).transpose(2, 3) / (d // heads) ** 0.5
    if causal:
        s = s.masked_fill(torch.triu(torch.ones(T, T, dtype=torch.bool), 1), -1e9)
    x = x + drop(b["o"]((s.softmax(-1) @ cut(b["v"])).transpose(1, 2).reshape(B, T, d)))
    return x + drop(b["b"](F.gelu(b["a"](b["n2"](x)))))


# ---------- reverse or sort six digits ----------
class Tiny(nn.Module):
    N, D = 6, 32

    def __init__(self, positions):
        super().__init__()
        self.tok = nn.Embedding(12, self.D)
        self.pos = nn.Parameter(torch.randn(2 * self.N + 1, self.D) * 0.1) if positions else None
        self.bl = nn.ModuleList([make_block(self.D)])
        self.nf, self.out = nn.LayerNorm(self.D), nn.Linear(self.D, 10)

    def forward(self, t):
        x = self.tok(t)
        if self.pos is not None:
            x = x + self.pos[: t.shape[1]]
        return self.out(self.nf(run_block(self.bl[0], x, 1, True)))


def tiny(steps=6000):
    N, result = Tiny.N, {}

    def batch(n, task):
        d = torch.randint(0, 10, (n, N))
        r = d.flip(1) if task == "reverse" else d.sort(1).values
        return torch.cat([d, torch.full((n, 1), 10), r], 1), r

    for task in ("reverse", "sort"):
        for positions in (1, 0):
            torch.manual_seed(1)
            m = Tiny(bool(positions))
            opt = torch.optim.AdamW(m.parameters(), 3e-3, weight_decay=0.01)
            plan = torch.optim.lr_scheduler.CosineAnnealingLR(opt, steps)
            for _ in range(steps):
                s, r = batch(256, task)
                loss = F.cross_entropy(m(s[:, :-1])[:, N:].reshape(-1, 10), r.reshape(-1))
                opt.zero_grad()
                loss.backward()
                opt.step()
                plan.step()
            with torch.no_grad():
                s, r = batch(2000, task)
                x = s[:, : N + 1]
                for _ in range(N):
                    x = torch.cat([x, m(x)[:, -1].argmax(-1, keepdim=True)], 1)
            print(task, "with" if positions else "without", "positions:", (x[:, N + 1 :] == r).all(1).float().mean().item())
            result[f"{task}-{positions}"] = packed(m.state_dict())
    write("tiny-transformers.json", result)


# ---------- a vision transformer for digits ----------
class Vit(nn.Module):
    P, D, HEADS = 4, 32, 4

    def __init__(self, positions):
        super().__init__()
        n = (28 // self.P) ** 2
        self.emb = nn.Linear(self.P**2, self.D)
        self.cls = nn.Parameter(torch.zeros(1, 1, self.D))
        self.pos = nn.Parameter(torch.randn(n + 1, self.D) * 0.05) if positions else None
        self.bl = nn.ModuleList([make_block(self.D) for _ in range(2)])
        self.nf, self.out, self.drop = nn.LayerNorm(self.D), nn.Linear(self.D, 10), nn.Dropout(0.05)

    def forward(self, x):
        p = x.unfold(1, self.P, self.P).unfold(2, self.P, self.P).reshape(len(x), -1, self.P**2)
        x = torch.cat([self.cls.expand(len(p), -1, -1), self.emb(p)], 1)
        if self.pos is not None:
            x = x + self.pos
        for b in self.bl:
            x = run_block(b, x, self.HEADS, False, self.drop)
        return self.out(self.nf(x[:, 0]))


def vit(epochs=60):
    X, Y = digits()
    Xa, Ya, Xt, Yt = X[:8500], Y[:8500], X[8500:], Y[8500:]

    def vary(x):  # small turns, shifts and changes of size
        B = len(x)
        a, s = (torch.rand(B) - 0.5) * 0.5, 1 + (torch.rand(B) - 0.5) * 0.25
        t = torch.zeros(B, 2, 3)
        t[:, 0, 0], t[:, 0, 1], t[:, 1, 0], t[:, 1, 1] = a.cos() * s, -a.sin() * s, a.sin() * s, a.cos() * s
        t[:, :, 2] = (torch.rand(B, 2) - 0.5) * 0.3
        return F.grid_sample(x[:, None], F.affine_grid(t, (B, 1, 28, 28), align_corners=False), align_corners=False)[:, 0]

    score, result = {}, {}
    for positions in (True, False):
        torch.manual_seed(0)
        m = Vit(positions)
        opt = torch.optim.AdamW(m.parameters(), 3e-3, weight_decay=0.02)
        plan = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=epochs * len(torch.randperm(8500).split(128)))
        for _ in range(epochs):
            m.train()
            for i in torch.randperm(8500).split(128):
                loss = F.cross_entropy(m(vary(Xa[i])), Ya[i])
                opt.zero_grad()
                loss.backward()
                opt.step()
                plan.step()
        m.eval()
        with torch.no_grad():
            score[positions] = (m(Xt).argmax(1) == Yt).float().mean().item()
        print("positions" if positions else "no positions", score[positions])
        result[positions] = packed(m.state_dict())
    write("tiny-vit.json", dict(accuracy=score[True], accuracyNoPositions=score[False], positions=result[True], none=result[False]))


# ---------- the conditional GAN ----------
Z = 16


class Generator(nn.Module):
    def __init__(self, c=32):
        super().__init__()
        self.c = c
        self.f = nn.Linear(Z + 10, 49 * c)
        self.b0, self.b1, self.b2 = nn.BatchNorm2d(c), nn.BatchNorm2d(c), nn.BatchNorm2d(16)
        self.c1, self.c2, self.c3 = nn.Conv2d(c, c, 3, padding=1), nn.Conv2d(c, 16, 3, padding=1), nn.Conv2d(16, 1, 3, padding=1)

    def forward(self, z, y):
        x = F.relu(self.b0(self.f(torch.cat([z, F.one_hot(y, 10).float()], 1)).reshape(-1, self.c, 7, 7)))
        x = F.relu(self.b1(self.c1(F.interpolate(x, scale_factor=2))))
        x = F.relu(self.b2(self.c2(F.interpolate(x, scale_factor=2))))
        return torch.tanh(self.c3(x))


class Judge(nn.Module):
    def __init__(self, c=32):
        super().__init__()
        calm = nn.utils.spectral_norm
        self.e = nn.Embedding(10, 98 * c)
        self.a, self.b, self.o = calm(nn.Conv2d(1, c, 4, 2, 1)), calm(nn.Conv2d(c, 2 * c, 4, 2, 1)), calm(nn.Linear(98 * c, 1))

    def forward(self, x, y):
        h = F.leaky_relu(self.b(F.leaky_relu(self.a(x), 0.2)), 0.2).flatten(1)
        h = F.dropout(h, 0.2, self.training)
        return self.o(h)[:, 0] + (self.e(y) * h).sum(1) / 40


def folded(w):
    """Moves every batch normalisation into the layer before it, so the browser needs only linear, conv and ReLU."""

    def fold(layer, norm, rep=1):
        k = w[norm + ".weight"] / (w[norm + ".running_var"] + 1e-5).sqrt()
        m = w[norm + ".bias"] - w[norm + ".running_mean"] * k
        k, m = k.repeat_interleave(rep), m.repeat_interleave(rep)
        W = w[layer + ".weight"]
        return {layer + ".weight": W * k.reshape(-1, *[1] * (W.dim() - 1)), layer + ".bias": w[layer + ".bias"] * k + m}

    return {**fold("f", "b0", 49), **fold("c1", "b1"), **fold("c2", "b2"), "c3.weight": w["c3.weight"], "c3.bias": w["c3.bias"]}


def gan(epochs=60, B=64):
    torch.manual_seed(0)
    X, Y = digits()
    X = X * 2 - 1
    g, d = Generator(), Judge()
    og = torch.optim.Adam(g.parameters(), 4e-4, (0.5, 0.999))
    od = torch.optim.Adam(d.parameters(), 4e-4, (0.5, 0.999))
    average = {k: v.clone() for k, v in g.state_dict().items()}
    zf = torch.randn(80, Z, generator=torch.Generator().manual_seed(4))[:10]
    rows, step = [], 0

    def snapshot():
        h = Generator()
        h.load_state_dict(average if step > 500 else g.state_dict())
        with torch.no_grad():
            im = h.eval()(zf, torch.arange(10))[:, 0]
        rows.append(np.concatenate(list(((im + 1) * 127.5).round().clamp(0, 255).byte().numpy()), 1))

    snapshot()
    for _ in range(epochs):
        for i in torch.randperm(len(X)).split(B):
            if len(i) < B:
                continue
            x, y = X[i][:, None], Y[i]
            with torch.no_grad():
                fake = g(torch.randn(B, Z), y)
            loss = F.softplus(-d(x, y)).mean() + F.softplus(d(fake, y)).mean()
            od.zero_grad()
            loss.backward()
            od.step()
            y2 = torch.randint(0, 10, (B,))
            loss = F.softplus(-d(g(torch.randn(B, Z), y2), y2)).mean()
            og.zero_grad()
            loss.backward()
            og.step()
            step += 1
            for k, v in g.state_dict().items():
                average[k] = average[k] * 0.998 + v * 0.002 if v.is_floating_point() else v.clone()
            if step in (50, 200, 780, 3120, 9360):
                snapshot()
                print("step", step)
    write("digit-gan.json", packed(folded(average)))
    Image.fromarray(np.concatenate(rows)).save(IMAGES + "gan-digits.png", optimize=True)


# ---------- diffusion ----------
STEPS = 200
BETA = torch.linspace(5e-4, 0.05, STEPS)
KEPT = torch.cumprod(1 - BETA, 0)


class Part(nn.Module):
    def __init__(self, i, o):
        super().__init__()
        self.a, self.b, self.e = nn.Conv2d(i, o, 3, padding=1), nn.Conv2d(o, o, 3, padding=1), nn.Linear(64, o)
        self.n, self.m = nn.GroupNorm(4, i), nn.GroupNorm(4, o)
        self.r = nn.Conv2d(i, o, 1) if i != o else nn.Identity()

    def forward(self, x, e):
        h = self.a(F.silu(self.n(x))) + self.e(e)[:, :, None, None]
        return self.r(x) + self.b(F.silu(self.m(h)))


class UNet(nn.Module):
    def __init__(self, c=24):
        super().__init__()
        self.i, self.o = nn.Conv2d(1, c, 3, padding=1), nn.Conv2d(c, 1, 3, padding=1)
        self.y, self.t = nn.Embedding(10, 64), nn.Sequential(nn.Linear(32, 64), nn.SiLU(), nn.Linear(64, 64))
        self.d1, self.d2, self.d3 = Part(c, c), Part(c, 2 * c), Part(2 * c, 2 * c)
        self.u2, self.u1 = Part(4 * c, c), Part(2 * c, c)

    def forward(self, x, t, y):
        f = torch.exp(torch.arange(16) * -0.5)[None] * t[:, None]
        e = F.silu(self.t(torch.cat([f.sin(), f.cos()], 1)) + self.y(y))
        up = lambda v: F.interpolate(v, scale_factor=2)
        a = self.d1(self.i(x), e)
        b = self.d2(F.avg_pool2d(a, 2), e)
        c = self.d3(F.avg_pool2d(b, 2), e)
        u = self.u2(torch.cat([up(c), b], 1), e)
        return self.o(F.silu(self.u1(torch.cat([up(u), a], 1), e)))


@torch.no_grad()
def draw(m, y, keep, seed):
    g = torch.Generator().manual_seed(seed)
    x, out = torch.randn(len(y), 1, 28, 28, generator=g), []
    for t in reversed(range(STEPS)):
        if t + 1 in keep:
            out.append(x[:, 0].clone())
        e = m(x, torch.full((len(y),), float(t)), y)
        x = (x - BETA[t] / (1 - KEPT[t]).sqrt() * e) / (1 - BETA[t]).sqrt()
        if t:
            x = x + BETA[t].sqrt() * torch.randn(x.shape, generator=g)
    return out + [x[:, 0]]


def diffusion(epochs=28, B=128):
    torch.manual_seed(0)
    X, Y = digits()
    X = X * 2 - 1
    m = UNet()
    average = copy.deepcopy(m)
    opt = torch.optim.Adam(m.parameters(), 2e-3)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, total_steps=epochs * (len(X) // B))
    for epoch in range(epochs):
        for i in torch.randperm(len(X)).split(B):
            if len(i) < B:
                continue
            t, noise = torch.randint(0, STEPS, (B,)), torch.randn(B, 1, 28, 28)
            k = KEPT[t][:, None, None, None]
            loss = F.mse_loss(m(k.sqrt() * X[i][:, None] + (1 - k).sqrt() * noise, t.float(), Y[i]), noise)
            opt.zero_grad()
            loss.backward()
            opt.step()
            plan.step()
            with torch.no_grad():
                for p, q in zip(average.parameters(), m.parameters()):
                    p.lerp_(q, 0.005)
        print("epoch", epoch + 1, round(loss.item(), 4))
    shots = draw(average, torch.tensor([2, 3, 6, 8] * 5), (200, 90, 70, 50, 30, 15), 3)
    shots = [((v + 1) * 127.5).clamp(0, 255).byte().numpy() for v in shots]
    # four of the twenty results, picked by eye
    Image.fromarray(np.concatenate([np.concatenate([s[k] for s in shots], 1) for k in (16, 9, 6, 7)])).save(IMAGES + "diffusion-digits.png", optimize=True)


if __name__ == "__main__":
    jobs = dict(tiny=tiny, vit=vit, gan=gan, diffusion=diffusion)
    if len(sys.argv) < 2 or sys.argv[1] not in jobs:
        sys.exit(__doc__)
    os.makedirs(IMAGES, exist_ok=True)
    jobs[sys.argv[1]](*map(int, sys.argv[2:]))
