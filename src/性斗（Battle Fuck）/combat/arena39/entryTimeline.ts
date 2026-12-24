export type Entrance = 'manual' | 'dock' | 'choice_e';
export type IntroBeat = 'matchup' | 'signal' | 'flight' | 'versus' | 'release';

// Each time is measured from the same clock as the paused combat session.
export function entryTimeline(origin: Entrance, reduced: boolean, note = '', phone = false) {
  const matchup = origin === 'manual';
  const cinematic = !phone && !reduced;
  const flight = reduced ? 0 : matchup ? 1200 : origin === 'dock' ? 610 : 535;
  const versus = flight + (reduced ? 0 : 1750);
  const reading = note ? Math.min(1450, 280 + Array.from(note).length * 22) : 0;
  const release = versus + (reduced ? 670 : cinematic ? 1840 : 1340) + reading;
  const end = release + (reduced ? 0 : cinematic ? 1140 : 410);
  return { matchup, cinematic, flight, versus, release, end };
}

export type EntryTimeline = ReturnType<typeof entryTimeline>;

export function openingBeat(elapsed: number, plan: EntryTimeline): IntroBeat {
  if (elapsed < plan.flight) return plan.matchup ? 'matchup' : 'signal';
  if (elapsed < plan.versus) return 'flight';
  if (elapsed < plan.release) return 'versus';
  return 'release';
}
