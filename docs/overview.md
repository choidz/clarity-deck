# ClarityDeck 개요

ClarityDeck은 Vite + React(TypeScript) 기반의 프로젝트 대시보드로, 개발자가 로컬 프로젝트를 정리하고 실행 경로를 추적할 수 있게 돕습니다. UI는 Tailwind CSS, shadcn/ui, Radix 컴포넌트로 구성되어 있어 CSS 변수 기반의 라이트/다크 테마를 손쉽게 전환할 수 있습니다.

## 아키텍처 한눈에 보기

- **엔트리 포인트** – `src/main.tsx`에서 `<App />`을 DOM에 렌더링합니다.
- **앱 셸** – `src/App.tsx`가 React Router, TanStack Query Provider, 토스트 시스템(Toaster)을 감싸고 있습니다.
- **주요 페이지** – `src/pages/Index.tsx`가 프로젝트 CRUD, 검색, 고정, 정렬, 다이얼로그 토글, 테마 전환 같은 모든 상태 로직을 담당합니다.
- **프레젠테이션 컴포넌트** – `src/components`의 `ProjectCard`, `ProjectDialog`는 상태 없이 UI만 렌더링하며, 페이지에서 전달된 핸들러로 동작합니다.
- **디자인 시스템** – `tailwind.config.ts`와 `src/index.css`에서 HSL 토큰·그라디언트·섀도를 정의해 웹 혹은 데스크톱 셸 어디에서나 동일한 룩앤필을 유지합니다.
- **유틸리티** – `src/hooks/use-toast.ts`가 제한된 수의 토스트를 관리하는 버스를 제공해 다른 기능들이 재사용합니다.

## 데이터 흐름

1. 첫 렌더링 시 `localStorage`의 `clarity-deck-projects` 키에서 직렬화된 프로젝트를 불러오고, `createdAt`을 `Date` 객체로 복원합니다.
2. 생성/수정/삭제/고정 같은 액션은 React 상태를 갱신하고, 변경된 배열을 다시 `localStorage`에 저장합니다.
3. 검색·고정 정렬은 상태에서 파생된 배열로 계산되어 컴포넌트는 stateless하게 유지됩니다.
4. “VS Code 열기” 같은 액션은 현재 토스트/콘솔 로그만 남기지만, 데스크톱 앱으로 패키징하면 React 트리를 건드리지 않고 네이티브 API를 호출하도록 확장할 수 있습니다.
