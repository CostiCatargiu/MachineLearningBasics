"""Cuts the "eyes" out of YOLOX-nano for the Train your own lab (needs: pip install onnx).

Keeps the backbone up to two feature maps and drops the detection head:
  mid   128 channels, stride 16 (14 x 14 for a 224 x 224 picture)
  deep  256 channels, stride 32 (7 x 7)
The weights are unchanged. The input is 1 x 3 x 224 x 224, BGR, 0 to 255, as in the original model.
Run from the project folder: python scripts/build-features.py
"""
import onnx
from onnx import TensorProto, helper

SRC = "public/models/yolox/yolox_nano.onnx"
OUT = "public/models/yolox/yolox_nano_features.onnx"
SIDE = 224
KEEP = {"837": "mid", "882": "deep"}  # tensor in yolox_nano.onnx -> its name here

model = onnx.load(SRC)
graph = model.graph
producer = {name: i for i, node in enumerate(graph.node) for name in node.output}
needed, todo = set(), list(KEEP)
while todo:
    i = producer.get(todo.pop())
    if i is not None and i not in needed:
        needed.add(i)
        todo += graph.node[i].input

nodes = [graph.node[i] for i in sorted(needed)]
for node in nodes:
    for names in (node.input, node.output):
        for k, name in enumerate(names):
            names[k] = KEEP.get(name, name)
used = {name for node in nodes for name in node.input}
size = {"mid": [1, 128, SIDE // 16, SIDE // 16], "deep": [1, 256, SIDE // 32, SIDE // 32]}
cut = helper.make_model(
    helper.make_graph(
        nodes,
        "yolox_nano_features",
        [helper.make_tensor_value_info("images", TensorProto.FLOAT, [1, 3, SIDE, SIDE])],
        [helper.make_tensor_value_info(n, TensorProto.FLOAT, s) for n, s in size.items()],
        [x for x in graph.initializer if x.name in used],
    ),
    opset_imports=model.opset_import,
)
cut.ir_version = model.ir_version
onnx.checker.check_model(cut)
onnx.save(cut, OUT)
print(f"{OUT}: {len(nodes)} of {len(graph.node)} nodes, {cut.ByteSize() / 1e6:.2f} MB")
