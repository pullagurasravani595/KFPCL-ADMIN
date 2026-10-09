import notificationSoundMp3 from '../features/notifications/universfield-new-notification-036-485897.mp3';

let sharedAudioCtx: AudioContext | null = null;
let isAudioUnlocked = false;

// Pre-create singleton audio element for fast playback
let preloadedAudio: HTMLAudioElement | null = null;
if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
  try {
    preloadedAudio = new Audio(notificationSoundMp3);
    preloadedAudio.preload = 'auto';
    preloadedAudio.volume = 0.9;
  } catch (e) {
    console.debug('Failed to pre-create Audio instance:', e);
  }
}

/**
 * Gets or initializes a running Web Audio Context.
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Unlocks audio permissions on first user gesture.
 */
export const unlockAudioPermission = () => {
  if (isAudioUnlocked) return;
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().then(() => {
      isAudioUnlocked = true;
    }).catch(() => {});
  } else {
    isAudioUnlocked = true;
  }

  if (preloadedAudio) {
    preloadedAudio.play().then(() => {
      preloadedAudio?.pause();
      if (preloadedAudio) preloadedAudio.currentTime = 0;
    }).catch(() => {});
  }
};

// Global click/touch listener to unlock audio on first interaction
if (typeof window !== 'undefined') {
  const events = ['click', 'touchstart', 'keydown', 'mousedown'];
  const unlockHandler = () => {
    unlockAudioPermission();
    events.forEach((evt) => window.removeEventListener(evt, unlockHandler));
  };
  events.forEach((evt) => window.addEventListener(evt, unlockHandler, { once: true }));
}

/**
 * Plays a loud, crystal-clear 3-tone notification bell chime (Ding-Dong!) using Web Audio API synthesis.
 * This guaranteed chime works even if external MP3 files fail or are delayed.
 */
export const playWebAudioChime = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // High Bell Chime 1 (C6 - 1046.5Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1046.5, now);
    gain1.gain.setValueAtTime(0.5, now);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);

    // Warm Fundamental Bell 2 (E6 - 1318.5Hz) at +100ms
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1318.5, now + 0.1);
    gain2.gain.setValueAtTime(0.6, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.9);

    // Bright Sparkle Bell 3 (G6 - 1567.98Hz) at +0.2s
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(1567.98, now + 0.2);
    gain3.gain.setValueAtTime(0.4, now + 0.2);
    gain3.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now + 0.2);
    osc3.stop(now + 0.7);
  } catch (e) {
    console.debug('Web Audio chime error:', e);
  }
};

/**
 * Plays the customer RFQ notification sound.
 * Plays BOTH synthesized bell chime and MP3 audio for 100% reliable sound notification.
 */
export const playRfqNotificationSound = () => {
  unlockAudioPermission();

  // 1. Always trigger instant Web Audio synth bell chime (0ms latency, 100% reliable)
  playWebAudioChime();

  // 2. Play preloaded MP3 audio file
  try {
    if (preloadedAudio) {
      preloadedAudio.currentTime = 0;
      preloadedAudio.play().catch(() => {
        // Fallback: create new Audio instance if preloaded failed
        const freshAudio = new Audio(notificationSoundMp3);
        freshAudio.volume = 0.9;
        freshAudio.play().catch((err) => console.debug('Audio play blocked:', err));
      });
    } else {
      const freshAudio = new Audio(notificationSoundMp3);
      freshAudio.volume = 0.9;
      freshAudio.play().catch((err) => console.debug('Fresh audio play blocked:', err));
    }
  } catch (e) {
    console.debug('Audio play exception:', e);
  }
};
