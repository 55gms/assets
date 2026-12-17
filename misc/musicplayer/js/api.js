import { buildTrackFilename, RATE_LIMIT_ERROR_MESSAGE } from './utils.js?v=1';

// Music needs a 55GMS account. The session goes as a header too, because Bunny
// pull zones strip the cookie.
function sessionHeaders() {
    try {
        const session = localStorage.getItem('gms-session');
        return session ? { 'X-GMS-Session': session } : {};
    } catch {
        return {};
    }
}

function showSignIn() {
    if (document.getElementById('music-sign-in')) return;
    const next = location.pathname + location.search + location.hash;
    const overlay = document.createElement('div');
    overlay.id = 'music-sign-in';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText =
        'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;' +
        'background:rgba(0,0,0,.85);color:#fff;font:16px system-ui,sans-serif;text-align:center;padding:24px';
    const box = document.createElement('div');
    box.style.cssText = 'max-width:360px';
    const title = document.createElement('h2');
    title.textContent = 'Sign in to listen';
    title.style.cssText = 'margin:0 0 8px;font-size:22px';
    const text = document.createElement('p');
    text.textContent = 'Music is free with a 55GMS account.';
    text.style.cssText = 'margin:0 0 20px;opacity:.75';
    const link = document.createElement('a');
    link.href = '/login?next=' + encodeURIComponent(next);
    link.target = '_top';
    link.textContent = 'Sign in or create an account';
    link.style.cssText = 'display:inline-block;padding:10px 18px;border-radius:8px;background:#fff;color:#000;text-decoration:none;font-weight:600';
    box.append(title, text, link);
    overlay.append(box);
    document.body.append(overlay);
}

function parseRetryAfter(header) {
    if (!header) return null;
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
    const when = Date.parse(header);
    if (!Number.isNaN(when)) return Math.max(1, Math.ceil((when - Date.now()) / 1000));
    return null;
}

async function request(path, signal) {
    const response = await fetch('/api/music/' + path, {
        signal,
        credentials: 'same-origin',
        headers: sessionHeaders()
    });
    const renewed = response.headers.get('X-GMS-Session');
    if (renewed) {
        try {
            localStorage.setItem('gms-session', renewed);
        } catch {}
    }
    if (response.status === 401) showSignIn();
    if (!response.ok) {
        const { error } = await response.json().catch(() => ({}));
        const message = response.status === 429 ? RATE_LIMIT_ERROR_MESSAGE : error || 'Music request failed';
        const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
        throw Object.assign(new Error(message), { status: response.status, retryAfter });
    }
    return response.json();
}

// Keep the nested artist and album records used by the queue and saved playlists.
function prepareTrack(song, index) {
    return {
        id: song.id,
        title: song.title,
        artist: song.artists[0] || { id: song.artistId, name: song.artist },
        artists: song.artists,
        album: { id: song.albumId, title: song.album, cover: song.cover, art: song.art },
        duration: song.duration,
        trackNumber: index + 1,
        explicit: song.explicit
    };
}

function prepareAlbum(album) {
    return { ...album, artist: { name: album.artist, id: album.artistId } };
}

// The key cover art URLs carry (?k=). It lasts an hour and is renewed when
// 20 minutes are left, so images keep loading in a long session.
// Covers are /api/music/artwork/<base64url of the image URL>: Bunny caches by
// path and ignores the query string, so a cover named in ?url= came back as
// whatever cover it cached first. Saved playlists still hold that old form.
const ARTWORK_PATH = '/api/music/artwork/';
const OLD_ARTWORK_PREFIX = '/api/music/artwork?url=';
const RENEW_BEFORE = 20 * 60 * 1000;
let artKey = null;
let artKeyRequest = null;
let renewTimer = null;

function renewArtKey() {
    artKeyRequest ||= request('key')
        .then(({ key, expires }) => {
            artKey = { key, expires };
            clearTimeout(renewTimer);
            renewTimer = setTimeout(renewArtKey, Math.max(60_000, expires - Date.now() - RENEW_BEFORE));
            return artKey;
        })
        .catch(() => {
            clearTimeout(renewTimer);
            renewTimer = setTimeout(renewArtKey, 60_000);
            return null;
        })
        .finally(() => {
            artKeyRequest = null;
        });
    return artKeyRequest;
}

function base64Url(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// The path form of a cover, from either form, without a key.
function coverPath(cover) {
    if (typeof cover !== 'string') return null;
    if (cover.startsWith(ARTWORK_PATH)) return cover.split('?')[0];
    if (!cover.startsWith(OLD_ARTWORK_PREFIX)) return null;
    const source = new URL(cover, location.origin).searchParams.get('url');
    return source ? ARTWORK_PATH + base64Url(source) : null;
}

function keyedCover(cover) {
    const url = new URL(cover, location.origin);
    url.search = '';
    if (artKey) url.searchParams.set('k', artKey.key);
    return url.href;
}

// An image that failed with a missing or old key (a lazy image scrolled into
// view after its key ran out) gets one retry with a fresh key.
document.addEventListener(
    'error',
    async event => {
        const img = event.target;
        if (!(img instanceof HTMLImageElement) || !img.src) return;
        const url = new URL(img.src, location.origin);
        if (url.origin !== location.origin || !url.pathname.startsWith(ARTWORK_PATH)) return;
        // Once per cover, also for an element that shows another later.
        const cover = url.pathname;
        if (img.dataset.musicRetried === cover) return;
        img.dataset.musicRetried = cover;
        if (!artKey || url.searchParams.get('k') === artKey.key || artKey.expires - Date.now() < RENEW_BEFORE) {
            await renewArtKey();
        }
        if (artKey) img.src = keyedCover(url.pathname);
    },
    true
);

// Tab woke from sleep with timers paused: renew a key that ran out meanwhile.
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && artKey && artKey.expires - Date.now() < RENEW_BEFORE) {
        renewArtKey();
    }
});

