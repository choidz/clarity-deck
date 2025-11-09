# Electron 개발 가이드

## 사전 준비
- Node.js 18 이상
- npm (프로젝트 루트에서 `npm install` 선행)

## 스크립트
- `npm run electron:dev`
  - Vite 개발 서버와 Electron 프로세스를 동시에 띄웁니다.
  - 기본적으로 `http://localhost:5173`를 기다렸다가 창을 열고, DevTools를 자동으로 분리해 띄웁니다.
- `npm run electron:preview`
  - `npm run build`로 정적 자산을 만든 뒤, Electron 창에서 `dist/index.html`을 로드해 실제 번들 상태를 확인합니다.

## 구조
```
electron/
 ├─ main.mjs      # BrowserWindow 생성, dev/prod URL 전환
 └─ preload.mjs   # window.clarityDeck API 노출 (platform, Electron 버전)
```

렌더러(React)에서는 `window.clarityDeck`을 통해 플랫폼 정보 등을 안전하게 참조할 수 있습니다(`src/types/electron.d.ts` 참고).
