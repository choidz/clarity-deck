# ClarityDeck 로드맵

## 완료된 기능 ✅

### v1.0 - 기본 기능
- [x] 프로젝트 CRUD (생성, 조회, 수정, 삭제)
- [x] 프로젝트 고정(Pin) 기능
- [x] 검색 및 필터링
- [x] 라이트/다크 테마

### v1.1 - 데스크톱 기능
- [x] Electron 패키징
- [x] 다중 IDE 지원 (VS Code, JetBrains, Visual Studio 등)
- [x] 터미널 열기 기능
- [x] Git 상태 스캔 (브랜치, dirty 상태, 마지막 커밋)

### v1.2 - 데이터 고도화
- [x] SQLite 데이터베이스 도입
- [x] localStorage → SQLite 자동 마이그레이션
- [x] 코드 모듈화 (launchers, scanners, managers)
- [x] electron-log 로깅
- [x] 에러 바운더리

### v1.3 - 사용성 개선
- [x] 시스템 트레이 지원
- [x] 전역 단축키 (핫키)
- [x] 자동 업데이트 (electron-updater)
- [x] 그리드/리스트 보기 전환

### v1.4 - 스크립트 & 다국어
- [x] 프로젝트별 커스텀 스크립트 관리
- [x] 스크립트 즐겨찾기 기능
- [x] 트레이 클릭 동작 설정 (IDE/터미널/스크립트)
- [x] 다국어 지원 (한국어/영어)
- [x] 도움말 다이얼로그 개선

### v1.5 - 프로젝트 감지 확장
- [x] 폴더 스캔으로 프로젝트 일괄 등록
- [x] Flutter/Dart 프로젝트 지원
- [x] 프로젝트 생성 시 태그 자동 감지
- [x] 프레임워크/라이브러리 자동 감지

### v1.6 - Git 통합 & UX 개선
- [x] Git 쓰기 작업 (commit, push, pull, fetch)
- [x] 브랜치 전환/조회
- [x] 파일별 stage/unstage
- [x] 변경 파일 diff 미리보기
- [x] 커밋 히스토리 조회
- [x] 드래그 앤 드롭 프로젝트 순서 변경
- [x] IDE 버튼 색상 커스터마이징
- [x] JSON Export/Import 백업

