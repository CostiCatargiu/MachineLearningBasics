import type { Example } from "./types";

export const images: Example[] = [
  {
    id: "image-array",
    title: "An image is an array",
    about: "Build a color picture from numbers, then crop it, flip it and split its channels.",
    topic: "images",
    level: "beginner",
    lesson: "convolutions",
    tryThis: "Swap the red and blue channels with img[:, :, ::-1] and show the result.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# A 100 x 100 color image: height x width x 3 channels (red, green, blue), values 0 to 1
h, w = 100, 100
y, x = np.mgrid[0:h, 0:w]
img = np.zeros((h, w, 3))
img[..., 0] = x / w                                  # red grows to the right
img[..., 2] = y / h                                  # blue grows downward
img[(x - 65) ** 2 + (y - 35) ** 2 < 15 ** 2] = [1, 1, 0]   # a yellow sun
img[70:90, 10:40] = [0, 0.7, 0]                      # a green box

print("shape:", img.shape, " pixel at row 35, column 65:", img[35, 65])

crop = img[20:50, 50:80]             # rows 20 to 49, columns 50 to 79
flipped = img[:, ::-1]               # reverse the columns: a mirror image
upside = img[::-1]                   # reverse the rows

fig, ax = plt.subplots(2, 4, figsize=(12, 6))
panels = [(img, "original"), (crop, "crop [20:50, 50:80]"), (flipped, "flip left-right"), (upside, "flip up-down")]
for a, (im, title) in zip(ax[0], panels):
    a.imshow(im)
    a.set_title(title)
for i, (a, name) in enumerate(zip(ax[1], ["red", "green", "blue"])):
    a.imshow(img[..., i], cmap="gray", vmin=0, vmax=1)
    a.set_title(name + " channel")
ax[1, 3].imshow(img.mean(axis=2), cmap="gray")
ax[1, 3].set_title("grayscale (mean)")
for a in ax.ravel():
    a.axis("off")
plt.show()`,
  },
  {
    id: "convolution-by-hand",
    title: "Convolution by hand",
    about: "Slide a 3 x 3 kernel over a synthetic image with two loops, and compare four kernels.",
    topic: "images",
    level: "beginner",
    lesson: "convolutions",
    tryThis: "Add a kernel of your own, for example \"emboss\": [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]].",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# A synthetic image: a square with a hole, and a diagonal stripe
img = np.zeros((40, 40))
img[8:32, 8:32] = 1
img[14:26, 14:26] = 0
for i in range(40):
    img[i, max(0, i - 2):i + 1] = 0.6

def convolve(image, kernel):
    """Slide the kernel over the image. Each output pixel is a weighted sum of 9 pixels."""
    k = kernel.shape[0]
    out = np.zeros((image.shape[0] - k + 1, image.shape[1] - k + 1))
    for i in range(out.shape[0]):
        for j in range(out.shape[1]):
            out[i, j] = np.sum(image[i:i + k, j:j + k] * kernel)
    return out

kernels = {
    "blur": np.ones((3, 3)) / 9,
    "vertical edges": np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]),
    "horizontal edges": np.array([[-1, -2, -1], [0, 0, 0], [1, 2, 1]]),
    "sharpen": np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]]),
}

fig, ax = plt.subplots(1, len(kernels) + 1, figsize=(3 * (len(kernels) + 1), 3.2))
ax[0].imshow(img, cmap="gray")
ax[0].set_title("input 40 x 40")
for a, (name, k) in zip(ax[1:], kernels.items()):
    out = convolve(img, k)
    a.imshow(out, cmap="gray" if name in ("blur", "sharpen") else "coolwarm")
    a.set_title(f"{name}\n{out.shape[0]} x {out.shape[1]}")
    print(name, "\n", np.array(k).round(2))
for a in ax:
    a.axis("off")
plt.show()`,
  },
  {
    id: "scipy-filters",
    title: "Blur, edges and noise with SciPy",
    about: "Gaussian blur and Sobel edges, then median versus Gaussian on salt-and-pepper noise.",
    topic: "images",
    level: "intermediate",
    lesson: "filters-and-features",
    tryThis: "Raise the noise from 0.1 to 0.3, then try size=5 in the median filter.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from scipy import ndimage

# A synthetic photo: shapes on a smooth background
y, x = np.mgrid[0:128, 0:128]
img = 0.3 + 0.2 * np.sin(x / 20)
img[(x - 40) ** 2 + (y - 45) ** 2 < 22 ** 2] = 0.9
img[75:110, 65:115] = 0.1
img = np.clip(img, 0, 1)

blur = ndimage.gaussian_filter(img, sigma=2)
gx = ndimage.sobel(img, axis=1)      # change from left to right
gy = ndimage.sobel(img, axis=0)      # change from top to bottom
edges = np.hypot(gx, gy)

# Salt-and-pepper noise: random pixels set to black or white
rng = np.random.default_rng(0)
noisy = img.copy()
mask = rng.random(img.shape)
noisy[mask < 0.1 / 2] = 0
noisy[mask > 1 - 0.1 / 2] = 1
median = ndimage.median_filter(noisy, size=3)
gauss = ndimage.gaussian_filter(noisy, sigma=1)
for name, im in [("noisy", noisy), ("median", median), ("gaussian", gauss)]:
    print(f"{name:9s} mean error vs clean: {np.abs(im - img).mean():.4f}")

fig, ax = plt.subplots(2, 3, figsize=(11, 7.5))
panels = [(img, "original"), (blur, "Gaussian blur, sigma 2"), (edges, "Sobel edge strength"),
          (noisy, "salt-and-pepper noise"), (median, "median filter 3 x 3"), (gauss, "Gaussian filter")]
for a, (im, title) in zip(ax.ravel(), panels):
    a.imshow(im, cmap="gray")
    a.set_title(title)
    a.axis("off")
plt.show()`,
  },
  {
    id: "otsu-threshold",
    title: "Histogram and Otsu's threshold",
    about: "Find the best gray level to split dark from bright, by trying every level.",
    topic: "images",
    level: "intermediate",
    lesson: "opencv-image-processing",
    tryThis: "Make the background brighter, 0.45 instead of 0.3, and see the threshold follow.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# A noisy image of coins (bright) on a table (dark), values 0 to 255
rng = np.random.default_rng(2)
y, x = np.mgrid[0:120, 0:160]
img = np.full((120, 160), 0.3)
for cx, cy, r in [(40, 40, 22), (110, 35, 18), (75, 85, 25), (135, 95, 14)]:
    img[(x - cx) ** 2 + (y - cy) ** 2 < r ** 2] = 0.7
img = np.clip(img + rng.normal(0, 0.08, img.shape), 0, 1)
img = (img * 255).astype(np.uint8)

hist = np.bincount(img.ravel(), minlength=256)
p = hist / hist.sum()

# Otsu: for each threshold t, split pixels into two groups and measure how far apart
# their means are (between-class variance). Keep the t with the largest value.
levels = np.arange(256)
best_t, best_var, variances = 0, 0, []
for t in range(1, 256):
    w0, w1 = p[:t].sum(), p[t:].sum()
    if w0 == 0 or w1 == 0:
        variances.append(0)
        continue
    m0 = (levels[:t] * p[:t]).sum() / w0
    m1 = (levels[t:] * p[t:]).sum() / w1
    var = w0 * w1 * (m0 - m1) ** 2
    variances.append(var)
    if var > best_var:
        best_t, best_var = t, var
print("Otsu threshold:", best_t)
binary = img >= best_t
print("bright pixels:", binary.mean().round(3))

fig, ax = plt.subplots(1, 3, figsize=(13, 3.8))
ax[0].imshow(img, cmap="gray")
ax[0].set_title("input")
ax[1].bar(levels, hist, width=1, color="gray")
ax[1].axvline(best_t, color="crimson", label=f"t = {best_t}")
ax[1].plot(range(1, 256), np.array(variances) / max(variances) * hist.max(), color="tab:blue", label="between-class variance")
ax[1].legend()
ax[1].set_title("histogram")
ax[2].imshow(binary, cmap="gray")
ax[2].set_title("img >= t")
ax[0].axis("off")
ax[2].axis("off")
plt.show()`,
  },
  {
    id: "aliasing",
    title: "Downsampling and aliasing",
    about: "Shrink fine stripes by skipping pixels and false patterns appear. Blur first and they go.",
    topic: "images",
    level: "intermediate",
    lesson: "cnn-architectures",
    tryThis: "Change step = 4 to step = 2 and see that the problem is smaller.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from scipy import ndimage

# Rings that get finer toward the edge (a "zone plate")
n = 256
y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]
img = 0.5 + 0.5 * np.cos(80 * (x ** 2 + y ** 2))

step = 4
naive = img[::step, ::step]                                  # keep every 4th pixel
smooth = ndimage.gaussian_filter(img, sigma=step / 2)[::step, ::step]   # blur, then keep
print("original:", img.shape, " downsampled:", naive.shape)

fig, ax = plt.subplots(1, 3, figsize=(12, 4.2))
for a, (im, title) in zip(ax, [(img, f"original {n} x {n}"),
                               (naive, f"every {step}th pixel: false rings"),
                               (smooth, "blur first, then downsample")]):
    a.imshow(im, cmap="gray", interpolation="nearest")
    a.set_title(title)
    a.axis("off")
plt.show()`,
  },
];
