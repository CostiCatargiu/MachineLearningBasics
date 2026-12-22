// The libraries shown by CvStackExplorer. Facts are kept conservative: a license is listed only where it is certain.

export type Task = "classification" | "detection" | "segmentation" | "processing" | "ocr" | "face-pose" | "edge";
export type Stage = "label" | "load" | "augment" | "model" | "train" | "evaluate" | "deploy";

export const TASKS: { id: Task; label: string; icon: string }[] = [
  { id: "classification", label: "Image classification", icon: "🏷️" },
  { id: "detection", label: "Object detection", icon: "📦" },
  { id: "segmentation", label: "Segmentation", icon: "🧩" },
  { id: "processing", label: "Processing and measurement", icon: "📏" },
  { id: "ocr", label: "Reading text (OCR)", icon: "🔤" },
  { id: "face-pose", label: "Faces, hands and pose", icon: "🧍" },
  { id: "edge", label: "Deployment on a device", icon: "📱" },
];

export const STAGES: { id: Stage; label: string }[] = [
  { id: "label", label: "Collect and label" },
  { id: "load", label: "Load and decode" },
  { id: "augment", label: "Augment" },
  { id: "model", label: "Pretrained model" },
  { id: "train", label: "Train" },
  { id: "evaluate", label: "Evaluate" },
  { id: "deploy", label: "Export and deploy" },
];

export type Lib = {
  id: string;
  name: string;
  what: string;
  who: string;
  license?: string;
  install: string;
  snippet: string;
  browser: boolean;
  tasks: Task[];
  stages: Stage[];
};

const ALL_VISION: Task[] = ["classification", "detection", "segmentation", "processing", "ocr", "face-pose"];

