# Clarity Deck 고도화 업그레이드 가이드

## 개요
이 문서는 Clarity Deck 프로젝트에 적용된 주요 고도화 개선사항을 설명합니다.

**업그레이드 일자**: 2025년 1월
**주요 변경사항**: SQLite 도입, 모듈화, 에러 핸들링, 자동 업데이트

---

## 🚀 주요 개선사항

### 1. SQLite 데이터베이스 도입 ✅

**이전**: localStorage (10MB 제한, 백업 불가)
**현재**: SQLite (무제한 저장, 백업/복구 가능)

#### 변경 내용
- **새 파일**: `electron/database.mjs`
- **데이터베이스 위치**: `%APPDATA%/clarity-deck/clarity-deck.db` (Windows)
- **자동 마이그레이션**: 기존 localStorage 데이터를 첫 실행 시 자동 이관

#### 주요 기능
- 프로젝트 CRUD 작업
- 프로젝트 상태 추적 (별도 테이블)
- 외래 키 제약 조건
- 인덱스 최적화
- WAL 모드 (동시성 향상)

#### 데이터베이스 스키마
```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  tags TEXT DEFAULT '[]',
  path TEXT NOT NULL,
  pinned INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  preferred_ide TEXT DEFAULT 'vscode',
  note TEXT DEFAULT '',
  dev_script TEXT DEFAULT ''
);

CREATE TABLE project_status (
  project_id TEXT PRIMARY KEY,
  scanned_at TEXT,
  git_branch TEXT,
  git_dirty INTEGER DEFAULT 0,
  last_commit_date TEXT,
  dependency_outdated INTEGER DEFAULT 0,
  dependency_tool TEXT,
  dependency_details TEXT,
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
```

---

### 2. 모듈 분리 및 코드 리팩토링 ✅

**이전**: `electron/main.mjs` (819줄, 단일 파일)
**현재**: 모듈화된 구조 (각 모듈 100-200줄)

#### 새로운 디렉토리 구조
```
electron/
├── main.mjs                    (117줄 - 앱 초기화만)
├── database.mjs                (SQLite 관리)
├── ipc-handlers.mjs            (IPC 핸들러)
├── preload.mjs                 (확장된 API)
│
├── launchers/
│   ├── index.mjs               (런처 레지스트리)
│   ├── utils.mjs               (공통 유틸리티)
│   ├── vscode.mjs
│   ├── jetbrains.mjs
│   ├── android-studio.mjs
│   ├── visual-studio.mjs
│   └── other-ides.mjs
│
├── scanners/
│   ├── index.mjs               (메인 스캐너)
│   ├── git-scanner.mjs
│   └── dependency-scanner.mjs
│
└── managers/
    ├── window-manager.mjs
    ├── tray-manager.mjs
    ├── terminal-manager.mjs
    ├── script-runner.mjs
    └── auto-updater.mjs
```

#### 이점
- **유지보수성**: 각 모듈의 책임이 명확
- **테스트 용이**: 개별 모듈 단위 테스트 가능
- **협업 향상**: 충돌 최소화
- **코드 재사용**: 공통 유틸리티 추출

---

### 3. 에러 핸들링 강화 ✅

#### 프론트엔드: React ErrorBoundary
- **새 파일**: `src/components/ErrorBoundary.tsx`
- **적용 위치**: `src/main.tsx`

**기능**:
- 전역 에러 캐치
- 사용자 친화적 에러 UI
- 에러 로그를 Electron으로 전송
- 앱 재시작/재시도 옵션

#### 백엔드: electron-log 통합
- **로그 레벨**: info, debug, warn, error
- **로그 파일**: `%APPDATA%/clarity-deck/logs/main.log`
- **자동 로테이션**: 크기 제한 적용

**주요 로깅 지점**:
- 앱 시작/종료
- 데이터베이스 작업
- IDE 실행
- 프로젝트 스캔
- 에러 및 예외

---

### 4. 자동 업데이트 기능 ✅

**라이브러리**: `electron-updater`

#### 기능
- 앱 시작 시 자동 업데이트 확인 (5초 후)
- 백그라운드 다운로드
- 사용자에게 알림
- 앱 종료 시 자동 설치

#### API
**TypeScript 타입**:
```typescript
window.clarityDeck.updates = {
  check: () => Promise<{ success: boolean; updateInfo?: any; error?: string }>;
  download: () => Promise<{ success: boolean; error?: string }>;
  install: () => Promise<{ success: boolean }>;
  onAvailable: (callback: (info) => void) => void;
  onDownloaded: (callback: (info) => void) => void;
  onProgress: (callback: (progress) => void) => void;
};
```

**이벤트**:
- `update-available`: 새 버전 발견
- `update-downloaded`: 다운로드 완료
- `update-progress`: 다운로드 진행률

---

## 📦 새로운 npm 패키지

```json
{
  "dependencies": {
    "better-sqlite3": "^latest",
    "electron-log": "^latest",
    "electron-updater": "^latest"
  },
  "devDependencies": {
    "@types/better-sqlite3": "^latest"
  }
}
```

---

## 🔄 API 변경사항

### 새로운 IPC API

