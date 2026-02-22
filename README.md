# music-genre-lastfm-utils

Shared Last.fm tag lookup utilities for [music-genre-ator](https://github.com/alextea/music-genre-ator) and its [Bluesky bot](https://github.com/alextea/music-genre-bsky-bot).

## What it does

Given a genre string, fetches the top tracks from the Last.fm tag API. Tries the full genre name first, then falls back to a **sliding-window n-gram search** — trying multi-word substrings before individual words. This means tags like "hip hop" or "drum n' bass" are found as a pair rather than being split into meaningless single words.

For a 4-word genre like "golden age hip hop":
1. Try `"golden age hip hop"` (full phrase)
2. Try 3-grams: `"golden age hip"`, `"age hip hop"`
3. Try 2-grams: `"golden age"`, `"age hip"`, `"hip hop"` ← match found here
4. Try 1-grams: `"golden"`, `"age"`, `"hip"`, `"hop"` (skipped if enough tracks found)

Results from longer n-grams are ranked above results from shorter ones in the final list.

## Exports

```js
// Fetch top tracks for a single Last.fm tag
fetchTracksByTag(tag: string): Promise<Track[]>

// Fetch and rank tracks for a genre using n-gram search
getTracksForGenre(genre: string): Promise<Track[]>
```

Requires `LASTFM_API_KEY` to be set in the environment.

## Usage

```json
// package.json
"music-genre-lastfm-utils": "github:alextea/music-genre-lastfm-utils"
```

```js
// CommonJS
const { getTracksForGenre } = require('music-genre-lastfm-utils');

// ESM
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { getTracksForGenre } = require('music-genre-lastfm-utils');
```

## Updating

After pushing changes to this repo, pull the update in each consumer:

```sh
npm install music-genre-lastfm-utils
```

Then commit the updated `package-lock.json`.
