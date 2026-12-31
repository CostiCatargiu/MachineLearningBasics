import { asset } from "@/lib/site";
// Built-in photos for the live detector. Each is public domain or CC0, from Wikimedia Commons;
// public/models/yolox/SAMPLES.md has the same list.
export type SampleId = "street-bus" | "dog-walk" | "kitchen" | "sidewalk";

export type Sample = { id: SampleId; label: string; src: string; alt: string; author: string; licence: string; page: string };

export const SAMPLES: Sample[] = [
  {
    id: "street-bus",
    label: "Bus stop",
    src: asset("/models/yolox/samples/street-bus.jpg"),
    alt: "People waiting at a city bus stop in Brisbane as a bus arrives",
    author: "John Robert McPherson",
    licence: "CC0",
    page: "https://commons.wikimedia.org/wiki/File:Bus_and_Ferry_Travel_Day_with_Vision_Australia_Eagle_St_Brisbane_L1090549.jpg",
  },
  {
    id: "dog-walk",
    label: "Dog walk",
    src: asset("/models/yolox/samples/dog-walk.jpg"),
    alt: "A visitor walking a dog on a leash at a campground",
    author: "Olympic National Park (US National Park Service)",
    licence: "Public domain",
    page: "https://commons.wikimedia.org/wiki/File:Visitor_walking_happy_dog_leash_hoh_campground_camping_pets_d_archuleta_march_05_2015_(16751947833).jpg",
  },
  {
    id: "kitchen",
    label: "Kitchen",
    src: asset("/models/yolox/samples/kitchen.jpg"),
    alt: "An old kitchen with a stove, a refrigerator and a table set with cups",
    author: "National Park Service",
    licence: "Public domain",
    page: "https://commons.wikimedia.org/wiki/File:The_Kitchen_at_219_North_Delaware_Street,_a_Full_View_(8f3651ce-a596-4984-8b05-f50b20fd2d5d).jpg",
  },
  {
    id: "sidewalk",
    label: "Sidewalk",
    src: asset("/models/yolox/samples/sidewalk.jpg"),
    alt: "Pedestrians on a busy sidewalk of Eighth Avenue in New York City",
    author: "Wiki.cullin",
    licence: "CC0",
    page: "https://commons.wikimedia.org/wiki/File:Pedestrians_Walking_South_on_Eighth_Avenue_Near_West_31st_Street,_New_York_City.jpg",
  },
];

export const SAMPLE_BY_ID = Object.fromEntries(SAMPLES.map((s) => [s.id, s])) as Record<SampleId, Sample>;