### v1.7 - 프로젝트 관리 개선 ✨ NEW
- [x] 기존 프로젝트 태그 편집 기능
- [x] 태그 추가/삭제 및 재감지 버튼
- [x] 프로젝트 타입별 IDE 자동 추천 (Python→PyCharm, C#→Visual Studio 등)
- [x] IDE 미설치 시 폴백 다이얼로그 (VS Code로 열기 옵션)
- [x] 토스트 메시지 완전 다국어 지원

---

## 진행 예정 🔲

### v1.8 - Docker 통합
Docker Compose 기반 컨테이너 관리 기능

| 기능 | 설명 | 난이도 |
|------|------|--------|
| docker-compose.yml 감지 | 프로젝트에 Docker 아이콘 표시 | 🟢 쉬움 |
| Docker Up/Down | 버튼으로 컨테이너 시작/종료 | 🟢 쉬움 |
| Docker Logs | 터미널에서 로그 확인 | 🟢 쉬움 |
| 컨테이너 상태 | running/stopped 표시 | 🟡 보통 |
| 개별 컨테이너 제어 | 서비스별 시작/중지/재시작 | 🟡 보통 |
| 포트 매핑 표시 | 연결된 포트 정보 | 🟡 보통 |

**구현 방식:**
```typescript
// Docker Compose 감지
const hasDockerCompose = fs.existsSync(path.join(projectPath, 'docker-compose.yml'))
  || fs.existsSync(path.join(projectPath, 'docker-compose.yaml'));

// 기본 명령어
const dockerCommands = {
  up: 'docker-compose up -d',
  down: 'docker-compose down',
  logs: 'docker-compose logs -f',
  ps: 'docker-compose ps --format json'
};
```

**UI 배치:**
- 프로젝트 카드에 Docker 버튼 (docker-compose.yml 있을 때만)
- 컨테이너 실행 중이면 초록색 표시
- 클릭 시 Docker 다이얼로그 열기

---

### v1.9 - 의존성 관리
패키지 업데이트 알림 및 관리

| 기능 | 설명 | 난이도 |
|------|------|--------|
| outdated 감지 | 업데이트 가능한 패키지 목록 | 🟢 쉬움 |
| 업데이트 알림 배지 | 프로젝트 카드에 알림 표시 | 🟢 쉬움 |
| 패키지 목록 조회 | 설치된 패키지 및 버전 | 🟡 보통 |
| 원클릭 업데이트 | 선택한 패키지 업데이트 | 🟡 보통 |
| 보안 취약점 경고 | npm audit 연동 | 🟡 보통 |

**지원 패키지 매니저:**
- npm (package.json)
- yarn (yarn.lock)
- pnpm (pnpm-lock.yaml)
- pip (requirements.txt)
- composer (composer.json)

**구현 방식:**
```typescript
// npm outdated --json 파싱
const outdated = JSON.parse(execSync('npm outdated --json', { cwd: projectPath }));
// { "package-name": { current: "1.0.0", wanted: "1.0.1", latest: "2.0.0" } }
```

---

### v1.10 - 프로젝트 노트 & TODO
프로젝트별 메모 및 작업 관리

| 기능 | 설명 | 난이도 |
|------|------|--------|
| 마크다운 메모 | 프로젝트별 노트 작성 | 🟢 쉬움 |
| 체크리스트 TODO | 작업 목록 관리 | 🟢 쉬움 |
| 북마크/링크 저장 | 관련 URL 저장 (Jira, Figma 등) | 🟢 쉬움 |
| 코드 스니펫 | 자주 쓰는 코드 저장 | 🟡 보통 |

**DB 스키마 추가:**
```sql
CREATE TABLE project_notes (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  type TEXT NOT NULL, -- 'note', 'todo', 'link', 'snippet'
  content TEXT,
  metadata TEXT, -- JSON (url, language, checked 등)
  created_at TEXT,
  updated_at TEXT,
  FOREIGN KEY (project_id) REFERENCES projects(id)
);
```

---

### v2.0 - 내장 터미널 (Major)
앱 내에서 터미널 실행

| 기능 | 설명 | 난이도 |
|------|------|--------|
| xterm.js 통합 | 웹 기반 터미널 에뮬레이터 | 🟡 보통 |
| node-pty 연동 | 실제 쉘 프로세스 연결 | 🟡 보통 |
| 탭 지원 | 여러 터미널 탭 | 🟡 보통 |
| 프로젝트별 자동 cd | 프로젝트 경로로 시작 | 🟢 쉬움 |

**필요 패키지:**
```json
{
  "xterm": "^5.3.0",
  "xterm-addon-fit": "^0.8.0",
  "node-pty": "^1.0.0"
}
```

---

### v2.1 - GitHub/GitLab 연동
원격 저장소 연동

| 기능 | 설명 | 난이도 |
|------|------|--------|
| PR 목록 조회 | 열린 PR 표시 | 🟡 보통 |
| 이슈 목록 | 할당된 이슈 표시 | 🟡 보통 |
| CI/CD 상태 | Actions/Pipeline 결과 | 🟡 보통 |
| OAuth 인증 | GitHub/GitLab 로그인 | 🔴 어려움 |

**API 연동:**
```typescript
// GitHub REST API
const octokit = new Octokit({ auth: token });
const { data: prs } = await octokit.pulls.list({ owner, repo, state: 'open' });
```

---

### v2.2 - 클라우드 동기화
설정 및 프로젝트 목록 동기화

| 기능 | 설명 | 난이도 |
|------|------|--------|
| GitHub Gist 동기화 | 설정을 Gist에 저장 | 🟡 보통 |
| Supabase 연동 | 실시간 동기화 | 🔴 어려움 |
| 수동 Export/Import | JSON 파일로 백업 | ✅ 완료 |

---

## 아이디어 풀 💡

### 생산성
- [ ] 최근 사용 프로젝트 우선 표시 (사용 빈도 기반)
- [ ] 프로젝트 사용 통계 대시보드
- [ ] 작업 타이머/포모도로
- [ ] 키보드 단축키 강화

### 통합
- [ ] Jira/Linear 이슈 연결
- [ ] Slack/Discord 알림
- [ ] 데이터베이스 뷰어 (SQLite 간단 조회)
- [ ] API 테스트 도구

### UI/UX
- [ ] 커스텀 테마 색상
- [ ] 프로젝트 아이콘 커스터마이징
- [ ] 위젯/대시보드 레이아웃
- [ ] 프로젝트 그룹/폴더 기능

### 고급
- [ ] 원격 서버 SSH 연결
- [ ] 플러그인 시스템
- [ ] 프로젝트 템플릿 (스캐폴딩)
- [ ] 환경 변수 관리 (.env 편집기)

---

## 우선순위 가이드

### 당장 구현 가능 (기존 코드 재사용)
1. **Docker 기본** - 스크립트 실행 구조 활용
2. **의존성 outdated** - 스캐너 구조 활용
3. **프로젝트 노트** - DB 구조 활용

### 중간 난이도
4. **내장 터미널** - xterm.js + node-pty
5. **GitHub 연동** - REST API

### 장기 과제
6. **클라우드 동기화** - 인증 시스템 필요
7. **플러그인 시스템** - 아키텍처 설계 필요

---

## 기여 방법

1. GitHub Issues에서 원하는 기능 요청
2. PR로 직접 기여
3. 버그 리포트 및 피드백
