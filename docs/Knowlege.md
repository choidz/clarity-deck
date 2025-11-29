# ClarityDeck 기술 참고 문서

이 문서는 ClarityDeck 개발에 필요한 기술적 세부사항을 정리합니다.

## IDE 런처

### 지원 IDE 및 CLI

| IDE | CLI 명령어 | 플랫폼 | 비고 |
|-----|-----------|--------|------|
| VS Code | `code <path>` | 모든 플랫폼 | Command Palette에서 "Install 'code' command in PATH" |
| IntelliJ IDEA | `idea <path>` | 모든 플랫폼 | Tools → Create Command-line Launcher |
| WebStorm | `webstorm <path>` | 모든 플랫폼 | Tools → Create Command-line Launcher |
| PyCharm | `pycharm <path>` | 모든 플랫폼 | Tools → Create Command-line Launcher |
| Rider | `rider <path>` | 모든 플랫폼 | Tools → Create Command-line Launcher |
| Android Studio | `studio <path>` | Windows/Linux | Tools → Create Command-line Launcher |
| Android Studio | `open -a "Android Studio" <path>` | macOS | 기본 설치 |
| Visual Studio | `devenv <path>.sln` | Windows | Developer Command Prompt |
| Xcode | `xed <path>` | macOS | 기본 설치 |
| Eclipse | `eclipse -data <path>` | 모든 플랫폼 | Workspace 모드 |

### macOS 특수 처리
macOS에서는 `open -a "<앱 이름>" <path>` 형식으로 앱을 직접 호출합니다.

### Windows 경로
Windows에서는 `Program Files`, `Program Files (x86)`, `%LOCALAPPDATA%\Programs` 등을 순차적으로 검색합니다.

---

## 프로젝트 스캔

### Git 스캔 (git-scanner.mjs)

```bash
# 브랜치 정보
git rev-parse --abbrev-ref HEAD

# dirty 상태 확인
git status --porcelain

# 마지막 커밋 날짜
git log -1 --format=%ci
```

### 의존성 스캔 (dependency-scanner.mjs)

| 스택 | 감지 파일 | 명령어 |
|------|-----------|--------|
| npm | `package-lock.json` | `npm outdated --json` |
| yarn | `yarn.lock` | `yarn outdated --json` |
| pnpm | `pnpm-lock.yaml` | `pnpm outdated --json` |
| pip | `requirements.txt` | `pip list --outdated --format=json` |
| Flutter | `pubspec.yaml` | `flutter pub outdated` |
| Gradle | `build.gradle` | `./gradlew dependencyUpdates` |
| CocoaPods | `Podfile` | `pod outdated` |

---

## 프로젝트 감지 (folder-scanner.mjs)

### 감지 마커 (우선순위 순)

| 파일 | 타입 | 우선순위 |
|------|------|----------|
| `package.json` | node | 10 |
| `pubspec.yaml` | dart | 10 |
| `Cargo.toml` | rust | 10 |
| `go.mod` | go | 10 |
| `pyproject.toml` | python | 10 |
| `pom.xml` | java | 10 |
| `build.gradle` | java | 10 |
| `*.csproj` | csharp | 10 |
| `composer.json` | php | 10 |
| `Gemfile` | ruby | 10 |
| `setup.py` | python | 8 |
| `*.sln` | csharp | 8 |
| `requirements.txt` | python | 5 |
| `.git` | git | 3 |

### 프레임워크 감지

**Node.js (package.json 분석)**
- 프론트엔드: React, Vue, Angular, Svelte, Next.js, Nuxt, SvelteKit
- 백엔드: Express, NestJS, Fastify, Koa, Hono
- 데스크톱: Electron, Tauri

**Flutter/Dart (pubspec.yaml 분석)**
- 상태관리: bloc, riverpod, provider, getx, mobx
- 네비게이션: go_router, auto_route
- 데이터베이스: sqflite, hive, drift, isar

**C#/.NET (.csproj 분석)**
- 프레임워크: ASP.NET Core, Blazor, MAUI, WPF, WinForms
- .NET 버전: .NET 8/7/6/5, .NET Core, .NET Framework

