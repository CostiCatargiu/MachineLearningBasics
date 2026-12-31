import { basics } from "./basics";
import { classic } from "./classic";
import { classify, detectionTools } from "./classify";
import { data } from "./data";
import { detection } from "./detection";
import { generative } from "./generative";
import { images } from "./images";
import { language } from "./language";
import { fromLessons } from "./lessons";
import { neural } from "./neural";
import { yolo } from "./yolo";
import { topics, type Example } from "./types";

const all = [...fromLessons, ...basics, ...classic, ...classify, ...neural, ...images, ...detection, ...detectionTools, ...yolo, ...language, ...generative, ...data];

/** Every example, in topic order. */
export const examples: Example[] = topics.flatMap((t) => all.filter((e) => e.topic === t.id));
