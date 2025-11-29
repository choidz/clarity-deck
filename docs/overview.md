# ClarityDeck 개요

ClarityDeck은 Electron + Vite + React(TypeScript) 기반의 프로젝트 런처 데스크톱 앱입니다. 개발자가 여러 프로젝트를 한 곳에서 관리하고, IDE를 빠르게 실행하며, Git 상태를 모니터링하고, 커스텀 스크립트를 실행할 수 있게 돕습니다.

## 주요 기능

- **프로젝트 관리**: 프로젝트 등록, 편집, 삭제, 고정
- **다중 IDE 지원**: VS Code, JetBrains 제품군, Visual Studio, Xcode, Android Studio 등
- **Git 상태 모니터링**: 브랜치, dirty 상태, 마지막 커밋 시간 표시
- **커스텀 스크립트**: 프로젝트별 스크립트 등록 및 실행
- **폴더 스캔**: 지정 폴더 하위의 프로젝트 자동 감지 및 일괄 등록
- **시스템 트레이**: 빠른 프로젝트 접근 및 설정 가능한 클릭 동작
- **전역 단축키**: 어디서든 앱을 열 수 있는 핫키 설정
- **다국어 지원**: 한국어/영어 UI 지원
- **자동 업데이트**: electron-updater를 통한 자동 업데이트

## 아키텍처

```
clarity-deck/
├── electron/                    # Electron 메인 프로세스
│   ├── main.mjs                 # 앱 초기화, 창 관리
│   ├── preload.mjs              # IPC API 노출
│   ├── database.mjs             # SQLite 데이터베이스
│   ├── ipc-handlers.mjs         # IPC 핸들러 등록
│   ├── launchers/               # IDE 런처 모듈
│   ├── scanners/                # Git/의존성 스캐너
│   └── managers/                # 트레이, 터미널, 스크립트 등 관리자
│
├── src/                         # React 프론트엔드
│   ├── main.tsx                 # 엔트리 포인트
│   ├── App.tsx                  # 앱 셸 (Router, Provider)
│   ├── pages/Index.tsx          # 메인 대시보드
│   ├── components/              # UI 컴포넌트
│   ├── contexts/                # React Context (언어 등)
│   ├── locales/                 # 다국어 번역 파일
│   └── types/                   # TypeScript 타입 정의
│
└── docs/                        # 문서
```

## 데이터 흐름

1. **저장소**: SQLite 데이터베이스 (`%APPDATA%/clarity-deck/clarity-deck.db`)
2. **IPC 통신**: 렌더러 ↔ 메인 프로세스 간 `window.clarityDeck` API 사용
3. **상태 관리**: React useState + useEffect로 로컬 상태 관리
4. **언어 설정**: LanguageContext + localStorage 저장

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | Electron 35+ |
| 프론트엔드 | React 18, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui, Radix |
| 데이터베이스 | SQLite (better-sqlite3) |
| 로깅 | electron-log |
| 업데이트 | electron-updater |

## 지원 플랫폼

- Windows (NSIS 설치 파일)
- macOS (DMG)
- Linux (AppImage)
