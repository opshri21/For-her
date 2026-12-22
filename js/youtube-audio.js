import { YOUTUBE_TRACK_ID } from './birthday-logic.js';

/**
 * Streams "Swing Lynn (Slowed + Reverb) Instrumental" directly via the
 * official YouTube IFrame Player API.
 * Attempts immediate unmuted autoplay on landing; if browser autoplay
 * policy blocks unmuted audio before first interaction, it pre-buffers muted
 * and unlocks sound automatically on the very first touch, scroll, or tap anywhere.
 */
export class YouTubeBackgroundPlayer {
  constructor(videoId = YOUTUBE_TRACK_ID, onStateChange = () => {}) {
    this.videoId = videoId;
    this.onStateChange = onStateChange;
    this.player = null;
    this.isPlaying = false;
    this.isMutedFallback = false;
    this.isReady = false;
    this.unlockBound = false;
    this.userPaused = false;
  }

  init() {
    this.bindFirstGestureUnlock();

    if (window.YT && typeof window.YT.Player === 'function') {
      this.createPlayer();
      return;
    }

    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') previousReady();
      this.createPlayer();
    };

    if (!document.getElementById('yt-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        this.onStateChange({ playing: false, awaitingGesture: false, unavailable: true });
      };
      document.head.appendChild(tag);
    }
  }

  createPlayer() {
    if (this.player) return;
    const container = document.getElementById('yt-bg-player');
    if (!container) return;

    this.player = new window.YT.Player('yt-bg-player', {
      height: '1',
      width: '1',
      videoId: this.videoId,
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        loop: 1,
        playlist: this.videoId,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          this.isReady = true;
          this.attemptImmediateAutoplay();
        },
        onStateChange: (event) => {
          if (event.data === window.YT.PlayerState.ENDED) {
            this.player.seekTo(0);
            this.player.playVideo();
          } else if (event.data === window.YT.PlayerState.PLAYING) {
            const muted = typeof this.player.isMuted === 'function' && this.player.isMuted();
            this.isPlaying = !muted;
            this.isMutedFallback = muted;
            this.onStateChange({ playing: !muted, awaitingGesture: muted });
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            this.isPlaying = false;
            this.onStateChange({ playing: false, awaitingGesture: false });
          }
        },
        onError: () => {
          this.isPlaying = false;
          this.onStateChange({ playing: false, awaitingGesture: false, unavailable: true });
        },
      },
    });
  }

  attemptImmediateAutoplay() {
    if (!this.player || this.userPaused) return;
    try {
      this.player.unMute();
      this.player.setVolume(75);
      this.player.playVideo();

      // Check shortly after if the browser suspended unmuted autoplay
      window.setTimeout(() => {
        if (!this.player || this.userPaused) return;
        const state = typeof this.player.getPlayerState === 'function' ? this.player.getPlayerState() : -1;
        if (state !== window.YT.PlayerState.PLAYING) {
          // Warm up muted playback so first touch unmutes instantaneously
          this.player.mute();
          this.player.playVideo();
          this.isPlaying = false;
          this.isMutedFallback = true;
          this.onStateChange({ playing: false, awaitingGesture: true });
        }
      }, 600);
    } catch {
      this.onStateChange({ playing: false, awaitingGesture: true });
    }
  }

  unlockWithSound() {
    if (!this.player || !this.isReady || this.userPaused) return;
    try {
      this.player.unMute();
      this.player.setVolume(75);
      this.player.playVideo();
      this.isPlaying = true;
      this.isMutedFallback = false;
      this.onStateChange({ playing: true, awaitingGesture: false });
    } catch {
      // Ignore if player not yet interactive
    }
  }

  bindFirstGestureUnlock() {
    if (this.unlockBound) return;
    this.unlockBound = true;

    const unlock = (event) => {
      if (event?.target && event.target.closest?.('#sound-btn')) {
        return;
      }
      if (!this.userPaused && (!this.isPlaying || this.isMutedFallback)) {
        this.unlockWithSound();
      }
      if (this.isPlaying && !this.isMutedFallback) {
        cleanup();
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  toggle() {
    if (!this.player || !this.isReady) {
      this.userPaused = false;
      this.init();
      return false;
    }

    if (this.isPlaying && !this.isMutedFallback) {
      this.userPaused = true;
      this.player.pauseVideo();
      this.isPlaying = false;
      this.onStateChange({ playing: false, awaitingGesture: false });
      return false;
    }

    this.userPaused = false;
    this.unlockWithSound();
    return true;
  }
}
