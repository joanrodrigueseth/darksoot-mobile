# darksoot-mobile

App Expo (React Native) do Darksoot — mensageiro + minigame do Capítulo 1.

## Setup

```bash
npm install
cp .env.example .env
```

No `.env`, aponte para a API (local ou Render):

```bash
# Local
EXPO_PUBLIC_API_URL=http://localhost:3000

# Backend no Render
# EXPO_PUBLIC_API_URL=https://SEU-SERVICO.onrender.com
```

## Rodar

```bash
npx expo start
```

Scripts úteis:

```bash
npm run start:lan      # rede local
npm run start:tunnel   # túnel Expo
npm run adb:reverse    # USB: Metro + API no Android físico
```

## Backend

API: [darksoot-backend](https://github.com/joanrodrigueseth/darksoot-backend)

## Stack

- Expo SDK 57
- React Navigation
- expo-audio, expo-image-picker, expo-secure-store
