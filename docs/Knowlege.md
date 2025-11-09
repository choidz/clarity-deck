# IDE 관련 메모

## 현재 상태
- 프로젝트 카드는 단일 `Open` 버튼을 노출하며, 프로젝트별로 지정한 기본 IDE 라벨을 표시합니다.  
- Electron 환경에서는 IPC(`clarity:open-ide`)를 통해 IDE를 실행합니다.  
  - macOS: `open -a "<IDE Name>" <path>` 방식으로 앱을 직접 호출.  
  - Windows/Linux: IDE별 CLI(`code`, `idea`, `studio`, `xed`, `devenv`, `eclipse`, `rider`, `pycharm` 등)를 순차적으로 시도.  
- 지원 IDE: VS Code, IntelliJ IDEA, WebStorm, Android Studio, Xcode, Visual Studio, Eclipse, Rider, PyCharm. CLI가 PATH 또는 기본 설치 경로에 있어야 함.
- 브라우저 환경에서 동일 버튼을 누르면 토스트/콘솔 로그만 남도록 폴백합니다.
- 태그 칩은 Devicon CDN의 SVG를 자동으로 시도합니다.  
  - `src/utils/devicon.ts`에서 태그를 slug로 정규화(`react` → `react`, `Next.js` → `nextjs`, `C#` → `csharp`, `C++` → `cplusplus` 등).  
  - `original → plain → line` 순서로 아이콘을 시도하고 모두 실패하면 텍스트만 보여줍니다.
- 프로젝트 상태 스캔 버튼(카드 우측 상단)
  - `ipcMain.handle("clarity:scan-project")` → Git 정보(`git log -1`, `git status`)와 의존성 검사(npm, flutter 등)를 실행.
  - 주요 스택 감지를 위해 루트 파일을 검사:
    - `package.json` → npm (또는 `yarn.lock`, `pnpm-lock.yaml`이 있으면 각각 yarn/pnpm)
    - `pubspec.yaml` → Flutter
    - `requirements.txt`/`pyproject.toml` → pip
    - `build.gradle(.kts)` → Gradle (dependencyUpdates)
    - `Podfile` → CocoaPods
  - 스택별로 알맞은 CLI(`npm outdated`, `yarn outdated`, `flutter pub outdated`, `pip list --outdated`, `./gradlew dependencyUpdates`, `pod outdated`)를 실행해 결과를 저장.
- 전체 스캔 컨트롤
  - 헤더 오른쪽에 있는 체크박스(`시작 시 전체 스캔`)를 켜면 앱 실행 시 모든 프로젝트를 자동 스캔.
  - 체크박스 옆의 `Refresh` 아이콘 버튼을 누르면 즉시 전 프로젝트를 순차적으로 스캔.
  - 스캔 결과는 각 카드의 상태 섹션에 반영되며 localStorage에도 저장됨.
  - 결과(`Project.status`)를 localStorage에 저장하고 “마지막 커밋 · 패키지 업데이트 필요” 배지로 표시.
  - 브라우저 환경에서는 미지원이므로 토스트로 안내.

## 자동 IDE 감지가 어려운 이유
1. **IDE마다 저장 위치/포맷이 다름**  
   - VS Code는 `storage.json`, JetBrains 제품군은 `recentProjects.xml`, Xcode는 별도 plist 등 각기 다르게 관리합니다.  
2. **사용자 권한 문제**  
   - 여러 설정 파일이 샌드박스 권한 없이 열 수 없는 위치에 있기도 합니다.  
3. **실시간 감지 한계**  
   - IDE가 외부에서 열릴 때를 가로채려면 OS 레벨 훅이 필요하며, 구현 난이도가 높습니다.

## 가능했던 방향
- 앱이 직접 IDE를 실행하도록 만들어서, 실행 시점에 IDE 정보를 저장하는 방식은 비교적 단순합니다.  
- 그러나 사용자가 앱 밖에서 IDE를 열면 이를 추적할 방법은 사실상 없습니다.

## 향후 확장 아이디어
1. **수동 동기화**: “VS Code 최근 프로젝트 가져오기” 같은 버튼을 제공하여 특정 IDE의 최근 목록만 읽어오기.  
2. **Electron IPC 실행**: `ipcRenderer.invoke("launch-ide", { ide, path })` 처럼 IDE별 명령어(`code`, `idea`, `xed` 등)를 매핑해 실제 실행까지 맡기기.  
3. **사용자 설정**: 프로젝트 단위로 “기본 IDE”를 선택해 두고 해당 IDE만 실행하도록 제한하기.
- 프로젝트 생성/편집 시 IDE 선택 토글을 제공하여 기본 실행 IDE를 저장합니다.
  - Electron 메인에서 IDE별 실행 로직을 제공하여 저장된 IDE를 바로 실행합니다(설치 경로 또는 CLI가 PATH에 있는 경우).  

### IDE 별 CLI 설정 요약

| IDE 이름 | CLI 커맨드 예시 | 설정 방법 / 비고 |
| --- | --- | --- |
| **VS Code** | `code /path/to/project` | VS Code Command Palette → “Shell Command: Install 'code' command in PATH” (macOS/Linux/Windows) |
| **Android Studio** | `open -a "Android Studio" /path` (macOS)<br>`studio /path` (Win/Linux) | Tools → Create Command-line Launcher → `studio` 생성 |
| **IntelliJ IDEA** | `idea /path` | Tools → Create Command-line Launcher → `idea` 생성<br>macOS: `open -na "IntelliJ IDEA" --args /path` |
| **Visual Studio** | `devenv C:\path\project.sln` | Windows Developer Command Prompt 필요 |
| **Xcode** | `xed /path/project.xcodeproj` | macOS 기본 제공. `open -a Xcode /path`도 가능 |
| **Eclipse** | `eclipse -data /path/workspace -project /path/project` | Workspace 지정 필수. macOS: `open -n /Applications/Eclipse.app --args ...` |
| **PyCharm** | `pycharm /path` | Tools → Create Command-line Launcher (`pycharm`/`charm`) |
| **WebStorm** | `webstorm /path` | Tools → Create Command-line Launcher |
| **Rider** | `rider /path` | macOS: `open -a Rider /path`, 기타 OS는 `rider` CLI |
