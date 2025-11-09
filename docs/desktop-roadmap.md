# 데스크톱 패키징 로드맵

현재 코드베이스는 Electron이나 Tauri 어느 쪽에도 쉽게 이식할 수 있습니다. 아래 체크리스트는 Windows/macOS/Linux용 설치형 앱을 만들 때 손봐야 할 부분을 정리한 것입니다.

## 1. 셸 선택

| 항목 | Electron | Tauri |
| --- | --- | --- |
| 설치 용량 | 약 80~150MB | 약 10~25MB |
| 사용 언어 | JavaScript/TypeScript | Rust(백엔드) + JS 프런트 |
| 네이티브 API | Node.js `fs`, `child_process`, `os` 등 | Tauri 명령/플러그인(Rust) + IPC |
| 생태계 | 성숙, 빠른 프로토타이핑 | 가벼운 배포, 우수한 성능 |

빠른 IDE 실행과 JS 친화성을 원하면 Electron부터 시작하고, 최종 배포 크기를 줄이고 싶다면 Tauri를 고려하세요.

## 2. 브라우저 저장소 대체

- 프로젝트 영속화를 담당할 `ProjectRepository` 추상화 계층을 만듭니다.  
- Electron: `app.getPath("userData")` 경로에 JSON 혹은 SQLite DB 저장.  
- Tauri: 동일 스키마를 읽고 쓰는 Rust 명령 작성 또는 Tauri SQLite 플러그인 사용.  
- `src/pages/Index.tsx`는 직접 `localStorage`에 접근하는 대신 이 레이어를 통해 로드/저장하도록 교체합니다.

## 3. 네이티브 명령 연결

- **VS Code 실행** – `code <path>`를 실행하는 명령을 노출(Electron: `child_process.spawn`, Tauri: `tauri::api::process::Command`)하고 오류는 토스트로 되돌립니다.  
- **추가 IDE** – 선호 IDE 실행 파일과 인자를 저장하는 설정 모델을 정의합니다.  
- **알림/사운드** – Electron은 `Notification` + HTML5 Audio, Tauri는 notify 플러그인이나 WebAudio/Rust 사운드 호출을 사용합니다.

## 4. 드래그/고정 정렬

- `@dnd-kit/core` 같은 라이브러리로 드래그 앤 드롭을 구현하고, 드래그 후 프로젝트 ID 순서를 반환받습니다.  
- 정렬 메타데이터를 저장해 재시작 후에도 순서를 유지하고, 고정된 프로젝트는 이동할 수 없도록 별도 플래그를 둡니다.  
- `displayOrder`와 `pinned` 속성을 분리해 로직을 명확히 유지하세요.

## 5. 보기 모드 & 설정

- 전역 설정 스토어(Zustand, Jotai, React Context 등)를 만들어 다음 값을 관리합니다.  
  - 카드/리스트 보기 모드  
  - 테마  
  - 알림 사운드 토글  
  - 기본 IDE 명령  
- 프로젝트와 동일하게 이 설정도 데스크톱 영속 계층과 동기화합니다.

## 6. 패키징 & 배포

- Electron: Vite 빌드를 `electron-builder` 혹은 `electron-forge`로 감싸고 코드 서명·자동 업데이트를 설정합니다.  
- Tauri: `tauri build`를 실행하고 `tauri.conf.json`에서 번들 ID, 업데이트 서버, 서명 인증서를 지정합니다.  
- Windows/macOS 설치 프로그램을 테스트해 VS Code 실행과 파일 시스템 권한이 정상인지 확인하세요.

이 로드맵을 따르면 현행 React UI는 그대로 유지하면서도, 단계적으로 네이티브 기능을 추가해 완성도 높은 데스크톱 앱을 만들 수 있습니다.
