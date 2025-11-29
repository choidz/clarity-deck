# ClarityDeck 기능 정리

## 프로젝트 관리

### 프로젝트 등록
- **수동 등록**: 새 프로젝트 다이얼로그에서 경로 선택 후 자동으로 프로젝트 정보 감지
- **폴더 스캔**: 지정 폴더 하위의 모든 프로젝트를 자동 감지하여 일괄 등록
- **자동 태그 감지**: 프로젝트 경로 기반으로 언어/프레임워크 태그 자동 생성

### 지원 프로젝트 타입
| 타입 | 감지 파일 | 감지 정보 |
|------|-----------|-----------|
| Node.js | `package.json` | React, Vue, Next.js, NestJS, Electron 등 프레임워크 |
| Flutter/Dart | `pubspec.yaml` | bloc, riverpod, provider, firebase 등 |
| Python | `pyproject.toml`, `requirements.txt` | Django, FastAPI, Flask 등 |
| Rust | `Cargo.toml` | Tauri, Actix, Axum 등 |
| Go | `go.mod` | Gin, Fiber, Echo 등 |
| Java | `pom.xml`, `build.gradle` | Spring Boot, Android 등 |
| C#/.NET | `*.csproj`, `*.sln` | ASP.NET, MAUI, WPF 등 |
| PHP | `composer.json` | Laravel, Symfony 등 |
| Ruby | `Gemfile` | Rails 등 |

### 프로젝트 카드
- 프로젝트 이름, 설명, 태그 배지 표시
- Git 상태 (Clean/Dirty, 브랜치, 마지막 커밋)
- 고정(Pin) 기능으로 상단 고정
- 스캔 버튼으로 상태 새로고침

---

## IDE 실행

### 지원 IDE
- VS Code
- IntelliJ IDEA / WebStorm / PyCharm / Rider
- Android Studio
- Visual Studio
- Xcode
- Eclipse

### 실행 방식
- 프로젝트별 선호 IDE 설정 가능
- 카드의 Open 버튼 클릭 시 해당 IDE로 프로젝트 열기
- IDE CLI가 PATH에 등록되어 있어야 함

---

## 스크립트 관리

### 기능
- 프로젝트별 커스텀 스크립트 등록 (예: `npm run dev`, `flutter run`)
- 스크립트 즐겨찾기(★) 기능
- 스크립트 다이얼로그에서 직접 실행
- 새 터미널 창에서 명령어 실행

### UI
- 명령어가 메인으로 표시 (큰 글씨)
- 라벨은 선택사항 (작은 글씨)
- 실행(▶), 편집, 즐겨찾기, 삭제 버튼

---

## 시스템 트레이

### 기능
- 앱을 닫아도 트레이에 상주
- 프로젝트 목록 빠른 접근
- 트레이 클릭 동작 설정 가능:
  - **IDE**: 선호 IDE로 프로젝트 열기
  - **터미널**: 프로젝트 경로에서 터미널 열기
  - **스크립트**: 첫 번째 즐겨찾기 스크립트 실행

### 전역 단축키
- 설정에서 커스텀 핫키 지정 (예: `Ctrl+Alt+E`)
- 어디서든 앱 창 열기/포커스

---

## 검색 & 필터

### 검색
- 프로젝트 이름, 설명, 태그로 실시간 필터링
- `/` 키로 검색창 포커스
- `Esc` 키로 검색 초기화

### 정렬
- 고정(Pinned) 프로젝트 최상단
- 나머지는 생성일 내림차순

### 보기 모드
- 그리드 보기 (카드형)
- 리스트 보기

---

## 다국어 지원 (i18n)

### 지원 언어
- 한국어 (ko)
- 영어 (en)

### 구현
- `src/locales/` 폴더에 번역 파일
- `LanguageContext`로 전역 상태 관리
- 브라우저 언어 자동 감지
- localStorage에 선택 언어 저장

### 확장
새 언어 추가 시:
1. `src/locales/{code}.ts` 파일 생성
2. `src/locales/index.ts`에 등록

---

## 설정

### 테마
- 라이트/다크 모드 전환
- Tailwind CSS 변수 기반

### 시작 설정
- 앱 시작 시 자동 스캔 옵션

### 전역 단축키
- 커스텀 핫키 설정
- Ctrl, Alt, Shift + 키 조합

### 트레이 클릭 동작
- IDE / 터미널 / 스크립트 중 선택

---

## 데이터 저장

### SQLite 데이터베이스
- 위치: `%APPDATA%/clarity-deck/clarity-deck.db`
- 프로젝트 정보, 상태, 스크립트 저장
- WAL 모드로 성능 최적화

### 자동 마이그레이션
- 기존 localStorage 데이터 자동 이관

---

## 도움말

### 7페이지 가이드
1. 환영 & 주요 기능 소개
2. 헤더 버튼 설명
3. 프로젝트 카드 버튼 설명
4. 스크립트 & 액션
5. Git 상태 설명
6. 시스템 트레이 사용법
7. 키보드 단축키

### 키보드 단축키
| 키 | 동작 |
|----|------|
| `/` | 검색창 포커스 |
| `↑` `↓` | 프로젝트 탐색 |
| `Enter` | 선택한 프로젝트 열기 |
| `Esc` | 검색 초기화 |
