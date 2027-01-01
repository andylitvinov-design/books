// Accept explicit ISO instants (including PostgreSQL offsets and fractions).
// Date.parse alone normalizes impossible calendar dates and uses host local
// time when the offset is missing; neither is safe for retry eligibility.
const isoInstant = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.(\d{1,6}))?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
export const commanderInstant = v => {
  const match=typeof v==='string'&&isoInstant.exec(v);
  if(!match||match[0]!==v)return null;
  const calendarDay=Date.parse(match[1]+'T00:00:00Z');
  if(!Number.isFinite(calendarDay)||new Date(calendarDay).toISOString().slice(0,10)!==match[1])return null;
  const millis=Date.parse(v);
  return Number.isFinite(millis)?BigInt(millis)*1000n+BigInt((match[2]??'').padEnd(6,'0').slice(3)):null;
};

// Both the advisory preview and F2 select the newest eligible task after priority and impact.
export const compareCommanderNewest = (a,b) => a>b?-1:a<b?1:0;
