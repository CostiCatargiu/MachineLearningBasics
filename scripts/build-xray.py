"""Opens up YOLOX-nano for the lessons about YOLO (needs: pip install onnx).

The network and its weights stay the same. Nine maps from inside it become extra outputs, so a page can show
them: after the stem, after each stage of the backbone, inside the neck, and the three maps the head reads.
Run from the project folder: python scripts/build-xray.py
"""
import onnx
from onnx import TensorProto, helper

SRC = "public/models/yolox/yolox_nano.onnx"
OUT = "public/models/yolox/yolox_nano_xray.onnx"
# tensor in yolox_nano.onnx -> its name here, channels, cells per side
MAPS = {
    "687": ("stem", 16, 208), "721": ("stage2", 32, 104), "781": ("stage3", 64, 52), "841": ("stage4", 128, 26), "886": ("stage5", 256, 13),
    "921": ("neck4", 128, 26), "956": ("p3", 64, 52), "990": ("p4", 128, 26), "1024": ("p5", 256, 13),
}

model = onnx.load(SRC)
graph = model.graph
for node in graph.node:
    for names in (node.input, node.output):
        for k, name in enumerate(names):
            if name in MAPS:
                names[k] = MAPS[name][0]
for name, channels, side in MAPS.values():
    graph.output.append(helper.make_tensor_value_info(name, TensorProto.FLOAT, [1, channels, side, side]))
del graph.value_info[:]
onnx.checker.check_model(model)
onnx.save(model, OUT)
print(f"{OUT}: {len(graph.node)} nodes, {len(graph.output)} outputs, {model.ByteSize() / 1e6:.2f} MB")
