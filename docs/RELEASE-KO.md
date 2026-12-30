# 4.5 운영 전 확인 — risingstar-43d12

**이 문서와 조회 도구는 배포하거나 유료 기능을 활성화하지 않는다.** 명령은 Linux/macOS 또는 Cloud Shell, Node 24, Java 21 기준. 개발 브랜치에서 검증한 동일 커밋을 사용한다.

## 1. 빌드와 격리 검증

```sh
npm ci
npm --prefix functions ci
npm test
npm run build
npm run test:release
npm run test:firebase
```

GitHub Actions에서 같은 SHA의 Chrome 테스트까지 확인한다. 게임 테스트 성공과 운영 환경 준비는 다르다. 계정 격리, 출석 보상, 거부 규칙은 demo-risingstar에서만 테스트한다.

## 2. 이미지와 운영 빌드

최초 1회만 JPG 원본을 변환하지 말고 등록한다. `npm run gear:import -- "원본 JPG 경로"` 실행 후 public/gear72.jpg만 Git에 추가하고 CI를 재확인한다. 다른 시트는 이미지 검수 후 승인 해시도 변경한다.

```sh
export GCLOUD_PROJECT=risingstar-43d12 VITE_TARGET=live
read -rs -p 'Firebase web API key: ' VITE_FIREBASE_API_KEY; echo
export VITE_FIREBASE_API_KEY
npm run release:check
```

웹 키만 사용한다. Admin SDK 키와 개인 토큰은 브라우저 또는 Git에 넣지 않는다. 운영 배포는 별도 승인 대상이다. Functions만 단독 배포하면 Hosting 사전 검사가 실행되지 않으므로 위 검사를 생략하지 않는다.

## 3. 데이터 보호와 장애 대응

권한 있는 운영자가 `node scripts/ops-readiness.mjs`로 읽기 전용 점검한다. UNKNOWN은 확인 실패, REVIEW는 조건 불충족이다. 서울 외 리전이면 실제 DB 위치에 맞게 조회 지역을 확인하고 기존 DB를 삭제하지 않는다. 백업·모니터링은 비용을 검토하고 승인 후 콘솔에서 설정한다.

- Firestore 삭제 방지, 일일 백업 및 보존 기간(예: 7일)을 확인한다. 가장 최근 백업을 별도 DB로 복원해 saves, receipts, adminLogs 표본을 대조한다. 관리자 슬롯 백업은 전체 백업이 아니다.
- Cloud Monitoring에서 Cloud Run 서비스별 5xx 비율, 응답 지연, Firebase 호출 오류 및 Firestore 사용량을 점검한다. 알림 채널로 테스트 메시지를 수신해야 한다. 정책 존재 검사만으로 실제 알림 전달은 검증되지 않는다.
- 인증 도메인, 예산 알림, 관리자 계정과 일반 계정의 권한 분리, 계정 정지 및 재화 감사 기록, 데이터 처리 고지와 구단·선수 데이터 이용 조건을 확인한다.
- 공개 직전 배포 SHA, Hosting 이전 릴리스, Functions 이전 소스, Firestore 기존 규칙을 기록한다. 장애 시 운영 콘솔 점검 모드 → Hosting 이전 버전 복귀 → 호환성을 확인한 Functions/규칙 복구 순서로 진행한다. Hosting 복귀만으로 DB나 서버가 복원되지는 않는다. 중복 보상과 저장 충돌을 재검증한 뒤 점검을 해제한다.
