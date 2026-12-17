import { REPEAT_MODE, formatTime, getTrackArtists, getTrackTitle } from './utils.js?v=1';

export class Player {
    constructor(audioElement, api, quality = 'normal') {
        this.audio = audioElement;
        this.api = api;
        this.quality = quality;
        this.queue = [];
        this.shuffledQueue = [];
        this.originalQueueBeforeShuffle = [];
        this.currentQueueIndex = -1;
        this.shuffleActive = false;
        this.repeatMode = REPEAT_MODE.OFF;
        this.playback = null;
        this.currentTrack = null;

        this.setupMediaSession();
    }

    setupMediaSession() {
        if (!('mediaSession' in navigator)) return;

        navigator.mediaSession.setActionHandler('play', () => {
            this.audio.play().catch(console.error);
        });

        navigator.mediaSession.setActionHandler('pause', () => {
            this.audio.pause();
        });

        navigator.mediaSession.setActionHandler('previoustrack', () => {
            this.playPrev();
        });

        navigator.mediaSession.setActionHandler('nexttrack', () => {
            this.playNext();
        });

        navigator.mediaSession.setActionHandler('seekbackward', (details) => {
            const skipTime = details.seekOffset || 10;
            this.seekBackward(skipTime);
        });

        navigator.mediaSession.setActionHandler('seekforward', (details) => {
            const skipTime = details.seekOffset || 10;
            this.seekForward(skipTime);
        });

        navigator.mediaSession.setActionHandler('seekto', (details) => {
            if (details.seekTime !== undefined) {
                this.audio.currentTime = Math.max(0, details.seekTime);
                this.updateMediaSessionPositionState();
            }
        });

        navigator.mediaSession.setActionHandler('stop', () => {
            this.audio.pause();
            this.audio.currentTime = 0;
            this.updateMediaSessionPlaybackState();
        });
    }

    setQuality(quality) {
        this.quality = quality;
    }

    stopPlayback() {
        this.playback?.abort();
        this.audio.onerror = null;
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
        document.getElementById('lyrics-panel')?.classList.add('hidden');
    }

    async playTrackFromQueue() {
        const track = this.getCurrentQueue()[this.currentQueueIndex];
        if (!track) return;

        this.stopPlayback();
        this.playback = new AbortController();
        const { signal } = this.playback;
        this.currentTrack = track;
        document.getElementById('progress-fill').style.width = '0%';
        document.getElementById('current-time').textContent = '0:00';
        document.getElementById('total-duration').textContent = formatTime(track.duration);
        this.updatePlayingTrackIndicator();
        this.showTrack(track);

        try {
            const song = await this.api.resolveTrack(track, signal);
            if (signal.aborted) return;
            this.currentTrack = song;
            if (song !== track) this.showTrack(song);
            await this.playSource(song, this.quality, signal);
        } catch (error) {
            if (!signal.aborted) this.showError(error);
        }
    }

    showTrack(track) {
        const bar = document.querySelector('.now-playing-bar');
        bar.querySelector('.cover').src = this.api.getCoverUrl(track.album?.art || track.album?.cover);
        bar.querySelector('.title').textContent = getTrackTitle(track);
        bar.querySelector('.artist').textContent = getTrackArtists(track);
        this.updateMediaSession(track);
    }

    showError(error) {
        this.audio.onerror = null;
        document.querySelector('.now-playing-bar .artist').textContent = error.message;
    }

    async playSource(track, quality, signal, attempt = 'initial', position = 0) {
        const source = await this.api.source(track.id, quality, attempt, signal);
        if (signal.aborted) return;

        // A media error can fire both before play() settles and mid-song.
        // Handle each URL only once, and retain the last successful position.
        let failed = false;
        const recover = async () => {
            if (signal.aborted || failed) return;
            failed = true;
            this.audio.onerror = null;
            // Tickets expire after a few minutes: a seek or reload after that
            // fails, and only needs a new ticket for the same audio.
            const expired = source.expires && Date.now() >= source.expires - 5000;
            if (source.alternate && !expired) {
                this.showError(new Error('Playback failed. Try another track.'));
                return;
            }
            const next = expired ? (source.alternate ? 'alternate' : 'renew') : attempt === 'renew' || attempt === 'initial' ? 'fresh' : 'alternate';
            try {
                await this.playSource(track, quality, signal, next, this.audio.currentTime || position);
            } catch (error) {
                if (!signal.aborted) this.showError(error);
            }
        };

        this.audio.onerror = recover;
        this.audio.src = source.url;
        if (position) this.audio.currentTime = position;
        try {
            await this.audio.play();
        } catch (error) {
            if (signal.aborted || failed || error.name === 'AbortError') return;
            if (error.name === 'NotAllowedError') return;
            await recover();
        }
    }

    playAtIndex(index) {
        const currentQueue = this.shuffleActive ? this.shuffledQueue : this.queue;
        if (index >= 0 && index < currentQueue.length) {
            this.currentQueueIndex = index;
            this.playTrackFromQueue();
        }
    }

    playNext() {
        const currentQueue = this.shuffleActive ? this.shuffledQueue : this.queue;
        const isLastTrack = this.currentQueueIndex >= currentQueue.length - 1;

        if (this.repeatMode === REPEAT_MODE.ONE) {
            this.audio.currentTime = 0;
            this.audio.play();
            return;
        }

        if (!isLastTrack) {
            this.currentQueueIndex++;
        } else if (this.repeatMode === REPEAT_MODE.ALL) {
            this.currentQueueIndex = 0;
        } else {
            return;
        }

        this.playTrackFromQueue();
    }

    playPrev() {
        if (this.audio.currentTime > 3) {
            this.audio.currentTime = 0;
            this.updateMediaSessionPositionState();
        } else if (this.currentQueueIndex > 0) {
            this.currentQueueIndex--;
            this.playTrackFromQueue();
        }
    }

