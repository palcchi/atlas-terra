export const apps = ['Terra', 'Camera', 'Music', 'Album', 'Videos', 'Games', 'Network'];

export function appIndex(position) {
  return ((Math.round(position) % apps.length) + apps.length) % apps.length;
}

export function wheelRotation(position) {
  return (position - 1) * Math.PI / 7;
}

export function reelOffset(position, index) {
  const half = apps.length / 2;
  return ((position - index + half) % apps.length + apps.length) % apps.length - half;
}

export function commandIntent(transcript) {
  const text = transcript.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().replace(/\s+/g, ' ');
  if (/^(play|resume|play music|play song|play a song|putar lagu|muter lagu|mainkan lagu|lanjut|lanjutkan lagu|lanjutkan musik|putar musik)$/.test(text)) return 'play';
  if (/^(pause|stop|pause music|stop music|jeda|berhenti|jeda lagu|jeda musik|hentikan lagu)$/.test(text)) return 'pause';
  if (/^(music|open music|buka musik)$/.test(text)) return 'music';
  return null;
}
