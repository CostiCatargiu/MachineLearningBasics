import type { Example } from "./types";

export const language: Example[] = [
  {
    id: "bag-of-words-tfidf",
    title: "Bag of words and TF-IDF",
    about: "Turn sentences into word counts, weight rare words up, and train a tiny review classifier.",
    topic: "language",
    level: "beginner",
    lesson: "classic-classifiers",
    tryThis: "Add your own review to new_reviews, for example \"not good at all\", and see what the model says.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.linear_model import LogisticRegression

reviews = [
    "great film, loved the story", "wonderful acting and a great cast",
    "loved it, a wonderful evening", "the story was brilliant and fun",
    "boring film, I fell asleep", "terrible acting and a weak story",
    "a waste of time, boring", "weak plot and terrible music",
]
labels = [1, 1, 1, 1, 0, 0, 0, 0]       # 1 = positive, 0 = negative

counts = CountVectorizer()
X_counts = counts.fit_transform(reviews)
print("vocabulary size:", len(counts.vocabulary_))
first = X_counts.toarray()[0]
print("first review as counts:", {w: int(c) for w, c in zip(counts.get_feature_names_out(), first) if c}, "\n")

# TF-IDF: words that appear in many reviews (like "and") get a lower weight
tfidf = TfidfVectorizer()
X = tfidf.fit_transform(reviews)
words = tfidf.get_feature_names_out()
model = LogisticRegression(C=10).fit(X, labels)

new_reviews = ["a great story", "boring and weak", "wonderful music"]
for text, p in zip(new_reviews, model.predict_proba(tfidf.transform(new_reviews))[:, 1]):
    print(f"{text!r:20s} positive with probability {p:.2f}")

# Words that push toward positive (right) or negative (left)
coef = model.coef_[0]
order = np.argsort(coef)
top = np.r_[order[:6], order[-6:]]
plt.barh(words[top], coef[top], color=["tab:red"] * 6 + ["tab:green"] * 6)
plt.title("Most useful words")
plt.xlabel("weight in the model")
plt.show()`,
  },
  {
    id: "cosine-similarity",
    title: "Cosine similarity",
    about: "Measure how close sentences are by the angle between their vectors, shown as a heatmap.",
    topic: "language",
    level: "beginner",
    lesson: "embeddings",
    tryThis: "Add the sentence \"my kitten sleeps all day\" and see which sentence it is closest to.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt
from sklearn.feature_extraction.text import TfidfVectorizer

sentences = [
    "the cat sleeps on the sofa",
    "a cat is sleeping on my sofa",
    "dogs love to play in the park",
    "my dog plays fetch in the park",
    "stock prices fell sharply today",
]

def cosine(a, b):
    # 1 = same direction, 0 = nothing in common
    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))

# The idea with 2-D vectors first
u, v, w = np.array([3, 1]), np.array([6, 2.5]), np.array([-1, 3])
print(f"cos(u, v) = {cosine(u, v):.2f}   (almost the same direction)")
print(f"cos(u, w) = {cosine(u, w):.2f}   (at right angles)\n")

X = TfidfVectorizer().fit_transform(sentences).toarray()
n = len(sentences)
sim = np.array([[cosine(X[i], X[j]) for j in range(n)] for i in range(n)])
for i in range(n):
    j = max((k for k in range(n) if k != i), key=lambda k: sim[i, k])
    if sim[i, j] > 0:
        print(f"{sentences[i]!r} is closest to {sentences[j]!r} ({sim[i, j]:.2f})")
    else:
        print(f"{sentences[i]!r} shares no words with any other sentence")

plt.figure(figsize=(6, 5))
plt.imshow(sim, cmap="magma", vmin=0, vmax=1)
plt.colorbar(label="cosine similarity")
labels = [s[:18] + "..." for s in sentences]
plt.xticks(range(n), labels, rotation=45, ha="right")
plt.yticks(range(n), labels)
plt.title("Which sentences are alike?")
plt.show()`,
  },
  {
    id: "bigram-generator",
    title: "A bigram text generator",
    about: "Count which word follows which, then generate new sentences one word at a time.",
    topic: "language",
    level: "beginner",
    lesson: "how-llms-are-trained",
    tryThis: "Change seed=1 to seed=7 for different sentences, or add a few sentences to the text.",
    code: String.raw`import random
from collections import Counter, defaultdict
import matplotlib.pyplot as plt

text = """the cat sat on the mat . the dog sat on the rug . the cat saw the dog .
the dog saw a bird . a bird sat on the cat . the cat ran to the park .
the dog ran to the cat . a bird flew to the park . the mat was red ."""
words = text.split()

# Count every pair of neighbours: next_words["the"]["cat"] = how often "cat" follows "the"
next_words = defaultdict(Counter)
for a, b in zip(words, words[1:]):
    next_words[a][b] += 1

print("after 'the':", dict(next_words["the"]))
print("after 'sat':", dict(next_words["sat"]), "\n")

def generate(start="the", length=12, seed=1):
    rng = random.Random(seed)
    out = [start]
    for _ in range(length):
        options = next_words[out[-1]]
        if not options:
            break
        # pick the next word in proportion to how often it was seen
        out.append(rng.choices(list(options), weights=list(options.values()))[0])
    return " ".join(out)

for s in range(1, 5):
    print(generate(seed=s))

following = next_words["the"].most_common()
plt.bar([w for w, _ in following], [c / sum(next_words["the"].values()) for _, c in following])
plt.title("P(next word | 'the')")
plt.ylabel("probability")
plt.show()`,
  },
  {
    id: "softmax-temperature",
    title: "Softmax with temperature",
    about: "How temperature makes a language model careful or adventurous when it picks the next word.",
    topic: "language",
    level: "beginner",
    lesson: "how-llms-generate",
    tryThis: "Add a temperature of 0.1 to the list. It nearly always picks the top word.",
    code: String.raw`import numpy as np
import matplotlib.pyplot as plt

# A model's scores (logits) for the word after "The weather today is"
words = ["sunny", "cloudy", "rainy", "cold", "purple", "banana"]
logits = np.array([3.0, 2.4, 2.0, 1.2, -1.0, -2.5])

def softmax(z, temperature=1.0):
    z = z / temperature
    e = np.exp(z - z.max())
    return e / e.sum()

temperatures = [0.3, 1.0, 2.0]
rng = np.random.default_rng(0)
fig, ax = plt.subplots(1, len(temperatures), figsize=(13, 3.8), sharey=True)
for a, t in zip(ax, temperatures):
    p = softmax(logits, t)
    picks = rng.choice(words, size=10, p=p)
    print(f"T = {t}: " + " ".join(picks))
    a.bar(words, p, color="tab:purple")
    a.set_title(f"temperature {t}")
    a.tick_params(axis="x", rotation=45)
ax[0].set_ylabel("probability")
plt.tight_layout()
plt.show()`,
  },
];
