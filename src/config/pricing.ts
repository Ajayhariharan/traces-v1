export const REGISTRATION_FEE = 531;
export const BASE_FEE_PAISE = REGISTRATION_FEE * 100;
export const INCLUDED_EVENTS = 23;
export const MAX_EVENTS_PER_PARTICIPANT = 23;
export const REGISTRATION_FEE_DISPLAY = `₹${REGISTRATION_FEE} ONLY`;

export function buildFeeShortLine(gstInclusive = false): string {
  const suffix = gstInclusive ? " (inclusive of GST)" : "";
  return `₹${REGISTRATION_FEE} ONLY${suffix} · All events included.`;
}

export function buildFeeFaqAnswer(gstInclusive = false): string {
  const gstNote = gstInclusive ? " (inclusive of GST)" : "";
  return `Registration is a flat ₹${REGISTRATION_FEE} ONLY${gstNote}, covering all competitions per participant. Pay once online before the published deadline.`;
}