#### 프로젝트 CRUD
```typescript
window.clarityDeck.getProjects() → { success, projects, error }
window.clarityDeck.createProject(project) → { success, id, error }
window.clarityDeck.updateProject({ id, updates }) → { success, changes, error }
window.clarityDeck.deleteProject(id) → { success, changes, error }
```

#### 프로젝트 상태
```typescript
window.clarityDeck.updateProjectStatus({ projectId, status }) → { success, error }
```

#### Export/Import
```typescript
window.clarityDeck.exportProjects() → { success, path, canceled, error }
window.clarityDeck.importProjects() → { success, count, canceled, error }
```

#### 에러 로깅
```typescript
window.clarityDeck.logError({ message, stack }) → { success }
```

---

## 🛠️ 마이그레이션 가이드

### 사용자용

**기존 데이터 자동 이관**:
1. 앱 업데이트 후 첫 실행 시 자동으로 localStorage 데이터를 SQLite로 이관
2. 이관 성공 시 토스트 알림 표시
3. 이관 후 localStorage 데이터는 자동 삭제

**수동 백업**:
- **메뉴**: (향후 구현 예정) Settings > Export Projects
- **위치**: JSON 파일로 저장

### 개발자용

**데이터베이스 접근**:
```javascript
// electron/main.mjs
import { ProjectDatabase } from "./database.mjs";

const db = new ProjectDatabase();
const projects = db.getAllProjects();
```

**로깅**:
```javascript
import log from "electron-log";

log.info("Info message");
log.error("Error message");
log.debug("Debug message");
```

---

## 🧪 테스트

### 빌드 확인
```bash
npm run build          # Vite 빌드
npm run electron:dev   # 개발 모드 실행
npm run electron:preview  # 프로덕션 빌드 미리보기
```

### 릴리스 빌드
```bash
npm run release:win    # Windows NSIS 설치 파일
npm run release:mac    # macOS DMG
npm run release:linux  # Linux AppImage
```

---

## 📝 변경된 파일 목록

### 새로 추가된 파일 (18개)
```
electron/
  database.mjs
  ipc-handlers.mjs
  launchers/index.mjs
  launchers/utils.mjs
  launchers/vscode.mjs
  launchers/jetbrains.mjs
  launchers/android-studio.mjs
  launchers/visual-studio.mjs
  launchers/other-ides.mjs
  scanners/index.mjs
  scanners/git-scanner.mjs
  scanners/dependency-scanner.mjs
  managers/window-manager.mjs
  managers/tray-manager.mjs
  managers/terminal-manager.mjs
  managers/script-runner.mjs
  managers/auto-updater.mjs

src/
  components/ErrorBoundary.tsx
  utils/migration.ts
```

### 수정된 파일 (5개)
```
electron/main.mjs        (819줄 → 117줄, 86% 감소)
electron/preload.mjs     (API 확장)
src/main.tsx             (ErrorBoundary 추가)
src/pages/Index.tsx      (SQLite API 사용)
src/types/electron.d.ts  (타입 정의 확장)
```

### 백업된 파일 (1개)
```
electron/main.mjs.backup (원본 보존)
```

---

## 🎯 성능 향상

| 항목 | 이전 | 현재 | 개선 |
|------|------|------|------|
| 코드 라인 수 (main.mjs) | 819 | 117 | -86% |
| 프로젝트 저장 용량 | 10MB (localStorage) | 무제한 (SQLite) | ∞ |
| 데이터 백업 | 불가 | 가능 (Export/Import) | ✅ |
| 에러 복구 | 없음 | ErrorBoundary + 로깅 | ✅ |
| 업데이트 방식 | 수동 | 자동 | ✅ |

---

## 🚨 주의사항

### 데이터베이스 위치
- **Windows**: `%APPDATA%\clarity-deck\clarity-deck.db`
- **macOS**: `~/Library/Application Support/clarity-deck/clarity-deck.db`
- **Linux**: `~/.config/clarity-deck/clarity-deck.db`

### 로그 위치
- **Windows**: `%APPDATA%\clarity-deck\logs\main.log`
- **macOS**: `~/Library/Logs/clarity-deck/main.log`
- **Linux**: `~/.config/clarity-deck/logs/main.log`

### 자동 업데이트
- **개발 모드**: 비활성화
- **프로덕션**: 자동 활성화
- **설정**: package.json의 `build.publish` 설정 필요

---

## 🔜 향후 계획

1. ✅ **완료**: SQLite 마이그레이션
2. ✅ **완료**: 모듈 분리
3. ✅ **완료**: 에러 핸들링
4. ✅ **완료**: 자동 업데이트
5. 🔲 **예정**: 프로젝트 그룹/폴더 기능
6. 🔲 **예정**: 퍼지 검색
7. 🔲 **예정**: Git 쓰기 작업
8. 🔲 **예정**: 내장 터미널
9. 🔲 **예정**: 클라우드 동기화

---

## 🤝 기여

문제가 발생하거나 개선 제안이 있다면:
1. GitHub Issues에 보고
2. 로그 파일 첨부 (`%APPDATA%\clarity-deck\logs\main.log`)
3. 재현 단계 설명

---

## 📚 참고 문서

- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [electron-log](https://github.com/megahertz/electron-log)
- [electron-updater](https://github.com/electron-userland/electron-builder/tree/master/packages/electron-updater)
- [React Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
