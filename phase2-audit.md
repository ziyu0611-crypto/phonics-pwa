# Phase 2 자체 검수 보고서

기준: 기존 `phonics-pwa/words-120-v2.json`, `phonics-pwa/scheduler-v2.js`, `phonics-pwa/curriculum-v2-resolution.md`. 새 파일은 별도 `phonics-pwa-v2/` 폴더에 작성했으며 기존 파일을 덮어쓰지 않았습니다.

## 데이터 자동 점검
- JSON 파싱 성공
- 실단어 120개, 고유 ID 120개, 고유 철자 120개
- 필수 필드 누락 0개
- kind=real, week 1–6, day 1–40 범위 위반 0개
- 신규 학습일 30개에 각 4개씩 배치
- 가짜 읽기 단어 4개는 `pseudowords` 배열에 분리, 실단어 120개 수에 포함하지 않음

## 발견 및 수정
1. Week 6 배치 불일치: 기존 day 40에 rain(ai)이 있어 Day 40의 ur/kn/wr 설명과 충돌. rain을 Day 38, seed를 Day 39, bird를 Day 40으로 이동해 Day 36–40 각 4개로 정합화.
2. 기존 scheduler-v2.js는 SRS 간격이 [1,3,7,14]였지만 숙달 설명은 +7일 확인 후 완료라고 되어 있었습니다. 새 scheduler는 [1,3,7,7]로 수정.
3. 새 앱은 단어별 단계 잠금을 적용합니다. 오답이면 다음 단계로 넘어가지 않고 같은 단계에서 다시 시도합니다. 해당 단어에 오답 이력이 있으면 마지막 단계 완료 시 다음날 due로 기록합니다.
4. 신규 단어는 세션 계획 시 예약하고, activeSession에 현재 단계와 남은 큐를 저장해 새로고침/재실행 후 이어서 진행합니다.
5. 자유 연습은 정규 코스의 신규 예약이나 학습일을 변경하지 않도록 분리.
6. 뜻 선택/철자 조립 활동에서 정답 단어 또는 뜻이 먼저 보이는 노출 문제를 수정.

## 새 앱 구성
- CVC 자기체크 진단 6문항, 5/6 통과 기준, 보충 2회
- 하루 20분 타이머, 신규 최대 4개, 복습 backlog 기반 신규 감축
- 신규 단어 단계: 규칙/읽기/뜻/이모지 그림 매칭(해당 단어만)/듣기/철자 조합 찾기/철자 조립/4선 쓰기/회상
- 복습 단어 단계: 읽기/뜻/듣기/회상
- 쓰기 3단계: 점선 따라쓰기 → 4선 안 직접 쓰기 → 독립 쓰기. 첫 글자 텍스트 획순 힌트와 시작점 화살표 애니메이션
- 첫 글자 획순 텍스트 힌트 및 시작점 표시, pointer 입력
- localStorage 진도, activeSession 현재 단계/큐 저장, 재시작 시 이어하기, SRS
- 오답 시 현재 단계 유지; 한 단어에서 오답이 발생하면 마지막 단계 완료 후 다음날 복습
- iPad 세로·가로 반응형, 주요 터치 버튼 최소 48px
- Service Worker 정적 캐시, 외부 CDN/광고/추적 스크립트 없음

## 코드 검증
- app.js와 scheduler.js를 V8 구문 파서에 통과시켰습니다.
- scheduler 로직 테스트: 간격 [1,3,7,7], 8개 backlog 신규 2개, 12개 backlog 신규 0개, 네 번째 간격 성공 시 숙달.
- 데이터 구조와 Day 36–40 배치 검증 완료.

## 미검증 / 위험
- iPad Safari 세로·가로 실기기 동작 및 Apple Pencil 입력
- iPadOS Web Speech 음성 품질과 오프라인 음성
- Service Worker 오프라인 캐시 실기기 테스트
- 120개 단어의 개별 사전 대조와 교사 최종 검수
- 120개 개별 삽화는 미포함(일부 단어 이모지 시각 단서 사용)
- 필기 자동 인식/자동 채점은 미구현
- 원본 ZIP 내부 앱 코드를 직접 압축 해제해 비교하지 못했으므로 기존 v1 코드의 모든 결함을 검증했다고 주장하지 않음

## 판정
데이터 구조 및 스케줄러 핵심 규칙 검증 통과. 정적 PWA 소스 초안 작성 완료. 브라우저/기기 테스트 전이므로 배포 승인 상태가 아닙니다.