    handlePlayPause() {
        if (!this.audio.src || this.audio.error) {
            if (this.currentTrack) this.playTrackFromQueue();
            return;
        }
        
        if (this.audio.paused) {
            this.audio.play().catch(console.error);
        } else {
            this.audio.pause();
        }
    }

    seekBackward(seconds = 10) {
        const newTime = Math.max(0, this.audio.currentTime - seconds);
        this.audio.currentTime = newTime;
        this.updateMediaSessionPositionState();
    }

    seekForward(seconds = 10) {
        const duration = this.audio.duration || 0;
        const newTime = Math.min(duration, this.audio.currentTime + seconds);
        this.audio.currentTime = newTime;
        this.updateMediaSessionPositionState();
    }

    toggleShuffle() {
        this.shuffleActive = !this.shuffleActive;

        if (this.shuffleActive) {
            this.originalQueueBeforeShuffle = [...this.queue];
            const currentTrack = this.queue[this.currentQueueIndex];
            this.shuffledQueue = [...this.queue].sort(() => Math.random() - 0.5);
            this.currentQueueIndex = this.shuffledQueue.findIndex(t => t.id === currentTrack?.id);
            
            if (this.currentQueueIndex === -1 && currentTrack) {
                this.shuffledQueue.unshift(currentTrack);
                this.currentQueueIndex = 0;
            }
        } else {
            const currentTrack = this.shuffledQueue[this.currentQueueIndex];
            this.queue = [...this.originalQueueBeforeShuffle];
            this.currentQueueIndex = this.queue.findIndex(t => t.id === currentTrack?.id);
        }
        
    }

    toggleRepeat() {
        this.repeatMode = (this.repeatMode + 1) % 3;
        return this.repeatMode;
    }

    setQueue(tracks, startIndex = 0) {
        this.queue = tracks;
        this.currentQueueIndex = startIndex;
        this.shuffleActive = false;
    }

    addToQueue(track) {
        this.queue.push(track);
        
        if (!this.currentTrack || this.currentQueueIndex === -1) {
            this.currentQueueIndex = this.queue.length - 1;
            this.playTrackFromQueue();
        }
    }

    removeFromQueue(index) {
        const currentQueue = this.shuffleActive ? this.shuffledQueue : this.queue;
        
        if (index < 0 || index >= currentQueue.length) return;
        
        if (this.shuffleActive) {
            this.shuffledQueue.splice(index, 1);
        } else {
            this.queue.splice(index, 1);
        }
        
        if (index < this.currentQueueIndex) {
            this.currentQueueIndex--;
        } else if (index === this.currentQueueIndex) {
            if (currentQueue.length > 0) {
                this.currentQueueIndex = Math.min(index, currentQueue.length - 1);
                this.playTrackFromQueue();
            } else {
                this.stopPlayback();
                this.currentQueueIndex = -1;
                this.currentTrack = null;
                document.querySelector('.now-playing-bar .title').textContent = 'Select a song';
                document.querySelector('.now-playing-bar .artist').textContent = '';
                this.updatePlayingTrackIndicator();
            }
        }
    }

    moveInQueue(fromIndex, toIndex) {
        const currentQueue = this.shuffleActive ? this.shuffledQueue : this.queue;
        
        if (fromIndex < 0 || fromIndex >= currentQueue.length) return;
        if (toIndex < 0 || toIndex >= currentQueue.length) return;
        
        const [track] = currentQueue.splice(fromIndex, 1);
        currentQueue.splice(toIndex, 0, track);
        
        if (this.currentQueueIndex === fromIndex) {
            this.currentQueueIndex = toIndex;
        } else if (fromIndex < this.currentQueueIndex && toIndex >= this.currentQueueIndex) {
            this.currentQueueIndex--;
        } else if (fromIndex > this.currentQueueIndex && toIndex <= this.currentQueueIndex) {
            this.currentQueueIndex++;
        }
    }

    getCurrentQueue() {
        return this.shuffleActive ? this.shuffledQueue : this.queue;
    }

    updatePlayingTrackIndicator() {
        const currentTrack = this.getCurrentQueue()[this.currentQueueIndex];
        document.querySelectorAll('.track-item').forEach(item => {
            item.classList.toggle('playing', 
                currentTrack && item.dataset.trackId == currentTrack.id
            );
        });
    }

    updateMediaSession(track) {
        if (!('mediaSession' in navigator)) return;
        
        const cover = track.album?.art || track.album?.cover;
        const trackTitle = getTrackTitle(track);
        navigator.mediaSession.metadata = new MediaMetadata({
            title: trackTitle || 'Unknown Title',
            artist: track.artist?.name || 'Unknown Artist',
            album: track.album?.title || 'Unknown Album',
            artwork: cover ? [{ src: this.api.getCoverUrl(cover) }] : undefined
        });

        this.updateMediaSessionPlaybackState();
        this.updateMediaSessionPositionState();
    }

    updateMediaSessionPlaybackState() {
        if (!('mediaSession' in navigator)) return;
        navigator.mediaSession.playbackState = this.audio.paused ? 'paused' : 'playing';
    }

    updateMediaSessionPositionState() {
        if (!('mediaSession' in navigator)) return;
        if (!('setPositionState' in navigator.mediaSession)) return;
        
        const duration = this.audio.duration;
        
        if (!duration || isNaN(duration) || !isFinite(duration)) {
            return;
        }

        try {
            navigator.mediaSession.setPositionState({
                duration: duration,
                playbackRate: this.audio.playbackRate || 1,
                position: Math.min(this.audio.currentTime, duration)
            });
        } catch (error) {
            console.debug('Failed to update Media Session position:', error);
        }
    }
}