export const LIBS: Lib[] = [
  {
    id: "pillow",
    name: "Pillow (PIL)",
    what: "Opens, converts, resizes and saves images in dozens of file formats. Many other libraries use it to read files.",
    who: "The Pillow community, a fork of the original PIL",
    install: "pip install pillow",
    snippet: `from PIL import Image
img = Image.open("photo.jpg").convert("RGB")
small = img.resize((224, 224))
small.save("small.png")`,
    browser: true,
    tasks: ALL_VISION,
    stages: ["load"],
  },
  {
    id: "opencv",
    name: "OpenCV",
    what: "The classic computer vision library: thousands of functions for filtering, geometry, video, camera calibration and features, plus a dnn module that runs ONNX models. Lesson 32 covers it.",
    who: "OpenCV.org; it started at Intel",
    license: "Apache 2.0 (since version 4.5)",
    install: "pip install opencv-python",
    snippet: `import cv2
img = cv2.imread("photo.jpg")      # BGR order!
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
edges = cv2.Canny(img, 100, 200)`,
    browser: true,
    tasks: [...ALL_VISION, "edge"],
    stages: ["load", "augment", "deploy"],
  },
  {
    id: "skimage",
    name: "scikit-image",
    what: "Image processing written for NumPy arrays: filters, thresholds, morphology, region measurements and sample images.",
    who: "The scikit-image community",
    license: "BSD-3-Clause",
    install: "pip install scikit-image",
    snippet: `from skimage import data, filters, measure
img = data.coins()
mask = img > filters.threshold_otsu(img)
regions = measure.regionprops(measure.label(mask))
print(len(regions), "regions")`,
    browser: true,
    tasks: ["processing", "segmentation"],
    stages: ["load", "evaluate"],
  },
  {
    id: "imageio",
    name: "imageio",
    what: "Reads and writes images, GIFs and (with a plugin) videos as NumPy arrays, with one short API.",
    who: "The imageio community",
    install: "pip install imageio",
    snippet: `import imageio.v3 as iio
img = iio.imread("photo.png")       # (H, W, C) uint8
frames = iio.imread("anim.gif", index=None)  # (T, H, W, C)
iio.imwrite("copy.png", img)`,
    browser: true,
    tasks: ["processing", "classification"],
    stages: ["load"],
  },
  {
    id: "torchvision",
    name: "torchvision",
    what: "PyTorch's vision package: datasets, transforms, pretrained classifiers, detectors (Faster R-CNN, RetinaNet, FCOS) and segmentation models.",
    who: "The PyTorch project",
    license: "BSD-3-Clause",
    install: "pip install torch torchvision",
    snippet: `from torchvision.models import resnet50, ResNet50_Weights
weights = ResNet50_Weights.DEFAULT
model = resnet50(weights=weights).eval()
preprocess = weights.transforms()`,
    browser: false,
    tasks: ["classification", "detection", "segmentation"],
    stages: ["load", "augment", "model", "train"],
  },
  {
    id: "transforms-v2",
    name: "torchvision.transforms.v2",
    what: "Augmentations inside torchvision that also move boxes, masks and keypoints with the image.",
    who: "The PyTorch project",
    license: "BSD-3-Clause",
    install: "pip install torch torchvision",
    snippet: `import torch
from torchvision.transforms import v2
aug = v2.Compose([v2.RandomResizedCrop(224), v2.RandomHorizontalFlip(),
                  v2.ToDtype(torch.float32, scale=True)])`,
    browser: false,
    tasks: ["classification", "detection", "segmentation"],
    stages: ["augment"],
  },
  {
    id: "timm",
    name: "timm (PyTorch Image Models)",
    what: "Hundreds of pretrained image backbones (ResNet, EfficientNet, ConvNeXt, ViT and more) behind one function.",
    who: "Ross Wightman, now at Hugging Face",
    license: "Apache 2.0",
    install: "pip install timm",
    snippet: `import timm
model = timm.create_model("resnet50", pretrained=True, num_classes=5)
print(timm.list_models("convnext*")[:5])`,
    browser: false,
    tasks: ["classification"],
    stages: ["model", "train"],
  },
  {
    id: "hf",
    name: "Hugging Face transformers and datasets",
    what: "Pretrained models from the Hugging Face Hub, among them vision transformers and detectors, with a one-line pipeline; datasets downloads and streams datasets.",
    who: "Hugging Face",
    license: "Apache 2.0",
    install: "pip install transformers datasets",
    snippet: `from transformers import pipeline
clf = pipeline("image-classification", model="google/vit-base-patch16-224")
print(clf("photo.jpg")[:3])`,
    browser: false,
    tasks: ["classification", "detection", "segmentation"],
    stages: ["label", "model", "train"],
  },
  {
    id: "albumentations",
    name: "Albumentations",
    what: "Fast augmentations on NumPy images, with boxes, masks and keypoints moved along. Works with any framework.",
    who: "The Albumentations team",
    license: "MIT, but this repository is archived; the successor AlbumentationsX is AGPL-3.0 or a paid license",
    install: "pip install albumentations",
    snippet: `import albumentations as A
aug = A.Compose([A.HorizontalFlip(p=0.5), A.RandomBrightnessContrast(p=0.3)],
                bbox_params=A.BboxParams(format="pascal_voc", label_fields=["labels"]))
out = aug(image=img, bboxes=boxes, labels=labels)`,
    browser: false,
    tasks: ["classification", "detection", "segmentation", "face-pose"],
    stages: ["augment"],
  },
  {
    id: "ultralytics",
    name: "Ultralytics (YOLO)",
    what: "YOLO models for detection, segmentation, pose and classification, with training, validation and export in a few lines.",
    who: "Ultralytics",
    license: "AGPL-3.0, or a paid enterprise license",
    install: "pip install ultralytics",
    snippet: `from ultralytics import YOLO
model = YOLO("yolov8n.pt")
results = model("bus.jpg")
model.train(data="coco8.yaml", epochs=3)`,
    browser: false,
    tasks: ["detection", "segmentation", "classification", "face-pose", "edge"],
    stages: ["model", "train", "evaluate", "deploy"],
  },
  {
    id: "detectron2",
    name: "Detectron2",
    what: "Meta's research library for detection and segmentation: Faster R-CNN, Mask R-CNN and a model zoo of trained weights.",
    who: "Meta AI Research (FAIR)",
    license: "Apache 2.0",
    install: "pip install 'git+https://github.com/facebookresearch/detectron2.git'",
    snippet: `from detectron2 import model_zoo
from detectron2.config import get_cfg
from detectron2.engine import DefaultPredictor
cfg = get_cfg(); name = "COCO-Detection/faster_rcnn_R_50_FPN_3x.yaml"
cfg.merge_from_file(model_zoo.get_config_file(name))
cfg.MODEL.WEIGHTS = model_zoo.get_checkpoint_url(name); out = DefaultPredictor(cfg)(img)`,
    browser: false,
    tasks: ["detection", "segmentation"],
    stages: ["model", "train", "evaluate"],
  },
  {
    id: "mmdet",
    name: "MMDetection",
    what: "A toolbox with a very large collection of detectors, each defined by a config file. Part of the OpenMMLab family (MMSegmentation, MMPose and more).",
    who: "OpenMMLab",
    license: "Apache 2.0",
    install: "pip install -U openmim && mim install mmengine mmcv mmdet",
    snippet: `from mmdet.apis import DetInferencer
inferencer = DetInferencer("rtmdet_tiny_8xb32-300e_coco")
result = inferencer("street.jpg")`,
    browser: false,
    tasks: ["detection", "segmentation"],
    stages: ["model", "train", "evaluate"],
  },
  {
    id: "smp",
    name: "segmentation_models_pytorch",
    what: "Segmentation networks (U-Net, FPN, DeepLabV3 and more) with pretrained encoders, in one line.",
    who: "Community project, started by Pavel Iakubovskii",
    install: "pip install segmentation-models-pytorch",
    snippet: `import segmentation_models_pytorch as smp
model = smp.Unet(encoder_name="resnet34", encoder_weights="imagenet",
                 in_channels=3, classes=2)`,
    browser: false,
    tasks: ["segmentation"],
    stages: ["model", "train"],
  },
  {
    id: "pycocotools",
    name: "pycocotools",
    what: "The official COCO evaluation code: AP, AP50, AP75 and AP by object size, as in lesson 20.",
    who: "The COCO dataset team",
    install: "pip install pycocotools",
    snippet: `from pycocotools.coco import COCO
from pycocotools.cocoeval import COCOeval
gt = COCO("instances_val.json"); dt = gt.loadRes("detections.json")
ev = COCOeval(gt, dt, "bbox"); ev.evaluate(); ev.accumulate(); ev.summarize()`,
    browser: false,
    tasks: ["detection", "segmentation", "face-pose"],
    stages: ["evaluate"],
  },
  {
    id: "torchmetrics",
    name: "TorchMetrics",
    what: "Metrics for PyTorch that you update batch by batch: accuracy, F1, IoU and mean average precision.",
    who: "Lightning AI",
    license: "Apache 2.0",
    install: "pip install torchmetrics pycocotools",
    snippet: `from torchmetrics.detection import MeanAveragePrecision
metric = MeanAveragePrecision(iou_type="bbox")
metric.update(preds, targets)
print(metric.compute()["map"])`,
    browser: false,
    tasks: ["classification", "detection", "segmentation"],
    stages: ["evaluate"],
  },
  {
    id: "label-studio",
    name: "Label Studio",
    what: "A web app for labelling: boxes, polygons, keypoints and classes on images, and also text and audio.",
    who: "HumanSignal",
    license: "Apache 2.0",
    install: "pip install label-studio",
    snippet: `# in a terminal
label-studio start
# then open http://localhost:8080 in the browser`,
    browser: false,
    tasks: ["classification", "detection", "segmentation", "ocr", "face-pose"],
    stages: ["label"],
  },
  {
    id: "cvat",
    name: "CVAT",
    what: "A web app built for image and video annotation: boxes, polygons, masks, keypoints and tracking across frames.",
    who: "CVAT.ai; it started at Intel",
    license: "MIT",
    install: "git clone https://github.com/cvat-ai/cvat",
    snippet: `# in a terminal, with Docker installed
cd cvat
docker compose up -d
# then open http://localhost:8080`,
    browser: false,
    tasks: ["detection", "segmentation", "face-pose", "classification"],
    stages: ["label"],
  },
  {
    id: "fiftyone",
    name: "FiftyOne",
    what: "Look at a dataset and a model's predictions in an app: find label mistakes, duplicates and the images where the model fails.",
    who: "Voxel51",
    license: "Apache 2.0",
    install: "pip install fiftyone",
    snippet: `import fiftyone as fo
import fiftyone.zoo as foz
ds = foz.load_zoo_dataset("quickstart")
session = fo.launch_app(ds)`,
    browser: false,
    tasks: ["classification", "detection", "segmentation"],
    stages: ["label", "evaluate"],
  },
  {
    id: "onnx",
    name: "ONNX and ONNX Runtime",
    what: "ONNX is a common file format for trained models. ONNX Runtime runs such files fast on CPUs, GPUs, phones and in browsers.",
    who: "ONNX: the Linux Foundation, started by Microsoft and Facebook. ONNX Runtime: Microsoft",
    license: "ONNX: Apache 2.0. ONNX Runtime: MIT",
    install: "pip install onnx onnxruntime",
    snippet: `import onnxruntime as ort
sess = ort.InferenceSession("model.onnx")
name = sess.get_inputs()[0].name
out = sess.run(None, {name: x})[0]`,
    browser: false,
    tasks: ["edge", "classification", "detection", "segmentation"],
    stages: ["deploy"],
  },
  {
    id: "opencv-dnn",
    name: "OpenCV dnn module",
    what: "Runs a trained network, for example an ONNX file, with nothing but OpenCV installed. Handy for small deployments.",
    who: "OpenCV.org",
    license: "Apache 2.0 (since version 4.5)",
    install: "pip install opencv-python",
    snippet: `import cv2
net = cv2.dnn.readNetFromONNX("model.onnx")
blob = cv2.dnn.blobFromImage(img, 1 / 255, (224, 224), swapRB=True)
net.setInput(blob); out = net.forward()`,
    browser: true,
    tasks: ["edge", "classification", "detection"],
    stages: ["deploy"],
  },
  {
    id: "tensorrt",
    name: "TensorRT",
    what: "NVIDIA's optimizer and runtime: turns a model into an engine that runs fast on NVIDIA GPUs, including Jetson boards.",
    who: "NVIDIA",
    install: "pip install tensorrt",
    snippet: `# in a terminal, on a machine with an NVIDIA GPU
trtexec --onnx=model.onnx --saveEngine=model.engine --fp16`,
    browser: false,
    tasks: ["edge", "detection", "classification", "segmentation"],
    stages: ["deploy"],
  },
  {
    id: "openvino",
    name: "OpenVINO",
    what: "Intel's toolkit that optimizes and runs models on Intel CPUs, integrated GPUs and NPUs.",
    who: "Intel",
    license: "Apache 2.0",
    install: "pip install openvino",
    snippet: `import openvino as ov
core = ov.Core()
compiled = core.compile_model(core.read_model("model.onnx"), "CPU")
out = compiled(x)[0]`,
    browser: false,
    tasks: ["edge", "detection", "classification", "segmentation"],
    stages: ["deploy"],
  },
  {
    id: "litert",
    name: "TensorFlow Lite (LiteRT)",
    what: "Google's runtime for phones, embedded Linux and microcontrollers. TensorFlow Lite was renamed LiteRT in 2024.",
    who: "Google",
    license: "Apache 2.0",
    install: "pip install tensorflow",
    snippet: `import tensorflow as tf
converter = tf.lite.TFLiteConverter.from_keras_model(model)
open("model.tflite", "wb").write(converter.convert())`,
    browser: false,
    tasks: ["edge", "classification", "detection", "face-pose"],
    stages: ["deploy"],
  },
  {
    id: "coreml",
    name: "Core ML",
    what: "Apple's framework to run models in apps on iPhone, iPad and Mac. coremltools converts PyTorch and TensorFlow models.",
    who: "Apple",
    install: "pip install coremltools",
    snippet: `import coremltools as ct
import torch
traced = torch.jit.trace(model.eval(), torch.rand(1, 3, 224, 224))
mlmodel = ct.convert(traced, inputs=[ct.TensorType(shape=(1, 3, 224, 224))])
mlmodel.save("Model.mlpackage")`,
    browser: false,
    tasks: ["edge", "classification", "detection"],
    stages: ["deploy"],
  },
  {
    id: "mediapipe",
    name: "MediaPipe",
    what: "Ready-made, fast models for faces, hands, body pose, objects and more, for Python, Android, iOS and the web.",
    who: "Google",
    license: "Apache 2.0",
    install: "pip install mediapipe",
    snippet: `import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
opts = vision.PoseLandmarkerOptions(base_options=python.BaseOptions(model_asset_path="pose_landmarker.task"))
result = vision.PoseLandmarker.create_from_options(opts).detect(mp.Image.create_from_file("person.jpg"))`,
    browser: false,
    tasks: ["face-pose", "edge"],
    stages: ["model", "deploy"],
  },
  {
    id: "tesseract",
    name: "Tesseract",
    what: "A long-standing OCR engine for printed text in more than 100 languages. pytesseract calls it from Python.",
    who: "Open source; it started at HP and was later developed at Google",
    license: "Apache 2.0",
    install: "apt install tesseract-ocr && pip install pytesseract",
    snippet: `import pytesseract
from PIL import Image
print(pytesseract.image_to_string(Image.open("receipt.png")))`,
    browser: false,
    tasks: ["ocr"],
    stages: ["model"],
  },
  {
    id: "easyocr",
    name: "EasyOCR",
    what: "Deep-learning OCR built on PyTorch: finds text in photos and reads it, for many languages.",
    who: "Jaided AI",
    license: "Apache 2.0",
    install: "pip install easyocr",
    snippet: `import easyocr
reader = easyocr.Reader(["en"])
for box, text, conf in reader.readtext("sign.jpg"):
    print(text, round(conf, 2))`,
    browser: false,
    tasks: ["ocr"],
    stages: ["model"],
  },
];
