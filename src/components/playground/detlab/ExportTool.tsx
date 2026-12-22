"use client";

import { enclosingBox, obbLabelLine, yoloLabelLine } from "@/lib/rotated";
import { SCENE_H, SCENE_W } from "./scenes";
import type { Scene } from "./scenes";
import { Guide } from "./ui";
import { CopyBlock } from "./CopyBlock";

const SNIPPET = `# Runs in Google Colab (or after pip install ultralytics); not run on this page.
from ultralytics import YOLO

model = YOLO("yolo26n-obb.pt")  # pretrained on DOTAv1
results = model("https://ultralytics.com/images/boats.jpg")

for result in results:
    obb = result.obb
    print(obb.xywhr)      # center x, center y, width, height, angle in radians
    print(obb.xyxyxyxy)   # shape (N, 4, 2): the four corners of each box
    for cls, conf in zip(obb.cls, obb.conf):
        print(result.names[cls.item()], round(conf.item(), 2))
`;

export function ExportTool({ scene }: { scene: Scene }) {
  const yolo = scene.objects.map((o) => yoloLabelLine(scene.classIds[o.cls], enclosingBox(o.box), SCENE_W, SCENE_H)).join("\n");
  const obb = scene.objects.map((o) => obbLabelLine(scene.classIds[o.cls], o.box, SCENE_W, SCENE_H)).join("\n");
  const file = `${scene.id}.txt`;
  return (
    <div className="flex flex-col gap-3" data-tool="export">
      <Guide
        question="How are these boxes written down to train a YOLO model? One text file per image, one line per object."
        lessons={["oriented-object-detection", "small-object-detection"]}
        steps={[
          {
            text: (
              <>
                <b>YOLO</b> (upright boxes): <code className="font-mono text-xs">class cx cy w h</code>, the center and size divided by the image size, so every number is between 0 and 1.
              </>
            ),
          },
          {
            text: (
              <>
                <b>YOLO-OBB</b> (rotated boxes): <code className="font-mono text-xs">class x1 y1 ... x4 y4</code>, the 4 corners in order around the box, also between 0 and 1.
              </>
            ),
          },
          {
            text: (
              <>
                Copy a file, or the Python snippet at the bottom to run a real YOLO-OBB model in Google Colab. Change the scene above to get its labels.
              </>
            ),
          },
        ]}
      />
      <div className="grid gap-3 lg:grid-cols-2">
        <CopyBlock title={`YOLO labels: labels/${file} (class cx cy w h)`} text={yolo} data="yolo-file" maxH="max-h-60" />
        <CopyBlock title={`YOLO-OBB labels: labels/${file} (class x1 y1 x2 y2 x3 y3 x4 y4)`} text={obb} data="obb-file" maxH="max-h-60" />
      </div>
      <p className="text-xs text-foreground/65">
        {scene.objects.length} objects, image size {SCENE_W} × {SCENE_H}. {scene.classNote} The values come from this drawn scene and serve as an example. On real aerial images many objects are only a
        few pixels wide; tiling and a larger input size help, as the lesson on small objects explains.
      </p>
      <CopyBlock title="Run a real YOLO26 OBB model (Python, Ultralytics, in Google Colab)" text={SNIPPET} data="snippet" maxH="max-h-80" />
      <p className="text-xs text-foreground/65">
        CLI: <code className="break-all font-mono">yolo obb predict model=yolo26n-obb.pt source=&apos;https://ultralytics.com/images/boats.jpg&apos;</code>. DOTAv1 images and annotations are for academic use
        only; the YOLO OBB code and models are under AGPL-3.0 or the Ultralytics Enterprise License.
      </p>
    </div>
  );
}
