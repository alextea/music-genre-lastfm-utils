const LASTFM_API_URL = 'https://ws.audioscrobbler.com/2.0/';

/**
 * Fetch top tracks for a single tag from Last.fm
 * @param {string} tag - Tag to search for
 * @returns {Promise<Array>} Array of track objects
 */
async function fetchTracksByTag(tag) {
  const apiKey = process.env.LASTFM_API_KEY;
  if (!apiKey) return [];

  const encodedTag = encodeURIComponent(tag.toLowerCase());
  const url = `${LASTFM_API_URL}?method=tag.gettoptracks&tag=${encodedTag}&limit=10&api_key=${apiKey}&format=json`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Last.fm API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      console.warn(`Last.fm API error for tag "${tag}": ${data.message}`);
      return [];
    }

    const tracks = data.tracks?.track || [];
    return Array.isArray(tracks) ? tracks : (tracks ? [tracks] : []);
  } catch (error) {
    console.error(`Error fetching tracks for tag "${tag}":`, error.message);
    return [];
  }
}

/**
 * Generate all consecutive n-word substrings from a word array
 * @param {string[]} words
 * @param {number} n - substring length
 * @returns {string[]}
 */
function generateNgrams(words, n) {
  const ngrams = [];
  for (let i = 0; i <= words.length - n; i++) {
    ngrams.push(words.slice(i, i + n).join(' '));
  }
  return ngrams;
}

function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Fetch top tracks for a given genre from Last.fm.
 * Tries the full phrase first, then falls back to a sliding-window n-gram
 * search (longest substrings first) so that multi-word tags like "hip hop"
 * or "drum n' bass" are tried before individual words.
 * @param {string} genre - Genre name to search for
 * @returns {Promise<Array>} Array of track objects
 */
async function getTracksForGenre(genre) {
  if (!process.env.LASTFM_API_KEY) {
    console.warn('LASTFM_API_KEY not configured');
    return [];
  }

  // 1. Try full genre name first
  console.log(`Searching Last.fm for full genre: "${genre}"`);
  const fullTracks = await fetchTracksByTag(genre);
  if (fullTracks.length > 0) {
    console.log(`Found ${fullTracks.length} tracks for full genre`);
    return fullTracks;
  }

  // 2. Sliding-window n-gram fallback
  console.log('No results for full genre, trying n-gram search...');
  const words = genre.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  if (words.length <= 1) return [];

  const trackMap = new Map(); // key → { track, ngramLength }

  for (let n = words.length - 1; n >= 1; n--) {
    const phrases = generateNgrams(words, n);
    for (const phrase of phrases) {
      console.log(`Fetching tracks for tag: "${phrase}"`);
      const phraseTracks = await fetchTracksByTag(phrase);
      if (phraseTracks.length > 0) {
        console.log(`Found ${phraseTracks.length} tracks for tag: "${phrase}"`);
      }
      phraseTracks.forEach(track => {
        const key = `${track.artist.name}|${track.name}`.toLowerCase();
        if (!trackMap.has(key)) trackMap.set(key, { track, ngramLength: n });
      });
    }
    if (trackMap.size >= 5) {
      console.log(`Found ${trackMap.size} tracks, stopping n-gram search early`);
      break;
    }
  }

  // Group tracks by n-gram length, shuffle within each group, then sort
  // groups longest-first so multi-word matches appear before single-word ones
  const groups = new Map();
  for (const { track, ngramLength } of trackMap.values()) {
    if (!groups.has(ngramLength)) groups.set(ngramLength, []);
    groups.get(ngramLength).push(track);
  }

  const combined = [...groups.keys()]
    .sort((a, b) => b - a)
    .flatMap(n => shuffleArray(groups.get(n)))
    .slice(0, 10);

  console.log(`Combined total: ${combined.length} unique tracks from n-gram search`);
  return combined;
}

module.exports = { fetchTracksByTag, getTracksForGenre };
