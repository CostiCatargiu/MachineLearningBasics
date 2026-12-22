/** Pixel counts and scores of a predicted mask against the true mask (both 0/1 arrays of the same length). */
export function maskScores(pred: ArrayLike<number>, gt: ArrayLike<number>) {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  for (let i = 0; i < gt.length; i++) {
    const p = pred[i] > 0;
    const g = gt[i] > 0;
    if (p && g) tp++;
    else if (p) fp++;
    else if (g) fn++;
    else tn++;
  }
  const union = tp + fp + fn;
  const iou = union === 0 ? 1 : tp / union;
  const dice = union === 0 ? 1 : (2 * tp) / (2 * tp + fp + fn);
  const accuracy = (tp + tn) / gt.length;
  return { tp, fp, fn, tn, iou, dice, accuracy };
}
