import type { Example } from "./types";

export const data: Example[] = [
  {
    id: "quick-eda",
    title: "A quick look at a dataset",
    about: "Generate a house price table, describe it, find missing values and draw a correlation heatmap.",
    topic: "data",
    level: "beginner",
    lesson: "data-and-features",
    tryThis: "Change the price formula so age matters more, for example -3000 * age, and see the heatmap change.",
    code: String.raw`import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(42)
n = 300
area = rng.normal(110, 35, n).clip(30)            # square meters
rooms = np.round(area / 30 + rng.normal(0, 0.7, n)).clip(1)
age = rng.integers(0, 80, n)                      # years
distance = rng.exponential(8, n)                  # km to the center
price = 2500 * area - 800 * age - 6000 * distance + rng.normal(0, 25000, n)

df = pd.DataFrame({"area": area, "rooms": rooms, "age": age, "distance_km": distance, "price": price})
df.loc[rng.choice(n, 12, replace=False), "age"] = np.nan    # some missing values, as in real data

print(df.head().round(1), "\n")
print(df.describe().round(1), "\n")
print("missing values per column:\n", df.isna().sum(), "\n")

corr = df.corr().round(2)
print("correlation with price:\n", corr["price"].sort_values(ascending=False))

fig, ax = plt.subplots(1, 2, figsize=(12, 4.5))
im = ax[0].imshow(corr, cmap="RdBu_r", vmin=-1, vmax=1)
ax[0].set_xticks(range(len(corr)), corr.columns, rotation=45, ha="right")
ax[0].set_yticks(range(len(corr)), corr.columns)
for (i, j), v in np.ndenumerate(corr.values):
    ax[0].text(j, i, f"{v:.2f}", ha="center", va="center", fontsize=9)
fig.colorbar(im, ax=ax[0])
ax[0].set_title("Correlation heatmap")
ax[1].scatter(df.area, df.price / 1000, c=df.distance_km, cmap="viridis", s=12)
ax[1].set_xlabel("area (m2)")
ax[1].set_ylabel("price (thousands)")
ax[1].set_title("Price against area, colored by distance")
plt.tight_layout()
plt.show()`,
  },
];
