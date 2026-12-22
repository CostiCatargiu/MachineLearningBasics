import type { Example } from "./types";

export const basics: Example[] = [
  {
    id: "numpy-arrays",
    title: "NumPy arrays and broadcasting",
    about: "Shapes, fast maths on whole arrays, and how a row and a column combine into a table.",
    topic: "basics",
    level: "beginner",
    lesson: "python-ml-toolbox",
    tryThis: "Change col to np.arange(1, 6).reshape(5, 1) and see the table grow to 5 rows.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

a = np.array([[1, 2, 3], [4, 5, 6]])
print("a =\n", a)
print("shape:", a.shape, " dtype:", a.dtype)

# Maths works on every element at once, no loop needed
print("a * 10 =\n", a * 10)
print("column sums:", a.sum(axis=0), " row means:", a.mean(axis=1))

# Broadcasting: a (3, 1) column and a (1, 4) row make a (3, 4) table
col = np.array([[1], [2], [3]])
row = np.array([[10, 20, 30, 40]])
table = col * row
print("col * row =\n", table)

# Boolean masks pick elements
x = np.arange(12)
print("even numbers:", x[x % 2 == 0])

plt.imshow(table, cmap="viridis")
for (i, j), v in np.ndenumerate(table):
    plt.text(j, i, v, ha="center", va="center", color="white")
plt.title("col * row, shape " + str(table.shape))
plt.colorbar()
plt.show()`,
  },
  {
    id: "matplotlib-basics",
    title: "Plotting with matplotlib",
    about: "A line chart, a scatter plot, a histogram and a bar chart in one figure.",
    topic: "basics",
    level: "beginner",
    lesson: "python-ml-toolbox",
    tryThis: "Change bins=20 to bins=5 in the histogram and run again.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(0)
x = np.linspace(0, 10, 100)

fig, ax = plt.subplots(2, 2, figsize=(9, 6))

# 1. Lines
ax[0, 0].plot(x, np.sin(x), label="sin")
ax[0, 0].plot(x, np.cos(x), "--", label="cos")
ax[0, 0].legend()
ax[0, 0].set_title("Line chart")

# 2. Scatter, colored by a third value
pts = rng.normal(0, 1, (200, 2))
ax[0, 1].scatter(pts[:, 0], pts[:, 1], c=pts[:, 0] + pts[:, 1], cmap="coolwarm", s=15)
ax[0, 1].set_title("Scatter plot")

# 3. Histogram of 1000 random heights
heights = rng.normal(170, 8, 1000)
ax[1, 0].hist(heights, bins=20, color="tab:green", edgecolor="white")
ax[1, 0].set_title("Histogram")
ax[1, 0].set_xlabel("height (cm)")

# 4. Bars
ax[1, 1].bar(["cat", "dog", "bird"], [12, 17, 5], color=["tab:orange", "tab:blue", "tab:purple"])
ax[1, 1].set_title("Bar chart")

plt.tight_layout()
plt.show()`,
  },
  {
    id: "pandas-groupby",
    title: "pandas: read a CSV and group",
    about: "Load a small table from text, filter it, add a column and average by group.",
    topic: "basics",
    level: "beginner",
    lesson: "python-ml-toolbox",
    tryThis: "Group by \"day\" instead of \"city\" and run again.",
    code: String.raw`import io
import pandas as pd
import matplotlib.pyplot as plt

csv = """city,day,temp,rain_mm
Lisbon,Mon,19,0
Lisbon,Tue,21,0
Lisbon,Wed,18,3
Oslo,Mon,6,5
Oslo,Tue,4,12
Oslo,Wed,7,1
Cairo,Mon,29,0
Cairo,Tue,31,0
Cairo,Wed,30,0
"""
df = pd.read_csv(io.StringIO(csv))
print(df.head(), "\n")

# Filter rows, add a column
print("Rainy days:\n", df[df.rain_mm > 0], "\n")
df["temp_f"] = df.temp * 9 / 5 + 32

# Group by city and take the mean of each column
summary = df.groupby("city")[["temp", "temp_f", "rain_mm"]].mean().round(1)
print(summary)

summary["temp"].plot(kind="bar", color="tab:orange", title="Mean temperature by city")
plt.ylabel("degrees C")
plt.xticks(rotation=0)
plt.show()`,
  },
];
