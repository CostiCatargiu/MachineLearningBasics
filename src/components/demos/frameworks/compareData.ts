/** One line of code. Lines with the same key do the same job in different frameworks. */
export type Line = { code: string; k?: string };

export type Panel = {
  /** The code, or null when the framework has nothing for this concept. */
  lines: Line[] | null;
  /** Shown instead of code (when lines is null) or under the code. */
  note?: string;
};

export type Concept = {
  id: string;
  label: string;
  pytorch: Panel;
  keras: Panel;
  numpy: Panel;
  difference: string;
  same: string;
};

/** Colors for the matching keys, in order of first appearance in a concept. */
export const MATCH_COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24", "#34d399", "#fb923c", "#60a5fa"];

const L = (code: string, k?: string): Line => ({ code, k });

export const CONCEPTS: Concept[] = [
  {
    id: "tensor",
    label: "Create a tensor",
    pytorch: {
      lines: [
        L("import torch", "import"),
        L("x = torch.tensor([[1.0, 2.0], [3.0, 4.0]])", "create"),
        L("print(x.shape, x.dtype)", "inspect"),
        L("# torch.Size([2, 2]) torch.float32", "inspect"),
        L("y = x @ x.T + 1", "math"),
        L("z = torch.zeros(3, 4)", "zeros"),
        L("a = x.numpy()", "numpy"),
      ],
    },
    keras: {
      lines: [
        L("import tensorflow as tf", "import"),
        L("x = tf.constant([[1.0, 2.0], [3.0, 4.0]])", "create"),
        L("print(x.shape, x.dtype)", "inspect"),
        L("# (2, 2) <dtype: 'float32'>", "inspect"),
        L("y = x @ tf.transpose(x) + 1", "math"),
        L("z = tf.zeros((3, 4))", "zeros"),
        L("a = x.numpy()", "numpy"),
      ],
    },
    numpy: {
      lines: [
        L("import numpy as np", "import"),
        L("x = np.array([[1.0, 2.0], [3.0, 4.0]])", "create"),
        L("print(x.shape, x.dtype)", "inspect"),
        L("# (2, 2) float64", "inspect"),
        L("y = x @ x.T + 1", "math"),
        L("z = np.zeros((3, 4))", "zeros"),
        L("a = x  # already a NumPy array", "numpy"),
      ],
    },
    difference:
      "PyTorch and TensorFlow store 32-bit floats by default, NumPy 64-bit. TensorFlow tensors made with tf.constant cannot be changed in place; PyTorch and NumPy arrays can.",
    same: "A tensor is an array with a shape and a data type, and all three convert to and from NumPy with one call.",
  },
  {
    id: "gpu",
    label: "Use the GPU",
    pytorch: {
      lines: [
        L('device = "cuda" if torch.cuda.is_available() else "cpu"', "check"),
        L("x = torch.randn(1000, 1000, device=device)", "create"),
        L("y = x @ x  # runs where x lives", "run"),
        L("model = model.to(device)  # move the weights too", "model"),
        L("print(y.device)  # cuda:0 or cpu", "where"),
      ],
    },
    keras: {
      lines: [
        L('print(tf.config.list_physical_devices("GPU"))', "check"),
        L("x = tf.random.normal((1000, 1000))", "create"),
        L("y = x @ x  # on the GPU if there is one", "run"),
        L("# Keras models use the GPU automatically", "model"),
        L("print(y.device)  # ...device:GPU:0 or ...CPU:0", "where"),
      ],
    },
    numpy: {
      lines: [
        L("# NumPy has no GPU support", "check"),
        L("x = np.random.randn(1000, 1000)", "create"),
        L("y = x @ x  # always on the CPU", "run"),
      ],
      note: "CuPy and JAX offer NumPy-like arrays that run on a GPU.",
    },
    difference:
      "PyTorch makes you choose: you move tensors and the model with .to(device). TensorFlow puts work on the GPU automatically when it finds one.",
    same: "The code of the math does not change. Only where the numbers live changes, and both tensors of an operation must be on the same device.",
  },
  {
    id: "grad",
    label: "Gradients",
    pytorch: {
      lines: [
        L("w = torch.tensor(3.0, requires_grad=True)", "var"),
        L("loss = (w * 2 - 1) ** 2  # recorded", "loss"),
        L("loss.backward()", "grad"),
        L("print(w.grad)  # tensor(20.)", "print"),
      ],
    },
    keras: {
      lines: [
        L("w = tf.Variable(3.0)", "var"),
        L("with tf.GradientTape() as tape:", "tape"),
        L("    loss = (w * 2 - 1) ** 2  # recorded", "loss"),
        L("grad = tape.gradient(loss, w)", "grad"),
        L("print(grad)  # tf.Tensor(20.0, ...)", "print"),
      ],
    },
    numpy: {
      lines: [
        L("w = 3.0", "var"),
        L("loss = (w * 2 - 1) ** 2", "loss"),
        L("grad = 2 * (w * 2 - 1) * 2  # by hand", "grad"),
        L("print(grad)  # 20.0", "print"),
      ],
    },
    difference:
      "PyTorch records every operation on a tensor with requires_grad=True and stores the result in w.grad. TensorFlow records only inside a GradientTape block and returns the gradient.",
    same: "Both frameworks do what you do by hand on the right: apply the chain rule backwards through the recorded operations.",
  },
  {
    id: "model",
    label: "Define a model",
    pytorch: {
      lines: [
        L("from torch import nn", "import"),
        L("class MLP(nn.Module):", "class"),
        L("    def __init__(self):", "class"),
        L("        super().__init__()", "class"),
        L("        self.net = nn.Sequential(", "seq"),
        L("            nn.Flatten(),", "flatten"),
        L("            nn.Linear(784, 128), nn.ReLU(),", "hidden"),
        L("            nn.Linear(128, 10))", "out"),
        L("    def forward(self, x):", "forward"),
        L("        return self.net(x)", "forward"),
        L("model = MLP()", "make"),
      ],
    },
    keras: {
      lines: [
        L("import keras", "import"),
        L("from keras import layers", "import"),
        L("model = keras.Sequential([", "seq"),
        L("    keras.Input(shape=(28, 28)),", "input"),
        L("    layers.Flatten(),", "flatten"),
        L('    layers.Dense(128, activation="relu"),', "hidden"),
        L("    layers.Dense(10)])", "out"),
      ],
    },
    numpy: {
      lines: [
        L("rng = np.random.default_rng(0)", "make"),
        L("W1 = rng.normal(0, 0.05, (784, 128)); b1 = np.zeros(128)", "make"),
        L("W2 = rng.normal(0, 0.05, (128, 10)); b2 = np.zeros(10)", "make"),
        L("def forward(x):", "forward"),
        L("    x = x.reshape(len(x), -1)", "flatten"),
        L("    h = np.maximum(0, x @ W1 + b1)", "hidden"),
        L("    return h @ W2 + b2", "out"),
      ],
    },
    difference:
      "In PyTorch a model is a Python class: layers in __init__, the computation in forward. Keras stacks layers in a list and works out the input size of each layer for you.",
    same: "The same network in all three: flatten 28 by 28 pixels to 784 numbers, a layer of 128 ReLU neurons, then 10 scores.",
  },
  {
    id: "train",
    label: "Train",
    pytorch: {
      lines: [
        L("opt = torch.optim.Adam(model.parameters(), lr=1e-3)", "opt"),
        L("loss_fn = nn.CrossEntropyLoss()", "lossfn"),
        L("for epoch in range(2):", "loop"),
        L("    for xb, yb in train_loader:", "loop"),
        L("        logits = model(xb)          # 1. forward", "loop"),
        L("        loss = loss_fn(logits, yb)  # 2. loss", "loop"),
        L("        opt.zero_grad()             # 3. zero gradients", "loop"),
        L("        loss.backward()             # 4. backward", "loop"),
        L("        opt.step()                  # 5. update", "loop"),
      ],
    },
    keras: {
      lines: [
        L("model.compile(", "compile"),
        L("    optimizer=keras.optimizers.Adam(1e-3),", "opt"),
        L("    loss=keras.losses.SparseCategoricalCrossentropy(", "lossfn"),
        L("        from_logits=True),", "lossfn"),
        L('    metrics=["accuracy"])', "compile"),
        L("model.fit(x_train, y_train, epochs=2, batch_size=64)", "loop"),
        L("# fit runs steps 1 to 5 for every batch", "loop"),
      ],
    },
    numpy: {
      lines: [
        L("lr = 0.1", "opt"),
        L("for epoch in range(2):", "loop"),
        L("    for xb, yb in batches(x_train, y_train, 64):", "loop"),
        L("        logits = forward(xb)                # 1", "loop"),
        L("        loss = cross_entropy(logits, yb)    # 2", "loop"),
        L("        grads = my_backprop(xb, yb)         # 3, 4", "loop"),
        L("        for p, g in zip(params, grads):", "loop"),
        L("            p -= lr * g                     # 5", "loop"),
      ],
      note: "A sketch: batches, cross_entropy and my_backprop are functions you would write yourself.",
    },
    difference:
      "PyTorch shows the whole loop, so you can change any step. Keras runs the same loop inside model.fit and also shuffles, batches and prints progress for you.",
    same: "Every framework repeats the same five steps for each batch: forward, loss, zero gradients, backward, update.",
  },
  {
    id: "save",
    label: "Save and load",
    pytorch: {
      lines: [
        L('torch.save(model.state_dict(), "mlp.pt")  # weights only', "save"),
        L("model = MLP()  # rebuild the class first", "load"),
        L('model.load_state_dict(torch.load("mlp.pt"))', "load"),
        L("model.eval()", "eval"),
      ],
    },
    keras: {
      lines: [
        L('model.save("mlp.keras")  # layers, weights, optimizer', "save"),
        L('model = keras.models.load_model("mlp.keras")', "load"),
      ],
    },
    numpy: {
      lines: [
        L('np.savez("mlp.npz", W1=W1, b1=b1, W2=W2, b2=b2)', "save"),
        L('d = np.load("mlp.npz")', "load"),
        L('W1, b1, W2, b2 = d["W1"], d["b1"], d["W2"], d["b2"]', "load"),
      ],
    },
    difference:
      "A PyTorch .pt file usually holds only the weights, so you need the model's class to load it. A .keras file holds the layers too, so load_model rebuilds the whole model.",
    same: "Saving a model means saving its weights: a dictionary from layer names to arrays of numbers.",
  },
  {
    id: "deploy",
    label: "Deploy",
    pytorch: {
      lines: [
        L("x = torch.randn(1, 28, 28)  # an example input", "example"),
        L('torch.onnx.export(model, (x,), "mlp.onnx")', "onnx"),
        L("# ONNX Runtime runs mlp.onnx without PyTorch", "onnx"),
        L("# phones and small devices: ExecuTorch", "mobile"),
      ],
    },
    keras: {
      lines: [
        L('model.export("mlp_savedmodel")  # TensorFlow SavedModel', "export"),
        L('conv = tf.lite.TFLiteConverter.from_saved_model("mlp_savedmodel")', "mobile"),
        L('open("mlp.tflite", "wb").write(conv.convert())', "mobile"),
        L("# phones: LiteRT, browsers: TensorFlow.js", "mobile"),
        L("# ONNX: convert with the tf2onnx tool", "onnx"),
      ],
    },
    numpy: {
      lines: null,
      note: "Nothing built in: you ship the .npz weights together with your own forward function.",
    },
    difference:
      "TensorFlow has the longest list of ready-made targets: servers, phones (LiteRT, formerly TensorFlow Lite) and browsers (TensorFlow.js). PyTorch models usually go through ONNX or ExecuTorch.",
    same: "Deploying means freezing the trained model into a file that a small, fast runtime can run without the training code.",
  },
];