// Search terms go in the path for the same reason as covers: Bunny ignores the
// query string, so every search on a Bunny hostname got the first one cached.
// base64url keeps a / or ? in the terms from changing the path.
function searchPath(type, query) {
    return `search/${type}/${base64Url(String(query).trim().slice(0, 200))}`;
}

const normalize = value => String(value || '').normalize('NFKC').trim().toLowerCase();

export class MusicAPI {
    constructor() {
        this.ready = renewArtKey();
    }

    async searchTracks(query, signal) {
        const { tracks } = await request(searchPath('songs', query), signal);
        return { items: tracks.map(prepareTrack) };
    }

    async searchAlbums(query) {
        const { albums } = await request(searchPath('albums', query));
        return { items: albums.map(prepareAlbum) };
    }

    async searchArtists(query) {
        const { artists } = await request(searchPath('artists', query));
        return { items: artists };
    }

    async chart() {
        const { tracks } = await request('chart');
        return tracks.map(prepareTrack);
    }

    async getAlbum(id) {
        const { album, tracks } = await request('albums/' + encodeURIComponent(id));
        return { album: prepareAlbum(album), tracks: tracks.map(prepareTrack) };
    }

    async getArtist(id) {
        const { artist, popular, albums } = await request('artists/' + encodeURIComponent(id));
        return { ...artist, tracks: popular.map(prepareTrack), albums: albums.map(prepareAlbum) };
    }

    getCoverUrl(cover) {
        const path = coverPath(cover);
        if (path) return keyedCover(path);
        return new URL('../assets/appicon.png', import.meta.url).href;
    }

    // Resolve old numeric TIDAL IDs on demand without rewriting saved playlists.
    async resolveTrack(track, signal) {
        if (typeof track.id === 'string' && /^[\w-]{11}$/.test(track.id)) return track;
        const artist = track.artist?.name || track.artists?.[0]?.name;
        const { items } = await this.searchTracks(`${track.title} ${artist || ''}`, signal);
        const match = items.find(item =>
            normalize(item.title) === normalize(track.title) &&
            item.artists.some(a => normalize(a.name) === normalize(artist)) &&
            (!track.duration || Math.abs(item.duration - track.duration) <= 8)
        );
        if (!match) throw new Error('No matching recording found. Try searching for this song.');
        return match;
    }

    async getLyrics(track) {
        const { id } = await this.resolveTrack(track);
        return request('lyrics/' + encodeURIComponent(id));
    }

    // attempt: 'initial' or 'renew' (a new ticket for the same audio, after
    // the last one expired), 'fresh' (look the song up again) or 'alternate'.
    async source(id, quality, attempt, signal) {
        const params = new URLSearchParams({ quality });
        if (attempt === 'fresh') params.set('fresh', '1');
        if (attempt === 'alternate') {
            const other = await request(`alternate/${id}?${params}`, signal);
            return { ...other.source, alternate: true };
        }
        try {
            return await request(`source/${id}?${params}`, signal);
        } catch (error) {
            if (error.status !== 403) throw error;
            return this.source(id, quality, 'alternate', signal);
        }
    }

    async downloadBlob(track, quality, { signal, onProgress } = {}) {
        const { id } = await this.resolveTrack(track, signal);
        for (const attempt of ['initial', 'fresh', 'alternate']) {
            const source = await this.source(id, quality, attempt, signal);
            const response = await fetch(source.url, { signal, credentials: 'same-origin' });
            if (!response.ok) {
                if (!source.alternate && [403, 404, 410].includes(response.status)) continue;
                const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
                const message = response.status === 429 ? RATE_LIMIT_ERROR_MESSAGE : 'Audio download failed';
                throw Object.assign(new Error(message), { status: response.status, retryAfter });
            }
            if (!response.body || !onProgress) return response.blob();

            const reader = response.body.getReader();
            const chunks = [];
            const totalBytes = Number(response.headers.get('Content-Length'));
            let receivedBytes = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                receivedBytes += value.byteLength;
                onProgress({ stage: 'downloading', receivedBytes, totalBytes });
            }
            return new Blob(chunks, { type: source.mime });
        }
        throw new Error('Audio download failed');
    }

    async downloadTrack(track, quality, options) {
        const blob = await this.downloadBlob(track, quality, options);
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = buildTrackFilename(track, blob.type);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
}
