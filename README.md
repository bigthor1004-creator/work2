# 부산중앙고등학교 급식 달력

나이스 교육정보 개방 포털에서 부산중앙고등학교의 날짜별 식단을 가져옵니다. 기본 날짜는 한국 시간 기준 오늘입니다.

## GitHub Pages 배포

저장소의 Pages 게시 폴더에 index.html, style.css, app.js, neis.mjs, hero.jpg를 함께 둡니다. 배포 페이지는 브라우저에서 나이스 공개 API를 호출합니다.

## 로컬 실행

Node.js 20 이상이 설치된 환경에서 이 폴더를 열고 다음 명령을 실행합니다.

```powershell
node server.mjs
```

브라우저에서 [급식 달력](http://127.0.0.1:3000)을 엽니다. 나이스 API를 호출할 수 있는 인터넷 연결이 필요합니다.

인증키를 사용하는 경우 서버를 실행하는 PowerShell에서 `$env:NEIS_API_KEY`에 발급받은 키를 설정합니다. 포트 3000을 이미 사용 중이면 `$env:PORT`를 설정할 수 있습니다.

데이터 출처는 [나이스 급식식단정보](https://open.neis.go.kr/portal/data/service/selectServicePage.do?infId=OPEN17320190722180924242823&infSeq=2)입니다. 부산광역시교육청 코드 `C10`과 부산중앙고등학교 코드 `7150107`로 조회합니다. 표지 이미지는 예시 이미지입니다.
