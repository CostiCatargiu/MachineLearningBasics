# yolox_nano_xray.onnx

**YOLOX-nano** (Megvii, <https://github.com/Megvii-BaseDetection/YOLOX>, Apache License 2.0), with nine maps from inside the network as extra outputs. Made from `yolox_nano.onnx` with `scripts/build-xray.py`. The layers and the weights are unchanged. The lessons of the module "Inside YOLO" use it.

- Input `images`: 1 × 3 × 416 × 416, BGR, values 0 to 255.
- Output `output`: 1 × 3549 × 85, as in the original model.
- Outputs `stem`, `stage2` to `stage5`, `neck4`, `p3`, `p4`, `p5`: the maps after these stages.
