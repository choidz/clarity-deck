# 데스크톱 앱 구현 현황

이 문서는 ClarityDeck 데스크톱 앱의 구현 현황과 아키텍처를 설명합니다.

## 구현 완료 ✅

### 1. Electron 기본 구조
- **main.mjs**: 앱 초기화, BrowserWindow 생성, 이벤트 핸들링
- **preload.mjs**: IPC API를 `window.clarityDeck`로 노출
- **ipc-handlers.mjs**: 모든 IPC 핸들러 등록

### 2. SQLite 데이터베이스
- **database.mjs**: better-sqlite3 기반 데이터베이스 관리
- 프로젝트, 상태, 스크립트 저장
- WAL 모드로 동시성 향상
- localStorage → SQLite 자동 마이그레이션

### 3. IDE 런처 모듈화
```
electron/launchers/
├── index.mjs           # 런처 레지스트리
├── utils.mjs           # 공통 유틸리티
├── vscode.mjs          # VS Code
├── jetbrains.mjs       # IntelliJ, WebStorm, PyCharm, Rider
├── android-studio.mjs  # Android Studio
├── visual-studio.mjs   # Visual Studio
└── other-ides.mjs      # Xcode, Eclipse
```

### 4. 스캐너 모듈
```
electron/scanners/
├── index.mjs              # 메인 스캐너
├── git-scanner.mjs        # Git 상태 스캔
├── dependency-scanner.mjs # 의존성 스캔
└── folder-scanner.mjs     # 폴더 스캔으로 프로젝트 감지
```

**folder-scanner.mjs 지원 프로젝트 타입:**
- Node.js (package.json)
- Flutter/Dart (pubspec.yaml)
- Rust (Cargo.toml)
- Go (go.mod)
- Python (pyproject.toml, requirements.txt)
- Java (pom.xml, build.gradle)
- C#/.NET (*.csproj, *.sln)
- PHP (composer.json)
- Ruby (Gemfile)

### 5. 관리자 모듈
```
electron/managers/
├── window-manager.mjs    # 창 관리
├── tray-manager.mjs      # 시스템 트레이
├── terminal-manager.mjs  # 터미널 열기
├── script-runner.mjs     # 스크립트 실행
├── hotkey-manager.mjs    # 전역 단축키
└── auto-updater.mjs      # 자동 업데이트
```

### 6. 시스템 트레이
- 앱 닫아도 트레이에 상주
- 프로젝트 목록 빠른 접근
- 클릭 동작 설정: IDE / 터미널 / 스크립트
- 설정, 종료 메뉴

### 7. 전역 단축키
- `hotkey-manager.mjs`로 관리
- 사용자 커스텀 핫키 설정
- Ctrl, Alt, Shift + 키 조합
- Windows 키는 미지원

### 8. 자동 업데이트
- electron-updater 사용
- 앱 시작 5초 후 업데이트 확인
- 백그라운드 다운로드
- 종료 시 자동 설치

### 9. 로깅
- electron-log 사용
- 로그 위치: `%APPDATA%/clarity-deck/logs/main.log`
- info, debug, warn, error 레벨

---

## IPC API 목록

### 프로젝트 CRUD
```typescript
window.clarityDeck.getProjects()
window.clarityDeck.createProject(project)
window.clarityDeck.updateProject({ id, updates })
window.clarityDeck.deleteProject(id)
```

### 프로젝트 상태
```typescript
window.clarityDeck.updateProjectStatus({ projectId, status })
window.clarityDeck.scanProject(projectPath)
```

### 프로젝트 감지
```typescript
window.clarityDeck.detectProject(path) // 단일 프로젝트 감지
window.clarityDeck.scanFolder(path)    // 폴더 하위 프로젝트 스캔
```

### IDE/터미널
```typescript
window.clarityDeck.openIde(path, ide)
window.clarityDeck.openTerminal(path)
window.clarityDeck.runScript(projectPath, command)
```

### 설정
```typescript
window.clarityDeck.hotkey.get()
window.clarityDeck.hotkey.set(hotkey)
window.clarityDeck.tray.setClickAction(action)
```

### 업데이트
```typescript
window.clarityDeck.updates.check()
window.clarityDeck.updates.download()
window.clarityDeck.updates.install()
window.clarityDeck.updates.onAvailable(callback)
window.clarityDeck.updates.onDownloaded(callback)
```

### 유틸리티
```typescript
window.clarityDeck.selectFolder()
window.clarityDeck.logError({ message, stack })
window.clarityDeck.platform // 'darwin' | 'win32' | 'linux'
```

---

## 빌드 & 배포

### 개발
```bash
npm run electron:dev      # 개발 모드 (Vite + Electron)
npm run electron:preview  # 프로덕션 빌드 미리보기
```

### 릴리스 빌드
```bash
npm run release:win    # Windows NSIS 설치 파일
npm run release:mac    # macOS DMG
npm run release:linux  # Linux AppImage
```

### 빌드 출력
```
dist-electron/
├── main.mjs
├── preload.mjs
└── ...

release/
├── ClarityDeck-Setup-x.x.x.exe  # Windows
├── ClarityDeck-x.x.x.dmg        # macOS
└── ClarityDeck-x.x.x.AppImage   # Linux
```

---

## 파일 위치

### 데이터
| 플랫폼 | 경로 |
|--------|------|
| Windows | `%APPDATA%\clarity-deck\clarity-deck.db` |
| macOS | `~/Library/Application Support/clarity-deck/clarity-deck.db` |
| Linux | `~/.config/clarity-deck/clarity-deck.db` |

### 로그
| 플랫폼 | 경로 |
|--------|------|
| Windows | `%APPDATA%\clarity-deck\logs\main.log` |
| macOS | `~/Library/Logs/clarity-deck/main.log` |
| Linux | `~/.config/clarity-deck/logs/main.log` |

---

## 주의사항

1. **IDE CLI**: IDE CLI가 시스템 PATH에 등록되어 있어야 실행 가능
2. **권한**: 일부 경로는 관리자 권한이 필요할 수 있음
3. **개발 모드**: 자동 업데이트는 프로덕션 빌드에서만 동작
4. **Windows 키**: 전역 단축키에서 Windows/Meta 키는 지원하지 않음
