import type { PhoneAppDef } from './types';

export const WOLF_ICON = require('../../assets/apps/wolfbrowser.png');

export const PHONE_APPS: PhoneAppDef[] = [
  { id: 'gallery', name: 'Galeria', icon: 'flower', color: '#7b5ea7' },
  { id: 'phone', name: 'Telefone', icon: 'call', color: '#34c759' },
  { id: 'contacts', name: 'Contatos', icon: 'person', color: '#e53935' },
  { id: 'maps', name: 'Mapas', icon: 'location', color: '#5ac8fa' },
  { id: 'browser', name: 'Internet', icon: 'globe', color: '#1a4b8c' },
  { id: 'signal', name: 'Sinal', icon: 'sparkles', color: '#2c2c2e' },
  { id: 'tema', name: 'Tema', icon: 'color-palette', color: '#7c5cff' },
  { id: 'terminal', name: 'Terminal', icon: 'terminal', color: '#1f9d55' },
  { id: 'vpn', name: 'VPN', icon: 'shield-checkmark', color: '#0ea5e9' },
  { id: 'settings', name: 'Ajustes', icon: 'settings', color: '#5b6168' },
];

export function phoneAppById(id: string): PhoneAppDef | undefined {
  return PHONE_APPS.find((a) => a.id === id);
}
