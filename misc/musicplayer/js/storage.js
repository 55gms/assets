const safeParseJSON = (value, fallback) => {
    try {
        return value ? JSON.parse(value) : fallback;
    } catch (e) {
        return fallback;
    }
};

const generatePlaylistId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `pl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
};

const cloneTrack = (track) => {
    try {
        return JSON.parse(JSON.stringify(track));
    } catch (e) {
        return track;
    }
};

const normalizePlaylistName = (name) => {
    const trimmed = (name || '').trim();
    return trimmed || 'Untitled Playlist';
};

export const playlistManager = {
    STORAGE_KEY: 'monochrome-playlists',

    _getPlaylists() {
        return safeParseJSON(localStorage.getItem(this.STORAGE_KEY), []);
    },

    _savePlaylists(playlists) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(playlists));
    },

    _touchPlaylist(playlist) {
        playlist.updatedAt = Date.now();
        return playlist;
    },

    getAll() {
        return this._getPlaylists();
    },

    getPlaylist(id) {
        if (!id) return null;
        return this._getPlaylists().find(playlist => playlist.id === id) || null;
    },

    createPlaylist(name) {
        const playlists = this._getPlaylists();
        const now = Date.now();
        const newPlaylist = {
            id: generatePlaylistId(),
            name: normalizePlaylistName(name),
            createdAt: now,
            updatedAt: now,
            tracks: []
        };
        playlists.push(newPlaylist);
        this._savePlaylists(playlists);
        return newPlaylist;
    },

    renamePlaylist(id, name) {
        if (!id) return null;
        const playlists = this._getPlaylists();
        const playlist = playlists.find(p => p.id === id);
        if (!playlist) return null;
        playlist.name = normalizePlaylistName(name);
        this._touchPlaylist(playlist);
        this._savePlaylists(playlists);
        return playlist;
    },

    deletePlaylist(id) {
        if (!id) return false;
        const playlists = this._getPlaylists();
        const next = playlists.filter(p => p.id !== id);
        if (next.length === playlists.length) {
            return false;
        }
        this._savePlaylists(next);
        return true;
    },

    addTrack(playlistId, track) {
        if (!playlistId || !track) return null;
        const playlists = this._getPlaylists();
        const playlist = playlists.find(p => p.id === playlistId);
        if (!playlist) return null;
        const entry = {
            id: track.id,
            addedAt: Date.now(),
            track: cloneTrack(track)
        };
        playlist.tracks.push(entry);
        this._touchPlaylist(playlist);
        this._savePlaylists(playlists);
        return entry;
    },

    removeTrack(playlistId, trackIndex) {
        if (!playlistId) return false;
        const playlists = this._getPlaylists();
        const playlist = playlists.find(p => p.id === playlistId);
        if (!playlist) return false;
        if (typeof trackIndex === 'number') {
            if (trackIndex < 0 || trackIndex >= playlist.tracks.length) {
                return false;
            }
            playlist.tracks.splice(trackIndex, 1);
        } else if (trackIndex) {
            const idx = playlist.tracks.findIndex(entry => entry.id === trackIndex);
            if (idx === -1) return false;
            playlist.tracks.splice(idx, 1);
        } else {
            return false;
        }
        this._touchPlaylist(playlist);
        this._savePlaylists(playlists);
        return true;
    },

    moveTrack(playlistId, fromIndex, toIndex) {
        if (!playlistId) return false;
        const playlists = this._getPlaylists();
        const playlist = playlists.find(p => p.id === playlistId);
        if (!playlist) return false;
        if (fromIndex === toIndex) return true;
        if (
            typeof fromIndex !== 'number' || typeof toIndex !== 'number' ||
            fromIndex < 0 || fromIndex >= playlist.tracks.length ||
            toIndex < 0 || toIndex >= playlist.tracks.length
        ) {
            return false;
        }
        const [entry] = playlist.tracks.splice(fromIndex, 1);
        playlist.tracks.splice(toIndex, 0, entry);
        this._touchPlaylist(playlist);
        this._savePlaylists(playlists);
        return true;
    }
};

export const recentActivityManager = {
    STORAGE_KEY: 'monochrome-recent-activity',
    LIMIT: 10,
    
    _get() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            return data ? JSON.parse(data) : { artists: [], albums: [] };
        } catch (e) {
            return { artists: [], albums: [] };
        }
    },
    
    _save(data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    },
    
    getRecents() {
        return this._get();
    },
    
    _add(type, item) {
        const data = this._get();
        data[type] = data[type].filter(i => i.id !== item.id);
        data[type].unshift(item);
        data[type] = data[type].slice(0, this.LIMIT);
        this._save(data);
    },
    
    addArtist(artist) {
        this._add('artists', artist);
    },
    
    addAlbum(album) {
        this._add('albums', album);
    }
};

export const themeManager = {
    STORAGE_KEY: 'monochrome-theme',
    CUSTOM_THEME_KEY: 'monochrome-custom-theme',
    
    defaultThemes: {
        monochrome: {},
        dark: {},
        ocean: {},
        purple: {},
        forest: {}
    },
    
    getTheme() {
        try {
            return localStorage.getItem(this.STORAGE_KEY) || 'monochrome';
        } catch (e) {
            return 'monochrome';
        }
    },
    
    setTheme(theme) {
        localStorage.setItem(this.STORAGE_KEY, theme);
        document.documentElement.setAttribute('data-theme', theme);
    },
    
    getCustomTheme() {
        try {
            const stored = localStorage.getItem(this.CUSTOM_THEME_KEY);
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            return null;
        }
    },
    
    setCustomTheme(colors) {
        localStorage.setItem(this.CUSTOM_THEME_KEY, JSON.stringify(colors));
        this.applyCustomTheme(colors);
    },
    
    applyCustomTheme(colors) {
        const root = document.documentElement;
        for (const [key, value] of Object.entries(colors)) {
            root.style.setProperty(`--${key}`, value);
        }
    }
};

export const lastFMStorage = {
    STORAGE_KEY: 'lastfm-enabled',
    
    isEnabled() {
        try {
            return localStorage.getItem(this.STORAGE_KEY) === 'true';
        } catch (e) {
            return false;
        }
    },
    
    setEnabled(enabled) {
        localStorage.setItem(this.STORAGE_KEY, enabled ? 'true' : 'false');
    }
};

export const nowPlayingSettings = {
    STORAGE_KEY: 'now-playing-mode',
    
    getMode() {
        try {
            return localStorage.getItem(this.STORAGE_KEY) === 'cover' ? 'cover' : 'lyrics';
        } catch (e) {
            return 'lyrics';
        }
    },
    
    setMode(mode) {
        localStorage.setItem(this.STORAGE_KEY, mode);
    }
};

export const lyricsSettings = {
    DOWNLOAD_WITH_TRACKS: 'lyrics-download-with-tracks',
    
    shouldDownloadLyrics() {
        try {
            return localStorage.getItem(this.DOWNLOAD_WITH_TRACKS) === 'true';
        } catch (e) {
            return false;
        }
    },
    
    setDownloadLyrics(enabled) {
        localStorage.setItem(this.DOWNLOAD_WITH_TRACKS, enabled ? 'true' : 'false');
    }
};