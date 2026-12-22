import { basics } from "./basics";
import { classic } from "./classic";
import { data } from "./data";
import { detection } from "./detection";
import { images } from "./images";
import { language } from "./language";
import { fromLessons } from "./lessons";
import { neural } from "./neural";
import { topics, type Example } from "./types";

const all = [...fromLessons, ...basics, ...classic, ...neural, ...images, ...detection, ...language, ...data];

/** Every example, in topic order. */
export const examples: Example[] = topics.flatMap((t) => all.filter((e) => e.topic === t.id));
