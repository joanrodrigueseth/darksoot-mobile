import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import { getCachedSettings, loadSettings } from '../settings/storage';

const SOURCES = {
  theme: require('../../assets/sounds/theme.mp3'),
  ringtone: require('../../assets/sounds/ringtone.mp3'),
  ringback: require('../../assets/sounds/ringback.mp3'),
  notification: require('../../assets/sounds/notification.mp3'),
  store: require('../../assets/sounds/store.mp3'),
  gameover: require('../../assets/sounds/gameover.mp3'),
  choiceSpecial: require('../../assets/sounds/choice_special.mp3'),
  choiceSpecial1: require('../../assets/sounds/choice_special_1.mp3'),
  phoneUnlock: require('../../assets/sounds/phone_unlock.mp3'),
  phoneNav: require('../../assets/sounds/phone_nav.mp3'),
  terminal: require('../../assets/sounds/terminal.mp3'),
  minigameIntro: require('../../assets/sounds/minigame_intro.mp3'),
  minigameMove: require('../../assets/sounds/minigame_move.mp3'),
  configs: require('../../assets/sounds/configs.mp3'),
} as const;

type SoundId = keyof typeof SOURCES;

const players: Partial<Record<SoundId, AudioPlayer>> = {};
let audioReady = false;

async function ensureAudioMode() {
  if (audioReady) return;
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: false,
    // mixWithOthers: evita o Android pausar o VideoView do título ao tocar theme.mp3
    interruptionMode: 'mixWithOthers',
  });
  audioReady = true;
}

async function soundAllowed() {
  await loadSettings();
  return getCachedSettings().soundEnabled;
}

async function notifyAllowed() {
  await loadSettings();
  return getCachedSettings().notifyEnabled;
}

function releasePlayer(player: AudioPlayer | null | undefined) {
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {
    // ignore
  }
}

function stop(id: SoundId) {
  releasePlayer(players[id]);
  players[id] = undefined;
}

async function play(
  id: SoundId,
  opts: { loop?: boolean; volume?: number; notify?: boolean } = {},
) {
  try {
    const ok = opts.notify ? await notifyAllowed() : await soundAllowed();
    if (!ok) return;
    await ensureAudioMode();
    stop(id);
    const player = createAudioPlayer(SOURCES[id], {
      keepAudioSessionActive: true,
    });
    players[id] = player;
    player.loop = Boolean(opts.loop);
    player.volume = opts.volume ?? 0.85;
    player.play();
  } catch (e) {
    console.warn(`${id} play failed`, e);
  }
}

export async function playTheme() {
  await play('theme', { loop: true, volume: 0.65 });
}

export async function stopTheme() {
  stop('theme');
}

export async function playCalling() {
  await stopTheme();
  await play('ringback', { loop: true, volume: 0.85 });
}

export async function stopCalling() {
  stop('ringback');
}

export async function playNotification() {
  try {
    if (!(await notifyAllowed())) return;
    await ensureAudioMode();
    let player = players.notification;
    if (!player) {
      player = createAudioPlayer(SOURCES.notification, {
        keepAudioSessionActive: true,
      });
      players.notification = player;
    }
    player.loop = false;
    player.volume = 0.9;
    if (player.playing || player.currentTime > 0) {
      await player.seekTo(0);
    }
    if (player.isLoaded) {
      player.play();
      return;
    }
    await new Promise<void>((resolve) => {
      const sub = player.addListener('playbackStatusUpdate', (status) => {
        if (!status.isLoaded) return;
        sub.remove();
        player.play();
        resolve();
      });
      setTimeout(() => {
        try {
          sub.remove();
        } catch {
          // ignore
        }
        try {
          player.play();
        } catch {
          // ignore
        }
        resolve();
      }, 400);
    });
  } catch (e) {
    console.warn('notification play failed', e);
  }
}

export async function playStore() {
  await play('store', { volume: 0.75 });
}

export async function stopStore() {
  stop('store');
}

export async function playGameOver() {
  stop('minigameIntro');
  stop('minigameMove');
  await play('gameover', { volume: 0.85 });
}

export async function stopGameOver() {
  stop('gameover');
}

/** Apresentação de escolha especial (quando há resposta premium). */
export async function playChoiceSpecial() {
  await play('choiceSpecial', { volume: 0.9 });
}

/** Desbloqueio de escolha especial (ao tocar na resposta premium). */
export async function playChoiceSpecial1() {
  await play('choiceSpecial1', { volume: 0.9 });
}

export async function playPhoneUnlock() {
  await play('phoneUnlock', { volume: 0.9 });
}

export async function playPhoneNav() {
  await play('phoneNav', { volume: 0.7 });
}

export async function playTerminal() {
  await play('terminal', { volume: 0.7 });
}

export async function playMinigameIntro() {
  await play('minigameIntro', { volume: 0.9 });
}

export async function stopMinigameIntro() {
  stop('minigameIntro');
}

export async function playMinigameMove() {
  await play('minigameMove', { volume: 0.72 });
}

export async function playConfigs() {
  await play('configs', { volume: 0.85 });
}

export async function stopConfigs() {
  stop('configs');
}

export async function playMinigameWin() {
  stop('minigameMove');
  stop('gameover');
  await play('minigameIntro', { volume: 1 });
}

export async function stopAllSounds() {
  (Object.keys(SOURCES) as SoundId[]).forEach(stop);
}
