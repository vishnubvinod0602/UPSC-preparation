import fs from 'node:fs';
const source = fs.readFileSync(new URL('../backend/apps-script/Google_Apps_Script_Backend.gs', import.meta.url), 'utf8');
const required = [
  'function googleCalendarBatchManifest_(',
  'eventId:String(saved[3])',
  'manifest:manifest',
  'receipt.manifest.length!==Number(receipt.eventCount)',
  'String(entry.calendarId)!==expectedCalendarId',
  'String(row[3])!==String(entry.eventId)',
  'syncRows!==Number(progress.totalEvents)',
  'progress.verifiedCount!==Number(progress.totalEvents)',
  'No calendar events were deleted.'
];
for (const token of required) {
  if (!source.includes(token)) throw new Error(`Missing exact calendar manifest guard: ${token}`);
}
console.log('Exact calendar event manifest static checks passed.');