---

## Devicon 태그 아이콘

### 아이콘 URL 형식
```
https://cdn.jsdelivr.net/gh/devicons/devicon/icons/{slug}/{slug}-{variant}.svg
```

### Variant 우선순위
1. `original`
2. `plain`
3. `line`

### 특수 slug 매핑

| 태그 | Slug |
|------|------|
| C# | `csharp` |
| C++ | `cplusplus` |
| .NET | `dotnetcore` |
| Next.js | `nextjs` |
| Node.js | `nodejs` |
| Vue.js | `vuejs` |

### 구현 (src/utils/devicon.ts)
```typescript
export function getDeviconSlug(tag: string): string | null {
  const normalized = tag.toLowerCase().replace(/[.\s]/g, "");
  return SLUG_MAP[normalized] || normalized;
}

export function buildDeviconUrl(slug: string, variant: string): string {
  return `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${slug}/${slug}-${variant}.svg`;
}
```

---

## SQLite 데이터베이스

### 스키마

```sql
-- 프로젝트 테이블
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  tags TEXT DEFAULT '[]',      -- JSON 배열
  scripts TEXT DEFAULT '[]',   -- JSON 배열
  path TEXT NOT NULL,
  pinned INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,    -- ISO 8601
  preferred_ide TEXT DEFAULT 'vscode',
  note TEXT DEFAULT ''
);

-- 프로젝트 상태 테이블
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

### 데이터 변환
- `Date` → ISO 8601 문자열로 저장
- 배열 → JSON 문자열로 저장
- 불리언 → INTEGER (0/1)로 저장

---

## 다국어 (i18n)

### 파일 구조
```
src/locales/
├── en.ts          # 영어 번역
├── ko.ts          # 한국어 번역
└── index.ts       # 언어 레지스트리
```

### 번역 키 구조
```typescript
export const en = {
  app: { name: "Clarity Deck", ... },
  header: { searchPlaceholder: "Search...", ... },
  project: { edit: "Edit", delete: "Delete", ... },
  settings: { title: "Settings", ... },
  toast: { projectCreated: "Project created", ... },
  help: { welcomeTitle: "Welcome...", ... },
  common: { save: "Save", cancel: "Cancel", ... },
};
```

### 사용법
```typescript
const { t } = useLanguage();
<Button>{t.common.save}</Button>
```

### 변수 보간
```typescript
import { interpolate } from "@/contexts/LanguageContext";

// t.toast.projectCreatedDesc = "{name} has been added."
const message = interpolate(t.toast.projectCreatedDesc, { name: "MyProject" });
// → "MyProject has been added."
```

---

## 전역 단축키

### 지원 키 조합
- Ctrl (Windows/Linux) / Cmd (macOS)
- Alt
- Shift
- 일반 키 (A-Z, 0-9, F1-F12 등)

### 미지원
- Windows/Meta 키
- 단일 키 (수정자 없이)

### Electron 형식 변환
```javascript
// 사용자 입력: "Ctrl + Alt + E"
// Electron 형식: "CommandOrControl+Alt+E"

const formatHotkeyForElectron = (hotkey) => {
  return hotkey
    .replace(/\s*\+\s*/g, "+")
    .replace("Ctrl", "CommandOrControl");
};
```

---

## 시스템 트레이

### 클릭 동작 설정
- `ide`: 선호 IDE로 프로젝트 열기
- `terminal`: 프로젝트 경로에서 터미널 열기
- `script`: 첫 번째 즐겨찾기 스크립트 실행

### 메뉴 구조
```
📌 Pinned Project 1
📌 Pinned Project 2
─────────────────────
📁 Other Project 1
📁 Other Project 2
─────────────────────
⚙️ Settings
❌ Quit
```

---

## 참고 링크

- [Electron 문서](https://www.electronjs.org/docs)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)
- [electron-log](https://github.com/megahertz/electron-log)
- [electron-updater](https://github.com/electron-userland/electron-builder/tree/master/packages/electron-updater)
- [Devicon](https://devicon.dev/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Tailwind CSS](https://tailwindcss.com/)
