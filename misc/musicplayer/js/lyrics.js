import { getTrackTitle, getTrackArtists, sanitizeForFilename } from './utils.js?v=1';

export class LyricsManager {
    constructor(api) {
        this.api = api;
        this.currentLyrics = null;
    }

    async fetchLyrics(track) {
        try {
            const { lyrics } = await this.api.getLyrics(track);
            return lyrics || null;
        } catch (error) {
            console.error('Failed to fetch lyrics:', error);
            return null;
        }
    }

    downloadLyrics(lyrics, track) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([lyrics], { type: 'text/plain' }));
        link.download = sanitizeForFilename(`${getTrackArtists(track)} - ${getTrackTitle(track)}`) + '.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
}

export function createLyricsPanel() {
    const panel = document.createElement('div');
    panel.id = 'lyrics-panel';
    panel.className = 'lyrics-panel hidden';
    panel.innerHTML = `
        <div class="lyrics-header">
            <h3>Lyrics</h3>
            <div class="lyrics-controls">
                <button id="download-lyrics-btn" class="btn-icon" title="Download lyrics">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                </button>
                <button id="close-lyrics-btn" class="btn-icon" title="Close">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        </div>
        <div class="lyrics-content">
            <div class="lyrics-loading">Loading lyrics...</div>
        </div>
    `;
    document.body.appendChild(panel);
    return panel;
}
