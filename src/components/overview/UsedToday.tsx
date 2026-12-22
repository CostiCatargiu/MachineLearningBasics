import Link from "next/link";
import { SectionHeading } from "@/components/home/SectionHeading";
import { COLORS, lessonLink } from "./data";

type Access = "Open weights" | "Via API" | "Open weights and API";
type Item = { name: string; by?: string; text: string; goodFor: string; tags?: string[]; access?: Access; lesson?: string };
type Group = { id: string; title: string; color: string; text: string; items: Item[] };

const groups: Group[] = [
  {
    id: "vision",
    title: "Vision backbones and detectors",
    color: COLORS.amber,
    text: "Networks that turn pixels into features, and detectors that find objects with them.",
    items: [
      { name: "ResNet", text: "Skip connections make very deep CNNs trainable.", goodFor: "A default backbone for classification", tags: ["CNN", "2015"], lesson: "cnn-architectures" },
      { name: "Vision Transformer", by: "ViT", text: "Cuts an image into patches and treats them like words.", goodFor: "Image classification with lots of data", tags: ["Transformer", "2020"], lesson: "attention" },
      { name: "YOLO family", text: "One-stage detectors that predict all boxes in a single pass.", goodFor: "Real-time detection on video", tags: ["One-stage", "2016"], lesson: "one-stage-detectors" },
      { name: "Mask R-CNN", by: "Detectron2", text: "Two-stage detector that adds a pixel mask for each object.", goodFor: "Boxes and outlines of each object", tags: ["Two-stage", "2017"], lesson: "two-stage-detectors" },
      { name: "DETR-style detectors", text: "A transformer predicts a set of boxes directly.", goodFor: "Detection without anchors or NMS", tags: ["Transformer", "2020"], lesson: "one-stage-detectors" },
    ],
  },
  {
    id: "llm",
    title: "Language model families",
    color: COLORS.green,
    text: "Large transformers trained on text, then tuned to follow instructions. Open weights means anyone can download and run the model.",
    items: [
      { name: "GPT", by: "OpenAI", text: "The models behind ChatGPT, which launched in 2022.", goodFor: "Chat, writing and code", access: "Via API", lesson: "how-llms-are-trained" },
      { name: "Claude", by: "Anthropic", text: "Assistant models, used for writing, analysis and code.", goodFor: "Long documents and code", access: "Via API", lesson: "how-llms-generate" },
      { name: "Gemini", by: "Google", text: "Multimodal models that read text, images and more.", goodFor: "Mixed text and image tasks", access: "Via API", lesson: "how-llms-generate" },
      { name: "Llama", by: "Meta", text: "A family of models in several sizes.", goodFor: "Running a model on your own hardware", access: "Open weights", lesson: "how-llms-are-trained" },
      { name: "Mistral", by: "Mistral AI", text: "A French company with open and commercial models.", goodFor: "Small, efficient models", access: "Open weights and API", lesson: "how-llms-generate" },
      { name: "Qwen", by: "Alibaba", text: "A large family in many sizes, including code models.", goodFor: "Many languages, local use", access: "Open weights", lesson: "how-llms-generate" },
      { name: "DeepSeek", by: "DeepSeek", text: "A Chinese lab with large open models.", goodFor: "Reasoning and code", access: "Open weights", lesson: "how-llms-are-trained" },
    ],
  },
  {
    id: "tools",
    title: "Tools",
    color: COLORS.blue,
    text: "Free Python libraries that most projects are built on.",
    items: [
      { name: "PyTorch", text: "The most used deep learning framework in research.", goodFor: "Building and training networks", tags: ["Framework"], lesson: "deep-learning-frameworks" },
      { name: "TensorFlow and Keras", by: "Google", text: "Training and serving networks, with a simple layer API.", goodFor: "Quick models and deployment", tags: ["Framework"], lesson: "deep-learning-frameworks" },
      { name: "Hugging Face Transformers", text: "Pretrained transformer models loaded in a few lines.", goodFor: "Using a ready-made model", tags: ["Model library"], lesson: "computer-vision-libraries" },
      { name: "OpenCV", text: "The standard library for reading and transforming images.", goodFor: "Image and video processing", tags: ["Images"], lesson: "opencv-image-processing" },
      { name: "scikit-learn", text: "Classic machine learning with one fit and predict interface.", goodFor: "Tabular data and baselines", tags: ["Classic ML"], lesson: "python-ml-toolbox" },
    ],
  },
];

const accessStyle: Record<Access, string> = {
  "Open weights": COLORS.green,
  "Via API": COLORS.slate,
  "Open weights and API": COLORS.cyan,
};

export function UsedToday() {
  return (
    <section id="today" aria-labelledby="used-today" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Today"
          id="used-today"
          title="What people use today"
          text="The names you will meet most often, in no particular order: what each one is, what it is good for, and where the course explains it."
        />
        <p className="rounded-full border border-border bg-panel/60 px-3.5 py-1.5 text-xs text-foreground/70">As of 2026. The field changes fast.</p>
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`group-${g.id}`} className="flex min-w-0 flex-col rounded-2xl border border-border bg-panel/50 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: g.color, boxShadow: `0 0 10px ${g.color}` }} aria-hidden />
              <h3 id={`group-${g.id}`} className="text-lg font-semibold">
                {g.title}
              </h3>
            </div>
            <p className="mt-1 text-sm text-foreground/65">{g.text}</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {g.items.map((it) => {
                const l = lessonLink(it.lesson);
                return (
                  <li key={it.name} className="flex flex-col rounded-xl border border-border bg-inset px-3.5 py-3">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold">{it.name}</span>
                      {it.by && <span className="text-xs text-foreground/55">{it.by}</span>}
                    </p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Tags">
                      {it.access && (
                        <li
                          className="rounded-full border px-2 py-px text-[11px] font-semibold"
                          style={{ borderColor: `${accessStyle[it.access]}88`, color: accessStyle[it.access], background: `${accessStyle[it.access]}14` }}
                        >
                          {it.access}
                        </li>
                      )}
                      {it.tags?.map((t) => (
                        <li key={t} className="rounded-full bg-soft px-2 py-px text-[11px] font-medium text-foreground/70">
                          {t}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1.5 text-sm leading-snug text-foreground/70">{it.text}</p>
                    <p className="mt-1 text-sm leading-snug">
                      <span className="font-semibold" style={{ color: g.color }}>
                        Good for:
                      </span>{" "}
                      <span className="text-foreground/80">{it.goodFor}</span>
                    </p>
                    {l && (
                      <Link href={l.href} className="mt-auto pt-2 text-xs font-medium text-accent-2 hover:underline">
                        Lesson {l.week}: {l.title}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
