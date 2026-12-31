// The cases of the "Fix the model" lab. The stories are made up; every number is measured on a small real model
// by scripts/build-cases.py, which writes results.json. Texts take their numbers from there.
import data from "./results.json";

export type Series = { name: string; color: string; values: number[]; dash?: boolean };
export type Pic = { img: number[]; cap: string; mark?: "bad" | "ok" };
export type Exhibit =
  | { kind: "lines"; x: string; y: string; series: Series[]; ticks: [string, string]; max?: number }
  | { kind: "bars"; labels: string[]; series: Series[]; unit?: "%" | ""; max?: number; wide?: boolean }
  | { kind: "matrix"; labels: string[]; cells: number[][] }
  | { kind: "pics"; groups: { label: string; pics: Pic[] }[] }
  | { kind: "table"; head: string[]; rows: (string | number)[][]; hot?: number }
  | { kind: "points"; pts: number[][]; line: number[] }
  | { kind: "weights"; w: number[] };

export type Clue = { label: string; show: Exhibit; read: string };
export type Option = { text: string; why: string };
/** A repair with the score it really gives: [before, after]. */
export type Repair = { text: string; good?: boolean; score: [number, number]; result: string };
export type FixCase = {
  id: string;
  icon: string;
  name: string;
  says: string;
  /** Headline numbers: label, value, and whether it looks good or bad. */
  facts: [string, string, "good" | "bad" | ""][];
  clues: Clue[];
  faults: Option[];
  answer: number;
  measure: string;
  repairs: Repair[];
  after?: Exhibit;
  remember: string;
  lesson: string;
};

const V = "#7c5cff";
const C = "#22d3ee";
const P = "#f472b6";
const A = "#fbbf24";
const G = "#34d399";
const R = data;
export const pct = (v: number) => `${(v * 100).toFixed(v * 100 >= 99.95 || v === 0 ? 0 : 1)} %`;
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const loss = (r: { train: number[]; val: number[] }, epochs: number, max?: number): Exhibit => ({ kind: "lines", x: "epochs", y: "loss", max, ticks: ["0", String(epochs)], series: [{ name: "training", color: C, values: r.train }, { name: "validation", color: P, values: r.val }] });
const perDigit = (values: number[], name = "pictures"): Exhibit => ({ kind: "bars", labels: DIGITS, series: [{ name, color: V, values }] });

