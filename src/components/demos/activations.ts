export type ActivationName = "sigmoid" | "tanh" | "relu" | "step";

export const activations: Record<
  ActivationName,
  {
    label: string;
    fn: (z: number) => number;
    grad: (z: number) => number;
    range: [number, number];
    threshold: number;
    tex: string;
  }
> = {
  sigmoid: {
    label: "sigmoid",
    fn: (z) => 1 / (1 + Math.exp(-z)),
    grad: (z) => {
      const s = 1 / (1 + Math.exp(-z));
      return s * (1 - s);
    },
    range: [0, 1],
    threshold: 0.5,
    tex: "\\sigma(z) = \\frac{1}{1+e^{-z}}",
  },
  tanh: {
    label: "tanh",
    fn: Math.tanh,
    grad: (z) => 1 - Math.tanh(z) ** 2,
    range: [-1, 1],
    threshold: 0,
    tex: "\\tanh(z) = \\frac{e^{z}-e^{-z}}{e^{z}+e^{-z}}",
  },
  relu: {
    label: "ReLU",
    fn: (z) => Math.max(0, z),
    grad: (z) => (z > 0 ? 1 : 0),
    range: [0, 3],
    threshold: 0,
    tex: "\\mathrm{ReLU}(z) = \\max(0, z)",
  },
  step: {
    label: "step",
    fn: (z) => (z > 0 ? 1 : 0),
    grad: () => 0,
    range: [0, 1],
    threshold: 0.5,
    tex: "\\mathrm{step}(z) = \\begin{cases}1 & z>0\\\\0 & z\\le 0\\end{cases}",
  },
};
