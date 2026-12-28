# 소리숲 파닉스 — Phase 2 static PWA

## 파일
- index.html: 앱 진입점
- styles.css: 웜 오프화이트/아이보리 + 세이지 그린 UI
- app.js: CVC 진단, 단계 잠금 학습, 20분 루틴, 세션 재개, 3단계 필기 UI
- scheduler.js: SRS와 신규/복습 계획
- data/words.json: 실단어 120개와 별도 가짜 단어 4개
- 홈 화면의 가짜 단어 읽기: 가짜 단어는 뜻/품사 없이 별도 모드에서 읽기만 연습하고 SRS 진도에는 포함하지 않음
- manifest.webmanifest, icon.svg: PWA 메타데이터와 아이콘
- service-worker.js: 정적 파일 캐시

## 실행
로컬 파일 더블클릭(file://)이 아니라 정적 HTTP(S) 서버에서 열어야 Service Worker가 작동합니다. GitHub Pages에 업로드할 때는 이 폴더의 파일을 저장소 루트에 그대로 올리면 됩니다.

## 학습 설계
- CVC 진단 6문항: 5/6 이상이면 sh로 진입, 4/6 이하면 보충 2회
- 42 학습일: 120개 실단어, 신규 최대 4개/세션
- 복습 backlog 8개 이상이면 신규 최대 2개, 12개 이상이면 신규 0개
- SRS 정답 간격: +1일 → +3일 → +7일 → +7일, 마지막 확인 성공 시 숙달
- 신규 단어 순서: 규칙 → 읽기 → 뜻 → 그림(그림 이모지가 있는 단어만) → 듣기 → 철자 조합 찾기 → 철자 조립 → 쓰기 → 회상. 복습 단어는 읽기 → 뜻 → 듣기 → 회상.
- 오답이면 다음 단계로 넘어가지 않고 같은 단계에서 다시 시도합니다. 해당 단어에서 한 번이라도 오답이 있으면 마지막 단계 완료 시 다음날 복습을 예약합니다.
- 진행 중인 세션의 현재 단계와 남은 순서를 localStorage에 저장해 새로고침/앱 재실행 후 이어서 합니다.
- 자유 연습과 가짜 단어 연습은 정규 코스 진도와 SRS 예약을 변경하지 않습니다.
- 쓰기 활동: 점선 따라쓰기 → 4선 안 직접 쓰기 → 힌트 없는 독립 쓰기. 각 단계에서 캔버스에 최소 선 길이(25px)를 직접 그려야 다음 단계/완료 버튼이 열립니다. 첫 글자 획순 텍스트 힌트와 시작점/방향 화살표 애니메이션 제공.

## 정확성과 제한
- 발음은 iPadOS/브라우저가 제공하는 Web Speech TTS입니다. 듣기 선택 단계는 음성 재생의 onend 이벤트 후 선택지를 활성화합니다. 실제 원어민 녹음이 아니며 음성·오프라인 가용성을 보장하지 않습니다.
- 필기 캔버스는 손가락/Apple Pencil pointer 입력을 받습니다. 시작점 화살표와 첫 글자 텍스트 힌트는 제공하지만, 알파벳별 전체 획순 애니메이션·자동 필기 인식·자동 채점은 없습니다.
- 그림-단어 매칭은 이모지 그림 단서가 있는 일부 단어에만 표시됩니다. 120개 개별 삽화가 포함된 것은 아닙니다.
- CVC 배치 진단은 읽기 자기확인 방식이며 마이크 기반 발음/읽기 자동 채점은 아닙니다.
- 진도는 브라우저 localStorage에만 저장됩니다. 브라우저 데이터 삭제, 비공개 모드, 저장공간 제한 시 사라질 수 있으며 기기 간 동기화는 없습니다.
- iPad Safari 실기기, Apple Pencil, 오프라인 TTS, Service Worker 오프라인 캐시는 아직 실기기 테스트되지 않았습니다.
- 이 결과물은 PWA이며 네이티브 iOS 앱/IPA가 아닙니다.
- 광고/CDN/외부 추적 스크립트는 포함하지 않았습니다.

## 테스트 전 체크
1. HTTPS 호스팅 후 iPad Safari에서 홈 화면에 추가
2. 세로/가로 회전과 모든 터치 버튼 확인
3. 음성 버튼이 기기에서 재생되는지 확인
4. 네트워크를 끈 뒤 정적 화면/단어 JSON이 열리는지 확인
5. localStorage 저장/새로고침 복원 확인
6. 4선 캔버스 입력, 각 쓰기 단계의 최소 입력 게이트 및 지우기 확인


## ZIP package
- phonics-pwa-v2-source.zip: app source, styles, scheduler, manifest, service worker, icon, README, curriculum, audit.
- phonics-pwa-v2-data.zip: data/words.json only.

Extract the source ZIP first, then extract the data ZIP into the same folder. Keep the data/words.json relative path. The two-archive layout keeps each archive independently verifiable; the individual source files are also stored alongside them in Crosswalk.


## 단어 데이터 정리 v3
- wh 단어 whip은 아동용 어휘 맥락을 고려해 whisk(거품기)로 교체했습니다.
- plant 예문을 "A plant needs water."로 바꾸고, stamp 예문을 "Put a stamp on the letter."로 자연스럽게 수정했습니다.
- 실단어 120개와 가짜 단어 4개 개수는 유지됩니다.
