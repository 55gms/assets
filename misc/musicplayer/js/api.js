import { buildTrackFilename, RATE_LIMIT_ERROR_MESSAGE } from './utils.js?v=1';

async function request(path, signal) {
    const response = await fetch('/api/music/' + path, { signal });
    if (!response.ok) {
        const { error } = await response.json().catch(() => ({}));
        const message = response.status === 429 ? RATE_LIMIT_ERROR_MESSAGE : error || 'Music request failed';
        throw Object.assign(new Error(message), { status: response.status });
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

const normalize = value => String(value || '').normalize('NFKC').trim().toLowerCase();

export class MusicAPI {
    async searchTracks(query, signal) {
        const { tracks } = await request('search?' + new URLSearchParams({ q: query }), signal);
        return { items: tracks.map(prepareTrack) };
    }

    async searchAlbums(query) {
        const { albums } = await request('search?' + new URLSearchParams({ q: query, type: 'albums' }));
        return { items: albums.map(prepareAlbum) };
    }

    async searchArtists(query) {
        const { artists } = await request('search?' + new URLSearchParams({ q: query, type: 'artists' }));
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
        if (typeof cover === 'string' && cover.startsWith('/api/music/artwork?url=')) {
            return new URL(cover, location.origin).href;
        }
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
        return request('lyrics?' + new URLSearchParams({ id }));
    }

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
            const response = await fetch(source.url, { signal });
            if (!response.ok) {
                if (!source.alternate && [403, 404, 410].includes(response.status)) continue;
                throw new Error('Audio download failed');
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
