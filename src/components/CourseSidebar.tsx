import { lessons, modules } from "@/content/lessons";
import { courseOutline } from "@/lib/lessonOutline";
import { CourseNav } from "./CourseNav";

/** Module, lesson and section outline for the left side of a lesson page and the mobile menu. */
export function CourseSidebar({ current }: { current?: string }) {
  return <CourseNav key={current ?? ""} modules={modules} lessons={lessons} outline={courseOutline()} current={current} />;
}
