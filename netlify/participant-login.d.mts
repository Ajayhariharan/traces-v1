export function loginParticipant(
  input: { participantId?: string; dob?: string; secret?: string },
  env: Record<string, string | undefined>
): Promise<{ status: number; body: Record<string, unknown> }>;
