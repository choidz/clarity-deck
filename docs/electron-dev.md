# Electron 개발 가이드

## 사전 준비

- Node.js 18 이상
- npm (프로젝트 루트에서 `npm install` 선행)

## 스크립트

```bash
# 개발 모드 (Vite + Electron 동시 실행)
npm run electron:dev

# 프로덕션 빌드 미리보기
npm run electron:preview

# Vite만 빌드
npm run build

# 릴리스 빌드
npm run release:win    # Windows
npm run release:mac    # macOS
npm run release:linux  # Linux
```

## 디렉토리 구조

```
electron/
├── main.mjs                    # 앱 초기화, BrowserWindow 생성
├── preload.mjs                 # IPC API 노출 (window.clarityDeck)
├── database.mjs                # SQLite 데이터베이스 관리
├── ipc-handlers.mjs            # IPC 핸들러 등록
│
├── launchers/                  # IDE 런처 모듈
│   ├── index.mjs               # 런처 레지스트리
│   ├── utils.mjs               # 공통 유틸리티 (which, spawn 등)
│   ├── vscode.mjs              # VS Code 런처
│   ├── jetbrains.mjs           # JetBrains IDE 런처
│   ├── android-studio.mjs      # Android Studio 런처
│   ├── visual-studio.mjs       # Visual Studio 런처
│   └── other-ides.mjs          # Xcode, Eclipse 런처
│
├── scanners/                   # 스캐너 모듈
│   ├── index.mjs               # 메인 스캐너 (scanProject)
│   ├── git-scanner.mjs         # Git 상태 스캔
│   ├── dependency-scanner.mjs  # 의존성 스캔
│   └── folder-scanner.mjs      # 폴더에서 프로젝트 감지
│
└── managers/                   # 관리자 모듈
    ├── window-manager.mjs      # 창 관리
    ├── tray-manager.mjs        # 시스템 트레이
    ├── terminal-manager.mjs    # 터미널 열기
    ├── script-runner.mjs       # 스크립트 실행
    ├── hotkey-manager.mjs      # 전역 단축키
    └── auto-updater.mjs        # 자동 업데이트
```

## IPC 통신

### API 노출 (preload.mjs)

```javascript
contextBridge.exposeInMainWorld("clarityDeck", {
  platform: process.platform,

  // 프로젝트 CRUD
  getProjects: () => ipcRenderer.invoke("clarity:get-projects"),
  createProject: (project) => ipcRenderer.invoke("clarity:create-project", project),
  updateProject: (data) => ipcRenderer.invoke("clarity:update-project", data),
  deleteProject: (id) => ipcRenderer.invoke("clarity:delete-project", id),

  // IDE/터미널
  openIde: (path, ide) => ipcRenderer.invoke("clarity:open-ide", path, ide),
  openTerminal: (path) => ipcRenderer.invoke("clarity:open-terminal", path),
  runScript: (path, command) => ipcRenderer.invoke("clarity:run-script", path, command),

  // 스캔
  scanProject: (path) => ipcRenderer.invoke("clarity:scan-project", path),
  detectProject: (path) => ipcRenderer.invoke("clarity:detect-project", path),
  scanFolder: (path) => ipcRenderer.invoke("clarity:scan-folder", path),

  // 설정
  hotkey: {
    get: () => ipcRenderer.invoke("clarity:get-hotkey"),
    set: (hotkey) => ipcRenderer.invoke("clarity:set-hotkey", hotkey),
  },
  tray: {
    setClickAction: (action) => ipcRenderer.invoke("clarity:set-tray-click-action", action),
  },

  // 업데이트
  updates: {
    check: () => ipcRenderer.invoke("clarity:check-updates"),
    download: () => ipcRenderer.invoke("clarity:download-update"),
    install: () => ipcRenderer.invoke("clarity:install-update"),
    onAvailable: (callback) => { /* ... */ },
    onDownloaded: (callback) => { /* ... */ },
  },
});
```

### 핸들러 등록 (ipc-handlers.mjs)

```javascript
import { ipcMain } from "electron";

export function registerIpcHandlers(db) {
  // 프로젝트 목록 조회
  ipcMain.handle("clarity:get-projects", async () => {
    try {
      const projects = db.getAllProjects();
      return { success: true, projects };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // ... 다른 핸들러들
}
```

## 타입 정의

렌더러에서 TypeScript 지원을 위해 `src/types/electron.d.ts`에 타입을 정의합니다:

```typescript
interface ClarityDeckAPI {
  platform: "darwin" | "win32" | "linux";

  getProjects: () => Promise<{ success: boolean; projects?: Project[]; error?: string }>;
  createProject: (project: Partial<Project>) => Promise<{ success: boolean; id?: string; error?: string }>;
  // ...
}

declare global {
  interface Window {
    clarityDeck?: ClarityDeckAPI;
  }
}
```

## 새 기능 추가하기

### 1. IPC 핸들러 추가

```javascript
// electron/ipc-handlers.mjs
ipcMain.handle("clarity:my-new-feature", async (event, arg1, arg2) => {
  try {
    // 로직 구현
    return { success: true, data: result };
  } catch (error) {
    log.error("[IPC] my-new-feature error:", error);
    return { success: false, error: error.message };
  }
});
```

### 2. Preload에 API 추가

```javascript
// electron/preload.mjs
myNewFeature: (arg1, arg2) => ipcRenderer.invoke("clarity:my-new-feature", arg1, arg2),
```

### 3. 타입 정의 추가

```typescript
// src/types/electron.d.ts
myNewFeature: (arg1: string, arg2: number) => Promise<{ success: boolean; data?: any; error?: string }>;
```

### 4. 렌더러에서 사용

```typescript
// src/pages/Index.tsx
const result = await window.clarityDeck?.myNewFeature("hello", 42);
if (result?.success) {
  console.log(result.data);
}
```

## 디버깅

### 메인 프로세스 로그
```javascript
import log from "electron-log";

log.info("Info message");
log.debug("Debug message");
log.warn("Warning message");
log.error("Error message");
```

로그 파일: `%APPDATA%/clarity-deck/logs/main.log`

### 렌더러 프로세스
개발 모드에서 DevTools가 자동으로 열립니다.

### 에러 전송
렌더러에서 발생한 에러를 메인으로 전송:
```typescript
window.clarityDeck?.logError({ message: error.message, stack: error.stack });
```

## 빌드 설정

### package.json

```json
{
  "build": {
    "appId": "com.clarity-deck",
    "productName": "ClarityDeck",
    "directories": {
      "output": "release"
    },
    "files": [
      "dist/**/*",
      "dist-electron/**/*"
    ],
    "win": {
      "target": ["nsis"],
      "icon": "public/icon.ico"
    },
    "mac": {
      "target": ["dmg"],
      "icon": "public/icon.icns"
    },
    "linux": {
      "target": ["AppImage"],
      "icon": "public/icon.png"
    }
  }
}
```

## 주의사항

1. **contextIsolation**: preload에서 `contextIsolation: true`로 설정되어 있으므로 `contextBridge`를 통해서만 API 노출
2. **nodeIntegration**: 보안상 `nodeIntegration: false`로 설정
3. **sandbox**: 일부 기능(better-sqlite3)을 위해 `sandbox: false`로 설정
4. **네이티브 모듈**: better-sqlite3는 Electron 버전에 맞게 리빌드 필요 (`npm run electron:rebuild`)
