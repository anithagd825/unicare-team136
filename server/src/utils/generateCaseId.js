import Counter from '../models/Counter.js';

/**
 * Atomically generates a sequential UniCare Case ID like UC-2026-0001.
 */
export async function generateCaseId() {
  const year = new Date().getFullYear();
  const counterId = `case_${year}`;

  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const paddedSeq = String(counter.seq).padStart(4, '0');
  return `UC-${year}-${paddedSeq}`;
}
