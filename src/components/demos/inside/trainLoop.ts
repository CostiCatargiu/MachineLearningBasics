// The training loop of the live demo. It runs in train.worker.ts, or in small slices on the page if a worker cannot start.
import { LiveNet, SIDE, score } from "./liveNet";
import type { Assign, Losses } from "./liveNet";
import { greyScene } from "./shapes";
import { seeded } from "../ui-random";

export const MAX_STEPS = 1200;
export type Snapshot = { step: number; losses: Losses; w: Float32Array[]; b: Float32Array[]; test: { found: number; total: number; wrong: number } | null };

/** The same 40 test pictures every time; the network never trains on them. */
export const testSet = () => {
  const r = seeded(9001);
  return Array.from({ length: 40 }, () => greyScene(r, SIDE));
};

/** One training run. work(n) does n steps and returns what the page shows. */
export function training(seed: number, how: Assign) {
  const net = new LiveNet(seeded(seed));
  const r = seeded(seed + 5000);
  const tests = testSet();
  return {
    work(n: number): Snapshot {
      const sum = { obj: 0, cls: 0, box: 0 };
      let k = 0;
      for (; k < n && net.steps < MAX_STEPS; k++) {
        const l = net.step(r, how);
        sum.obj += l.obj;
        sum.cls += l.cls;
        sum.box += l.box;
      }
      k = Math.max(1, k);
      return {
        step: net.steps,
        losses: { obj: sum.obj / k, cls: sum.cls / k, box: sum.box / k },
        w: net.w.map((a) => a.slice()),
        b: net.b.map((a) => a.slice()),
        test: net.steps % 40 === 0 ? score(net, tests) : null,
      };
    },
  };
}
