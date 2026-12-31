# yolox_nano_features.onnx

The first part of **YOLOX-nano** (Megvii, <https://github.com/Megvii-BaseDetection/YOLOX>, Apache License 2.0), cut out of `yolox_nano.onnx` with `scripts/build-features.py`. The weights are unchanged; the neck and the detection head were removed. The Playground lab "Train your own" uses it to describe pictures.

- Input `images`: 1 × 3 × 224 × 224, BGR, values 0 to 255.
- Output `mid`: 1 × 128 × 14 × 14. Output `deep`: 1 × 256 × 7 × 7.