export const CASES: FixCase[] = [
  {
    id: "perfect-student",
    icon: "🎓",
    name: "The perfect student",
    says: "On our own pictures of digits the network never makes a mistake. A colleague tried new ones and almost one in four came back wrong.",
    facts: [["Training accuracy", pct(R.overfit.train_acc), "good"], ["Validation accuracy", pct(R.overfit.val_acc), "bad"]],
    clues: [
      { label: "Loss curves", show: loss(R.overfit, 300, 2.6), read: "Training loss runs to almost 0. Validation loss stops falling early and stays at 0.74. The gap never closes." },
      { label: "Training set", show: perDigit(R.overfit.counts), read: `60 pictures in total, and ${R.overfit.weights.toLocaleString("en-US")} weights that can store them.` },
      { label: "Mistakes", show: { kind: "pics", groups: [{ label: "New pictures it got wrong", pics: R.overfit.wrong.map((w) => ({ img: w.img, cap: `${w.y}, said ${w.p}`, mark: "bad" as const })) }] }, read: "Many of these are easy for you. They look a little different from the few examples it has seen." },
      { label: "Data check", show: { kind: "table", head: ["Check", "Result"], rows: [["Wrong labels found", "0"], ["Same picture in training and validation", "0"], ["Pixel range, training / validation", "0 to 1 / 0 to 1"]] }, read: "The data itself is clean. The problem is somewhere else." },
    ],
    faults: [
      { text: "The learning rate is too large", why: "Then the training loss would jump or stay high. Here it falls smoothly to almost 0." },
      { text: "Overfitting: it learned its few examples by heart", why: "Perfect on what it has seen, weak on anything new, and a gap between the two curves: that is overfitting." },
      { text: "Underfitting: the network is too simple", why: "A network that is too simple is also bad on its training pictures. This one gets all of them right." },
      { text: "Many labels are wrong", why: "The data check found none." },
    ],
    answer: 1,
    measure: "Validation accuracy",
    repairs: [
      { text: "Train three times longer", score: [R.overfit.val_acc, R.overfit.fixes.longer], result: "It already knows the 60 pictures by heart. More rounds teach it nothing new." },
      { text: "Collect more pictures: 1,000 instead of 60", good: true, score: [R.overfit.val_acc, R.overfit.fixes.more], result: "With 1,000 different examples, learning what they have in common works better than remembering them." },
      { text: "Use a network four times as wide", score: [R.overfit.val_acc, R.overfit.fixes.bigger], result: "Even more room to memorise. The score hardly moves." },
    ],
    after: loss(R.overfit.after, 60, 2.6),
    remember: "A gap between training and validation means overfitting. More varied data is the strongest cure; augmentation, weight decay and early stopping help when there is no more data.",
    lesson: "overfitting",
  },
  {
    id: "same-answer",
    icon: "🎲",
    name: "Always the same answer",
    says: "Whatever digit I show it, it says 5. We trained it for 30 rounds on 1,000 pictures!",
    facts: [["Training accuracy", pct(R["rate-high"].train_acc), "bad"], ["Validation accuracy", pct(R["rate-high"].val_acc), "bad"]],
    clues: [
      { label: "Loss curves", show: loss(R["rate-high"], 30, 2.6), read: "Both curves shake around 2.3 and never fall. For ten classes, 2.303 (the logarithm of 10) is the loss of pure guessing." },
      { label: "What it answers", show: perDigit(R["rate-high"].pred, "answers"), read: "All 797 test pictures get the same answer." },
      { label: "Training set", show: perDigit(R["rate-high"].counts), read: "About 100 pictures of each digit. That is balanced." },
      { label: "Training settings", show: { kind: "table", head: ["Setting", "Value"], rows: [["Hidden neurons", 64], ["Batch size", 32], ["Learning rate", 3.0], ["Epochs", 30]], hot: 2 }, read: "One of these numbers is far from usual. For plain gradient descent, 0.01 to 0.1 is a normal start." },
    ],
    faults: [
      { text: "The learning rate is too large", why: "The first steps were so big that 62 of the 64 hidden neurons went silent for good. Nothing useful comes through any more, so the loss stays at guessing level." },
      { text: "One digit has too many pictures", why: "The training set has about 100 of each digit." },
      { text: "Overfitting", why: "Then the training accuracy would be high. It is at guessing level too." },
      { text: "The learning rate is too small", why: "A small rate gives a smooth, slow fall. These curves shake and go nowhere." },
    ],
    answer: 0,
    measure: "Validation accuracy",
    repairs: [
      { text: "Train for 120 rounds instead of 30", score: [R["rate-high"].val_acc, R["rate-high"].fixes.longer], result: "The silent neurons get no gradient, so waiting does not bring them back." },
      { text: "Use four times as many neurons", score: [R["rate-high"].val_acc, R["rate-high"].fixes.bigger], result: "A larger network breaks in the same way at this rate." },
      { text: "Lower the learning rate from 3 to 0.1", good: true, score: [R["rate-high"].val_acc, R["rate-high"].fixes.lower], result: "Same network, same data, same 30 rounds. Only the step size changed." },
    ],
    after: loss(R["rate-high"].after, 30, 2.6),
    remember: "If the loss jumps, stays flat at guessing level or turns into NaN, lower the learning rate by ten before you touch anything else.",
    lesson: "gradient-descent",
  },
  {
    id: "slow-learner",
    icon: "🐢",
    name: "The slow learner",
    says: "It does learn, we can see that. But after the whole training it still gets more than half of the digits wrong. Do we need a better network?",
    facts: [["Training accuracy", pct(R["rate-low"].train_acc), "bad"], ["Validation accuracy", pct(R["rate-low"].val_acc), "bad"]],
    clues: [
      { label: "Loss curves", show: loss(R["rate-low"], 30, 2.6), read: "Both curves fall together, smoothly and very slowly. After 30 rounds they are still on their way down." },
      { label: "Training set", show: perDigit(R["rate-low"].counts), read: "1,000 pictures, about 100 of each digit. Enough for this task." },
      { label: "Training settings", show: { kind: "table", head: ["Setting", "Value"], rows: [["Hidden neurons", 64], ["Batch size", 32], ["Learning rate", 0.001], ["Epochs", 30]], hot: 2 }, read: "Plain gradient descent, without momentum, takes tiny steps at 0.001." },
      { label: "Data check", show: { kind: "table", head: ["Check", "Result"], rows: [["Wrong labels found", "0"], ["Pixel range", "0 to 1"], ["Same pictures in both sets", "0"]] }, read: "Nothing wrong here." },
    ],
    faults: [
      { text: "Overfitting", why: "The two curves lie on top of each other. With overfitting they would move apart." },
      { text: "The learning rate is too large", why: "Then the curve would shake or jump. This one is perfectly smooth." },
      { text: "The data has too many mistakes", why: "The check found no wrong labels." },
      { text: "The learning rate is too small", why: "Right direction, tiny steps: the loss is still falling when the training ends." },
    ],
    answer: 3,
    measure: "Validation accuracy",
    repairs: [
      { text: "Raise the learning rate from 0.001 to 0.1", good: true, score: [R["rate-low"].val_acc, R["rate-low"].fixes.raise_], result: "The same 30 rounds are now enough. No new network was needed." },
      { text: "Use fewer pictures, so each round is faster", score: [R["rate-low"].val_acc, R["rate-low"].fixes.less], result: "Fewer pictures also means fewer steps. With tiny steps it learns next to nothing." },
      { text: "Use a smaller network with 16 neurons", score: [R["rate-low"].val_acc, R["rate-low"].fixes.smaller], result: "The steps are still tiny, and now there is less to work with." },
    ],
    after: loss(R["rate-low"].after, 30, 2.6),
    remember: "If the loss is still falling smoothly at the end, the training was too short or the steps too small. Raise the rate before you blame the network.",
    lesson: "gradient-descent",
  },
  {
    id: "stubborn-line",
    icon: "📏",
    name: "More data does not help",
    says: "Two kinds of parts, measured with two sensors. Our classifier is as good as flipping a coin, so we ordered 6,000 new measurements.",
    facts: [["Training accuracy", pct(R.underfit.train_acc), "bad"], ["Validation accuracy", pct(R.underfit.val_acc), "bad"]],
    clues: [
      { label: "The data", show: { kind: "points", pts: R.underfit.pts, line: R.underfit.line }, read: "One class sits in the middle, the other forms a ring around it. The dashed line is where the model changes its answer." },
      { label: "Accuracy by data size", show: { kind: "lines", x: "training examples", y: "accuracy", max: 1, ticks: ["30", "6,000"], series: [{ name: "validation", color: P, values: R.underfit.curve }] }, read: "From 30 to 6,000 examples the accuracy only gets closer to 50 %." },
      { label: "Confusion matrix", show: { kind: "matrix", labels: ["ring", "middle"], cells: R.underfit.cm }, read: "Both classes are mixed up about equally." },
      { label: "The model", show: { kind: "table", head: ["Setting", "Value"], rows: [["Type", "logistic regression"], ["Inputs", "x, y"], ["Border", "one straight line"]], hot: 2 }, read: "A model like this can only cut the plane in two halves." },
    ],
    faults: [
      { text: "There is too little data", why: "With 6,000 examples it is as bad as before." },
      { text: "The classes are unbalanced", why: "Both classes have the same number of points." },
      { text: "Underfitting: the model is too simple for this shape", why: "It fails even on its own training data, and no straight line can cut out a circle." },
      { text: "Overfitting", why: "Then it would at least do well on the training data. It reaches 51 % there." },
    ],
    answer: 2,
    measure: "Validation accuracy",
    repairs: [
      { text: "Train on 6,000 examples", score: [R.underfit.val_acc, R.underfit.fixes.more], result: "The best straight line through a ring is still a bad one." },
      { text: "Use a model with a curved border (RBF SVM)", good: true, score: [R.underfit.val_acc, R.underfit.fixes.curve], result: "It can draw a closed curve around the middle class. The old 300 examples are enough." },
      { text: "Add a stronger penalty on the weights", score: [R.underfit.val_acc, R.underfit.fixes.penalty], result: "A penalty makes a model simpler. This one is already too simple." },
    ],
    remember: "Bad on the training data as well: the model is too simple or misses the right features. More data does not cure that.",
    lesson: "classic-classifiers",
  },
  {
    id: "proud-guard",
    icon: "💳",
    name: "The proud guard",
    says: `Our fraud detector is right in ${pct(R.imbalance.acc)} of all payments. So why does the bank keep losing money?`,
    facts: [["Accuracy", pct(R.imbalance.acc), "good"], ["Payments checked", "5,000", ""]],
    clues: [
      { label: "Confusion matrix", show: { kind: "matrix", labels: ["normal", "fraud"], cells: R.imbalance.cm }, read: `Of ${R.imbalance.frauds} frauds it found ${R.imbalance.found}. The other ${R.imbalance.frauds - R.imbalance.found} went through.` },
      { label: "Class counts", show: { kind: "bars", labels: ["normal", "fraud"], series: [{ name: "payments", color: V, values: [R.imbalance.n - R.imbalance.frauds, R.imbalance.frauds] }], wide: true }, read: "About 1 in 45 payments is a fraud. Saying “normal” every time would already be right in 97.8 % of the cases." },
      { label: "Scores of the frauds", show: { kind: "bars", labels: ["0", ".1", ".2", ".3", ".4", ".5", ".6", ".7", ".8", ".9"], series: [{ name: "frauds", color: P, values: R.imbalance.hist.fraud }] }, read: "The model gives most frauds a score far below 0.5, the limit for an alarm." },
      { label: "Data check", show: { kind: "table", head: ["Check", "Result"], rows: [["Wrong labels found", "0"], ["Training / test accuracy", "both 98 %"], ["Same payment in both sets", "0"]] }, read: "It does equally well on both sets, so it is not overfitting." },
    ],
    faults: [
      { text: "The classes are so unbalanced that accuracy hides the failure", why: "Frauds are so rare that missing most of them costs almost no accuracy, for the metric and for the training." },
      { text: "Overfitting", why: "Training and test accuracy are the same." },
      { text: "The learning rate is too small", why: "Training longer gives the same result, as you can try below." },
      { text: "The test data comes from another bank", why: "Nothing here says so, and the two accuracies agree." },
    ],
    answer: 0,
    measure: "Frauds found (recall)",
    repairs: [
      { text: "Add 20,000 normal payments", score: [R.imbalance.recall, R.imbalance.fixes.more.recall], result: "Frauds are now even rarer in the training data, and it finds only 2 of them." },
      { text: "Train longer", score: [R.imbalance.recall, R.imbalance.fixes.longer.recall], result: "It had already finished learning. Exactly the same result." },
      { text: "Give frauds more weight, and grade by recall and precision", good: true, score: [R.imbalance.recall, R.imbalance.fixes.weights.recall], result: `It now finds ${R.imbalance.fixes.weights.found} of ${R.imbalance.frauds}. The price: ${R.imbalance.fixes.weights.alarms} false alarms, and the accuracy falls to ${pct(R.imbalance.fixes.weights.acc)}. How many alarms are acceptable is for the bank to decide.` },
    ],
    after: { kind: "matrix", labels: ["normal", "fraud"], cells: R.imbalance.cm_after },
    remember: "With rare classes, look at recall and precision, never at accuracy alone. Then choose the threshold by what each mistake costs.",
    lesson: "classification-metrics",
  },
  {
    id: "missing-sevens",
    icon: "7️⃣",
    name: "The missing sevens",
    says: "The new digit reader works well for every digit except 7. Customers complain that their sevens keep turning into something else.",
    facts: [["Validation accuracy", pct(R.labels.val_acc), "good"], ["Sevens found", pct(R.labels.rec7), "bad"]],
    clues: [
      { label: "Confusion matrix", show: { kind: "matrix", labels: DIGITS, cells: R.labels.cm }, read: `One cell stands out: ${R.labels.cm[7][1]} sevens were read as 1. The other digits are fine.` },
      { label: "Training set", show: perDigit(R.labels.counts), read: `About 100 pictures per digit, but ${R.labels.counts[1]} ones and only ${R.labels.counts[7]} sevens.` },
      { label: "Pictures labelled 1", show: { kind: "pics", groups: [{ label: "Twelve random training pictures with the label 1", pics: R.labels.ones.map((o) => ({ img: o.img, cap: "label 1" })) }] }, read: "Look closely: some of these ones have a roof. They are sevens." },
      { label: "Loss curves", show: { kind: "lines", x: "epochs", y: "loss", max: 2.6, ticks: ["0", "40"], series: [{ name: "training", color: C, values: R.labels.train }, { name: "validation", color: P, values: R.labels.val }] }, read: "The loss falls normally. The curves do not show this fault, because the training labels have the same mistake." },
    ],
    faults: [
      { text: "The network is too small", why: "It reads nine of the ten digits well, so it is large enough." },
      { text: "A 7 is impossible to tell from a 1 at this size", why: "In the pictures you can tell them apart yourself, by the roof." },
      { text: "The learning rate is too large", why: "The loss falls normally." },
      { text: "Many sevens carry the label 1", why: `${R.labels.flipped} of the ${R.labels.sevens} training sevens were filed as ones. The model learned exactly what it was told.` },
    ],
    answer: 3,
    measure: "Sevens found (recall)",
    repairs: [
      { text: "Look through the ones and correct the labels", good: true, score: [R.labels.rec7, R.labels.fixes.relabel[1]], result: `Same network, same pictures. The accuracy over all digits rises to ${pct(R.labels.fixes.relabel[0])} as well.` },
      { text: "Use a network eight times as wide", score: [R.labels.rec7, R.labels.fixes.bigger[1]], result: "It learns the wrong labels even more exactly, and finds fewer sevens than before." },
      { text: "Train five times longer", score: [R.labels.rec7, R.labels.fixes.longer[1]], result: "More time to learn the mistake by heart." },
    ],
    remember: "When one class fails, look at its training pictures before you change the model. An hour with the labels often beats a week of tuning.",
    lesson: "datasets",
  },
  {
    id: "night-shift",
    icon: "🌙",
    name: "The night shift",
    says: "All day the camera reads the numbers on our packages without trouble. In the evening the mistakes begin, and nobody has touched the model.",
    facts: [["Validation accuracy", pct(R.shift.val_acc), "good"], ["Accuracy at night", pct(R.shift.night_acc), "bad"]],
    clues: [
      { label: "Accuracy by hour", show: { kind: "lines", x: "time of day", y: "accuracy", max: 1, ticks: ["10:00", "22:00"], series: [{ name: "accuracy", color: P, values: R.shift.hours }] }, read: "Flat all day, then a fall in the last hours. The model is the same at every hour." },
      { label: "Day and night", show: { kind: "pics", groups: [{ label: "10:00", pics: R.shift.day.map((img) => ({ img, cap: "" })) }, { label: "22:00", pics: R.shift.night.map((img) => ({ img, cap: "" })) }] }, read: "The same packages. At night only a faint trace of the digit is left, with some camera noise." },
      { label: "Brightness", show: { kind: "bars", labels: R.shift.hist.train.map((_, i) => (i % 3 ? "" : (i / 24).toFixed(2))), series: [{ name: "training", color: C, values: R.shift.hist.train }, { name: "at night", color: P, values: R.shift.hist.night }] }, read: "Average brightness of each picture. The night pictures lie completely outside of what the model was trained on." },
      { label: "Loss curves", show: { kind: "table", head: ["Set", "Accuracy"], rows: [["Training", "99.7 %"], ["Validation (pictures taken by day)", pct(R.shift.val_acc)]] }, read: "The training went well, and the validation set was also photographed by day." },
    ],
    faults: [
      { text: "Overfitting", why: "On new pictures taken by day it scores 96.9 %. It does generalise, but only to daylight." },
      { text: "The pictures in use differ from the training pictures", why: "It never saw a dark picture. This is called distribution shift: the world moved, the model did not." },
      { text: "Labels are wrong", why: "Then it would fail by day as well." },
      { text: "The network is too slow for the camera", why: "Speed would not change with the hour." },
    ],
    answer: 1,
    measure: "Accuracy at night",
    repairs: [
      { text: "Train four times longer on the same pictures", score: [R.shift.night_acc, R.shift.fixes.longer[1]], result: "It adapts even more to daylight and gets worse at night." },
      { text: "Add darkened copies with noise to the training set", good: true, score: [R.shift.night_acc, R.shift.fixes.augment[1]], result: `Much better at night, and still ${pct(R.shift.fixes.augment[0])} by day. Real night pictures, with labels, would be better still.` },
      { text: "Use a network eight times as wide", score: [R.shift.night_acc, R.shift.fixes.bigger[1]], result: "A little better by luck. It has still never seen a dark picture." },
    ],
    after: { kind: "lines", x: "time of day", y: "accuracy", max: 1, ticks: ["10:00", "22:00"], series: [{ name: "before", color: P, values: R.shift.hours, dash: true }, { name: "after", color: G, values: R.shift.hours_after }] },
    remember: "A validation score only holds for pictures like those in the validation set. Test under the conditions of real use, and keep measuring after the launch.",
    lesson: "data-and-features",
  },
  {
    id: "loud-column",
    icon: "🍷",
    name: "One loud column",
    says: "We describe each wine with 13 measurements and look for the 5 most similar ones. It works, but the experts say all 13 measurements matter, and we get one in four wrong.",
    facts: [["Test accuracy", pct(R.scale.val_acc), "bad"], ["Measurements used", "13", ""]],
    clues: [
      { label: "Ranges", show: { kind: "table", head: ["Measurement", "Smallest", "Largest"], rows: R.scale.ranges, hot: 4 }, read: "Proline runs from 278 to 1,680. Hue moves by less than 1." },
      { label: "Share of the distance", show: { kind: "bars", labels: R.scale.share.map(([n]) => (n === "alcalinity_of_ash" ? "ash" : n === "color_intensity" ? "colour" : String(n))), series: [{ name: "share", color: A, values: R.scale.share.map(([, v]) => Number(v) * 100) }], unit: "%", max: 100, wide: true }, read: "99.8 % of the squared distance between two wines comes from proline. The other twelve hardly count." },
      { label: "Accuracy by k", show: { kind: "bars", labels: R.scale.ks.map((k) => `k = ${k}`), series: [{ name: "accuracy", color: V, values: R.scale.by_k.map((v) => v * 100) }], unit: "%", max: 100, wide: true }, read: "No number of neighbours helps much." },
      { label: "Confusion matrix", show: { kind: "matrix", labels: ["A", "B", "C"], cells: R.scale.cm }, read: "Mostly B and C are mixed up. They have a similar amount of proline." },
    ],
    faults: [
      { text: "k is wrong", why: "Six values of k were tried, and none comes near a good score." },
      { text: "There is a leak from the test set", why: "A leak makes scores too good. These are too low." },
      { text: "The columns are on very different scales", why: "k-NN adds up squared differences, so the column with the largest numbers drowns out all others." },
      { text: "k-NN cannot learn three classes", why: "It can: the neighbours simply vote, for any number of classes." },
    ],
    answer: 2,
    measure: "Test accuracy",
    repairs: [
      { text: "Ask 25 neighbours instead of 5", score: [R.scale.val_acc, R.scale.fixes.k], result: "More neighbours, but still chosen by proline alone." },
      { text: "Let closer neighbours count more", score: [R.scale.val_acc, R.scale.fixes.dist], result: "Closer means closer in proline. No gain." },
      { text: "Standardise every column first", good: true, score: [R.scale.val_acc, R.scale.fixes.scale], result: "Subtract the mean and divide by the standard deviation. All 13 measurements now have a say." },
    ],
    remember: "Models that use distances or gradients need columns on a similar scale. Decision trees do not. Learn the scaling from the training set only.",
    lesson: "data-and-features",
  },
  {
    id: "website-fails",
    icon: "🌐",
    name: "Fine here, broken there",
    says: `In the notebook the model reads ${pct(R.prep.val_acc)} of the digits. We put the same file on the website, and there every single answer is wrong.`,
    facts: [["Accuracy in the notebook", pct(R.prep.val_acc), "good"], ["Accuracy on the website", pct(R.prep.live_acc), "bad"]],
    clues: [
      { label: "Same picture, both places", show: { kind: "table", head: ["Digit", "Notebook", "Website"], rows: R.prep.same, hot: -1 }, read: "The same photo gives two different answers. The weights are the same, so the input must differ." },
      { label: "What the model receives", show: { kind: "pics", groups: [{ label: "In the notebook", pics: R.prep.a.map((img) => ({ img, cap: "" })) }, { label: "On the website", pics: R.prep.b.map((img) => ({ img, cap: "" })) }] }, read: "The pixels right before the model. Black and white have changed places." },
      { label: "Pixel values", show: { kind: "bars", labels: ["0", "", ".25", "", ".5", "", ".75", ""], series: [{ name: "notebook", color: C, values: R.prep.hist.train }, { name: "website", color: P, values: R.prep.hist.live }] }, read: "In the notebook most pixels are near 0. On the website most are near 1." },
      { label: "What it answers", show: { kind: "bars", labels: DIGITS, series: [{ name: "true", color: C, values: R.prep.true }, { name: "answers", color: P, values: R.prep.pred }] }, read: "It prefers a few digits, whatever the picture shows." },
    ],
    faults: [
      { text: "Overfitting", why: "It does well on new pictures in the notebook. Only the place changes the result." },
      { text: "The website prepares the pictures in another way", why: "The model was trained on white digits on black. The website sends black digits on white." },
      { text: "The server is too weak", why: "A slow server gives late answers, not wrong ones." },
      { text: "The model file is damaged", why: "The table shows different answers for the same photo, and the pixels explain why." },
    ],
    answer: 1,
    measure: "Accuracy on the website",
    repairs: [
      { text: "Use the same preparation code in both places", good: true, score: [R.prep.live_acc, R.prep.fixes.same], result: "One missing line that inverts the picture. The score is back at once, without any training." },
      { text: "Train again with twice as many copies of the pictures", score: [R.prep.live_acc, R.prep.fixes.more], result: "The training pictures still look different from what the website sends." },
      { text: "Use a network eight times as wide", score: [R.prep.live_acc, R.prep.fixes.bigger], result: "Still 0. The input is wrong, not the model." },
    ],
    remember: "Good in training and bad in use: print the numbers that enter the model in both places. Colour order, scaling and image size are the usual suspects.",
    lesson: "opencv-image-processing",
  },
  {
    id: "too-good",
    icon: "🏥",
    name: "Too good to be true",
    says: `Our model finds sick patients with ${pct(R.leak.val_acc)} accuracy. In the hospital it now calls everybody healthy.`,
    facts: [["Test accuracy", pct(R.leak.val_acc), "good"], ["In the hospital", pct(R.leak.live_acc), "bad"]],
    clues: [
      { label: "What the model uses", show: { kind: "bars", labels: ["age", "pressure", "visits", "dose"], series: [{ name: "importance", color: A, values: R.leak.importance.map((v) => v * 100) }], unit: "%", max: 100, wide: true }, read: "It decides almost only by one column: the dose of the medicine." },
      { label: "Six patients", show: { kind: "table", head: ["Age", "Pressure", "Visits", "Dose (mg)", "Sick"], rows: R.leak.rows.map((r) => [...r.slice(0, 4), r[4] ? "yes" : "no"]), hot: -1 }, read: "Compare the last two columns. Everyone with a dose above 0 is sick." },
      { label: "Column notes", show: { kind: "table", head: ["Column", "Filled in"], rows: [["Age, pressure, visits", "on arrival"], ["Dose", "after the diagnosis, by the doctor"]], hot: 1 }, read: "When a new patient arrives, the dose is still 0." },
      { label: "Class counts", show: { kind: "bars", labels: ["healthy", "sick"], series: [{ name: "patients", color: V, values: [Math.round((1 - R.leak.ill_share) * 3000), Math.round(R.leak.ill_share * 3000)] }], wide: true }, read: "Not balanced, but far from extreme." },
    ],
    faults: [
      { text: "The sick patients are too rare", why: "39 % of the patients are sick. That is not rare." },
      { text: "The hospital has other patients than the study", why: "Possible in general, but one column explains everything here: look at when it is filled in." },
      { text: "Underfitting", why: "It scores 99.1 % on the test set." },
      { text: "Leakage: one column already contains the answer", why: "Only patients with a diagnosis get a dose. The model learned to read the doctor's decision." },
    ],
    answer: 3,
    measure: "Accuracy in the hospital",
    repairs: [
      { text: "Remove the dose and train again", good: true, score: [R.leak.live_acc, R.leak.fixes.drop[1]], result: `The test score falls from ${pct(R.leak.val_acc)} to ${pct(R.leak.fixes.drop[0])}, and that number is honest: the hospital gets the same. Now better measurements can be added.` },
      { text: "Use four times as many trees", score: [R.leak.live_acc, R.leak.fixes.deeper[1]], result: "The test score stays at 99 %, the hospital sees no change." },
      { text: "Train on half of the patients", score: [R.leak.live_acc, R.leak.fixes.half[1]], result: "The column gives the answer away in any sample." },
    ],
    after: { kind: "bars", labels: ["age", "pressure", "visits"], series: [{ name: "importance", color: G, values: R.leak.importance_after.map((v) => v * 100) }], unit: "%", max: 100, wide: true },
    remember: "Be suspicious of a score near 100 %. For every column ask: do we know this value at the moment of the prediction?",
    lesson: "data-and-features",
  },
  {
    id: "old-friends",
    icon: "🩻",
    name: "Old friends",
    says: "600 scans, a random split, 100 % on the test set. Then we scanned new patients and it was wrong for more than one in four.",
    facts: [["Test accuracy", pct(R.group.val_acc), "good"], ["New patients", pct(R.group.live_acc), "bad"]],
    clues: [
      { label: "The split", show: { kind: "table", head: ["", "Count"], rows: [["Scans in total", R.group.scans], ["Patients in total", 60], ["Patients in the test set", R.group.patients_test], ["… of those, also in the training set", R.group.shared]], hot: 3 }, read: "10 scans per patient, thrown into one pot and split at random." },
      { label: "Closest training scan", show: { kind: "bars", labels: ["same patient", "another patient"], series: [{ name: "test scans", color: A, values: [150, 0] }], wide: true }, read: "The most similar training scan always belongs to the same patient." },
      { label: "Class counts", show: { kind: "table", head: ["Check", "Result"], rows: [["Identical files in both sets", "0"], ["Wrong labels found", "0"], ["Both classes present", "yes"]] }, read: "No exact copies, so a simple duplicate check finds nothing." },
      { label: "The model", show: { kind: "table", head: ["Setting", "Value"], rows: [["Type", "nearest neighbour (k = 1)"], ["Training scans", 450], ["Test scans", 150]] }, read: "It answers with the label of the most similar training scan." },
    ],
    faults: [
      { text: "Leakage: the same patients are in training and test", why: "It recognises the person instead of the illness. For a new person that does not help." },
      { text: "Too few test scans to say anything", why: "150 are enough to notice a fall from 100 % to 71.5 %." },
      { text: "The new scanner is broken", why: "Possible, but the split already explains the difference." },
      { text: "The learning rate is wrong", why: "Nearest neighbour has no learning rate." },
    ],
    answer: 0,
    measure: "Test accuracy (the truth for new patients is 71.5 %)",
    repairs: [
      { text: "Take ten more scans of each patient", score: [R.group.val_acc, R.group.fixes.more[0]], result: `Still 100 % in the test, and ${pct(R.group.fixes.more[1])} for new patients. More of the same people does not help.` },
      { text: "Split by patient: each person is on one side only", good: true, score: [R.group.val_acc, R.group.fixes.split[0]], result: "The model did not get better, the measurement did. Now the test tells you about what to expect with new patients, and you can work on improving it." },
      { text: "Repeat the random split five times and average", score: [R.group.val_acc, R.group.fixes.five[0]], result: "Five times the same mistake gives the same wrong number." },
    ],
    remember: "Split by person, place or video, never by single picture. Frames of one video are like scans of one patient.",
    lesson: "datasets",
  },
  {
    id: "corner-mark",
    icon: "🔖",
    name: "The mark in the corner",
    says: "Two scanners, one per office: one scans forms with a 4, the other forms with a 9. The model tells them apart almost perfectly. Then the offices exchanged their scanners.",
    facts: [["Test accuracy", pct(R.shortcut.val_acc), "good"], ["After the exchange", pct(R.shortcut.live_acc), "bad"]],
    clues: [
      { label: "Test pictures", show: { kind: "pics", groups: [{ label: "4", pics: R.shortcut.a.slice(0, 4).map((img) => ({ img, cap: "" })) }, { label: "9", pics: R.shortcut.a.slice(4).map((img) => ({ img, cap: "" })) }] }, read: "Do not look only at the digits. One group has something the other does not." },
      { label: "After the exchange", show: { kind: "pics", groups: [{ label: "4", pics: R.shortcut.live.slice(0, 4).map((img) => ({ img, cap: "" })) }, { label: "9", pics: R.shortcut.live.slice(4).map((img) => ({ img, cap: "" })) }] }, read: "The bright mark in the corner is now on the other digit." },
      { label: "Where the model looks", show: { kind: "weights", w: R.shortcut.weights }, read: "The weight of each pixel. Green speaks for 9, pink for 4. The top-left corner counts as much as the digit itself." },
      { label: "Class counts", show: { kind: "bars", labels: ["4", "9"], series: [{ name: "pictures", color: V, values: R.shortcut.counts }], wide: true }, read: "Balanced." },
    ],
    faults: [
      { text: "The training was too short", why: "Training longer makes it worse, as you can try below." },
      { text: "4 and 9 look too similar", why: "Without the mark a model reaches 96.3 % on the same pictures." },
      { text: "It learned a shortcut: the scanner's mark", why: "In the training data the mark always came with a 9, so it was an easy sign to use. After the exchange it points the wrong way." },
      { text: "The classes are unbalanced", why: "30 and 29 pictures. That is balanced." },
    ],
    answer: 2,
    measure: "Accuracy after the exchange",
    repairs: [
      { text: "Collect more pictures from the same two offices", score: [R.shortcut.live_acc, R.shortcut.fixes.more[1]], result: "The new pictures carry the same mark, so the shortcut stays." },
      { text: "Fit the training pictures more closely", score: [R.shortcut.live_acc, R.shortcut.fixes.longer[1]], result: "It trusts the mark even more." },
      { text: "Cut off the corner before training", good: true, score: [R.shortcut.live_acc, R.shortcut.fixes.crop[1]], result: "The test score is a little lower than before, but it stays the same whichever scanner is used." },
    ],
    after: { kind: "weights", w: R.shortcut.weights_after },
    remember: "A model uses whatever separates the classes: a background, a watermark, a ruler. Look at what it looks at, and collect each class under the same conditions.",
    lesson: "datasets",
  },
];

export const CASE_BY_ID = Object.fromEntries(CASES.map((c) => [c.id, c])) as Record<string, FixCase>;