## ZIP package validation
- Created two valid ZIP archives to keep binary transfers independently verifiable: source archive (10 entries; see Crosswalk metadata for current size/hash), data archive 34,622 bytes (1 entry).
- Parsed EOCD and central directory for both archives; every central-directory entry points to a local header and data range inside its archive.
- Extract in this order: source ZIP, then data ZIP into the same folder.


## 가짜 단어 모드 추가
- 홈 화면에 '가짜 단어 읽기' 전용 버튼을 추가했습니다.
- 4개 가짜 단어는 pseudowords 배열에서 별도로 불러오며, 뜻/품사/정답 의미를 붙이지 않습니다.
- 가짜 단어는 읽기 연습과 같은 세션 내 재시도만 제공하고, 정규 120개 SRS/숙달 진도에는 포함하지 않습니다.


## Final static verification (2026-12-28)
- app.js and scheduler.js pass V8 syntax parsing; service-worker.js also passes syntax parsing.
- Verified by source inspection: meaning quiz hides the Korean answer; spelling activity hides the target spelling; meaning distractors exclude the target meaning; free practice does not advance the course day; pseudoword practice is excluded from SRS.
- Confirmed three-stage writing flow, first-letter stroke text hint, animated start-direction arrow, and pointer input hooks are present.
- Confirmed stage lock: wrong answers persist the same current stage; activeSession queue is saved and restored on app start.
- Source ZIP: 10 entries; data ZIP: 1 entry. Parsed both central directories and checked every entry points to an in-file local header/data range. Current size/hash are recorded in Crosswalk file metadata.
- These are static/code-structure tests, not a browser execution or iPad/Apple Pencil test.


## 학습 품질 범위
- CVC placement는 자기확인 진단이며 자동 발음/읽기 채점이 아닙니다.
- 그림-단어 매칭은 이모지 단서가 있는 단어에만 제공됩니다. 120개 전용 삽화는 포함되지 않았습니다.
- 쓰기 시작점 화살표는 짧은 방향 애니메이션, 획순은 첫 글자 텍스트 힌트입니다. 모든 알파벳의 완전한 획순 애니메이션은 구현되지 않았습니다.
- 새로고침 재개는 activeSession 큐/현재 단계 저장으로 설계했으나, 실제 브라우저 종료 후 복원은 아직 브라우저에서 실행 검증하지 않았습니다.


## Final staged-session check
- Mock localStorage write/read restored an activeSession queue whose current stage was meaning.
- Final app.js/scheduler.js/service-worker.js syntax parse passed after stage-lock, resume, and animated-arrow updates.
- The app is still not browser-executed; session restoration has only been verified at scheduler storage-contract level and by source inspection, not in Safari/iPad.


## 단계 완료 조건 보강 (2026-12-28)
- 듣고 고르기 단계: 시작 시 선택지를 비활성화하고 Web Speech utterance의 onend 이벤트를 받은 뒤에만 선택지를 활성화하도록 변경. 음성 API가 없거나 재생 오류가 나면 정답 선택으로 진행하지 않고 오류 안내를 표시.
- 쓰기 단계: 1/3·2/3·3/3 각각 캔버스 선 길이가 최소 25 CSS px 누적돼야 다음 단계/완료 버튼이 활성화. 지우기와 화면 크기 변경은 입력 길이를 초기화.
- 읽기 화면의 음성 재생 실패는 처리해 미처리 Promise rejection을 방지.
- app.js V8 구문 파싱 통과. 브라우저의 실제 음성 onend 및 손가락/Apple Pencil 입력은 아직 iPad 실기기 미검증.
- 제한: 25px 선 길이는 실제 단어를 정확히 썼는지 판별하지 않으며, 캔버스에 일정 길이의 획을 입력했는지만 확인한다. AI 필기 인식/형태 채점은 없음.


## 단어 데이터 소규모 언어 검수 (2026-12-28)
- 중복 예문 검사에서 plant와 seed가 모두 "Plant a seed."를 사용하던 문제를 발견했습니다. plant는 "A plant needs water."로 수정해 중복을 제거했습니다.
- stamp의 부자연스러운 예문 "Put on a stamp."를 "Put a stamp on the letter."로 수정했습니다.
- whip은 실제 단어지만 아동 초급 어휘 맥락을 고려해 whisk(거품기)로 교체하고 품사·뜻·IPA·예문을 함께 갱신했습니다.
- 실단어 수 120개, 고유 철자 120개, 가짜 단어 4개는 유지했습니다.
- 주의: 이는 구조 검사와 눈에 띄는 어휘/예문 교정이며, 120개 전체를 사전·원어민·교사와 개별 검증한 완료 상태는 아닙니다.
