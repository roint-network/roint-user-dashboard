// Docs in Korean. Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "ROInt 시작하기",
      description: "한곳에 모두 담았습니다. ROInt가 무엇인지, 이번 공개 베타에서 무엇이 동작하는지, 그리고 ESP32와 MQ-135로 브라우저에서 실시간 센서 값을 보기까지의 과정입니다.",
      sections: {
        "what-is-roint": {
          title: "ROInt란",
          paragraphs: [
            "ROInt(Real-time Olfactory Intelligence Network)는 저비용 전자 코로 이루어진 전 세계 네트워크를 만드는 오픈 소스 프로젝트입니다. 세 계층이 함께 동작합니다. ROInt Node(가스 센서가 달린 ESP32)가 측정값을 모으고, Peaq 블록체인이 각 노드에 검증 가능한 신원을 부여하고 보상을 기록하며, 공개 AI 연구가 검토된 데이터를 냄새를 인식하는 모델로 바꿉니다.",
            "그 뒤에 있는 연구 질문은 이것입니다. 저렴하고 제각각인 센서들로 이루어진 네트워크가 기기, 장소, 시간을 넘어 냄새를 믿을 만하게 인식할 수 있을까?",
          ],
        },
        "what-is-a-node": {
          title: "ROInt Node란",
          paragraphs: [
            "ROInt Node는 물리적인 센서 장치입니다. ESP32와 그 센서(현재는 MQ-135와 MQ-3, 나중에는 소음 등 다른 모듈)로 이루어지며, 환경을 측정하거나 샘플을 기록하기 위해 어딘가에 설치됩니다. 처음 부팅할 때 칩이 개인 키를 만들고, 이 키는 칩 밖으로 나가지 않습니다. 노드 ID는 이 키에서 나오므로 같은 보드는 항상 같은 노드입니다. 노드가 보내는 모든 측정값은 이 키로 서명되며, 노드를 등록한 지갑에 속합니다.",
            "블록체인에서 \"노드\"는 보통 체인을 운영하는 컴퓨터를 뜻합니다. ROInt Node는 그렇지 않습니다. DePIN 의미의 데이터 노드로서 현실 세계의 측정값을 제공하고, Peaq 블록체인(Peaq 자체 검증자가 운영)이 그 데이터의 증명과 노드의 온체인 신원을 보관합니다.",
          ],
          bullets: [
            "하는 일: 공기(나중에는 소음도)를 측정하고, 칩 키로 모든 측정값에 서명하고, ROInt 네트워크에 업로드하고, 익스플로러에 표시되며, 소유자를 위해 테스트 보상(tROINT)을 받습니다.",
            "하지 않는 일: 블록체인 저장이나 검증, 블록 생성, 합의 투표, 자금 보관을 하지 않으며 자체 토큰이나 가스도 필요하지 않습니다.",
            "ROInt 네트워크 서버가 모든 서명과 데이터 품질을 확인하고, 데이터를 저장하고, Peaq 위의 증명으로 봉인합니다.",
            "노드의 주인은 내 지갑입니다. 지갑이 노드를 등록하고, 변경(이름, 용도, 이전)에 서명하고, 보상을 받습니다.",
          ],
          callout: "한마디로 ROInt Node는 고유한 암호학적 신원을 가진 내 센서 상자입니다. 검증자, 채굴자, 풀 노드가 아닙니다.",
          links: ["용어집"],
        },
        "beta-status": {
          title: "공개 베타에서 동작하는 것",
          bullets: [
            "기여자 앱에서 실제 ESP32 + MQ-135 / MQ-3로 참여: 배선도 생성, 브라우저에서 펌웨어 설치, 하드웨어 검증, 지갑으로 등록, 노드 이름과 아바타.",
            "지갑 하나에 여러 노드, 노드마다 자체 센서. 노드는 이름을 바꾸고, USB로 관리(Wi-Fi, 펌웨어, 위치)하고, 두 번의 서명으로 다른 지갑에 이전할 수 있습니다.",
            "10초마다 서명된 업로드가 익스플로러, 노드 페이지, 앱으로 실시간 전송됩니다.",
            "펌웨어 0.4.2(현재): Wi-Fi 없이 약 12시간 동안 서명된 측정값을 보관하는 오프라인 버퍼, 휴대폰으로 Wi-Fi를 바꿀 수 있는 설정용 핫스팟(BOOT 길게 누르기), 안내형 샘플 세션, 서버 인증서를 확인하는 업로드.",
            "테스트 보상: 유효한 업로드당 0.01 tROINT(노드당 하루 최대 50), 등급, 연속 기록, 업적, 하나의 공개 리더보드. 전체 계산은 보상과 트랜잭션 문서를 참고하세요.",
            "AI: 냄새 이벤트 자동 감지와, 소유자의 라벨로 학습한 공개 모델.",
            "증명: 업로드는 Merkle 루트로 봉인되어 Peaq로 전송되고, 끝난 하루치는 공개 CSV로 발행되며 그 해시(그리고 고정된 경우 IPFS 주소)가 온체인에 기록됩니다.",
            "신원: 온체인 NodeRegistry 컨트랙트가 각 칩 고유의 P-256 서명을 확인합니다. 선택 사항인 카메라 인증을 받으면 노드에 파란 체크 표시가 붙습니다.",
            "참여 방법은 두 가지: 환경 모니터링(한 번만 설정) 또는 샘플 수집(이름 붙인 샘플을 안내에 따라 서명된 상태로 기록하고 무결성과 물리적 타당성을 확인), 둘 다도 가능합니다.",
            "Peaq Agung 온체인: 데이터 증명, NodeRegistry, 앱(Rewards)에서 청구하는 일일 tROINT 보상 루트.",
          ],
        },
        "what-you-need": {
          title: "준비물",
          bullets: [
            "클래식 ESP32 또는 ESP32-S3 개발 보드와 USB 데이터 케이블(충전 전용 케이블은 안 됩니다).",
            "MQ-135(또는 MQ-3) 아날로그 가스 센서 모듈.",
            "센서 히터용 정전압 5 V 전원, 그리고 센서마다 저항 두 개: 12 kΩ와 20 kΩ.",
            "데스크톱 컴퓨터의 Chrome 또는 Edge(Web Serial 필요).",
            "선택: 테스트넷에 참여하기 위한 MetaMask 같은 EVM 지갑.",
          ],
        },
        path: {
          title: "5단계 과정",
          steps: [
            {
              title: "하드웨어 고르기",
              detail: "앱을 열고(Launch app → Add node) Classic ESP32 또는 ESP32-S3를 고른 다음, MQ-135와 MQ-3 중 하나 또는 둘 다를 고릅니다.",
            },
            {
              title: "배선하기",
              detail: "내 부품에 맞게 생성된 배선도를 따릅니다. 5 V 전원을 VCC에, 접지를 공통으로, 그리고 AOUT에서 표시된 GPIO로 12 kΩ / 20 kΩ 분압 회로를 연결합니다.",
            },
            {
              title: "연결하고 테스트",
              detail: "USB를 꽂고 Connect를 누릅니다. 보드에 다른 펌웨어가 있다면 브라우저에서 ROInt 노드 펌웨어를 설치하고, 각 센서가 좋은 신호를 보일 때까지 실시간 측정값을 지켜봅니다.",
            },
            {
              title: "이름 짓고 등록",
              detail: "노드에 이름과 아바타를 정합니다(선택). 보드가 자체 개인 키로 일회용 챌린지에 서명하고(하드웨어 검증), 내 지갑이 서명해 노드를 등록합니다. 노드 ID와 QR 카드가 발급됩니다.",
            },
            {
              title: "가동",
              detail: "2.4 GHz Wi-Fi 정보를 입력합니다. 네트워크가 첫 서명 업로드를 받으면 확인 창이 노드 페이지를 엽니다. 노드는 10초마다 업로드하며 국가와 도시와 함께 익스플로러에 표시됩니다.",
            },
          ],
          links: ["네트워크 참여", "실시간 데이터 보기"],
        },
        wiring: {
          title: "MQ-135 배선",
          image: {
            alt: "클래식 ESP32 DevKit에 배선한 MQ-135 모듈: VCC는 별도 5 V 전원, AO는 12 kΩ / 20 kΩ 분압 회로를 거쳐 GPIO 34, 모든 접지 연결",
            caption: "클래식 ESP32 DevKit의 GPIO 34에 MQ-135 하나. 두 번째 센서는 GPIO 35에 같은 회로를 반복합니다. 전원을 넣기 전에 모듈의 핀 표기를 확인하세요.",
          },
          bullets: [
            "센서 VCC → 외부 정전압 5 V. ESP32는 USB로 전원을 공급합니다. 보드의 5 V/VIN 핀으로 역급전하지 마세요.",
            "센서 GND, 전원 음극, ESP32 GND → 모두 연결. 공통 접지가 없으면 측정값은 의미가 없습니다.",
            "센서 AOUT → 12 kΩ → GPIO 34, GPIO 34 → 20 kΩ → GND. 5 V에서 핀 전압은 약 3.1 V로 ESP32 한계 안에 들어갑니다.",
            "DOUT은 연결하지 않습니다. 두 번째 센서는 자체 분압 회로로 GPIO 35에 똑같이 연결합니다.",
          ],
          callout: "모듈이 이미 AOUT을 3.3 V로 제한한다면 먼저 측정하고 분압 회로를 하나 더 넣지 마세요. 측정값이 4095에 고정된다면 핀이 한계이거나 그 이상이라는 뜻입니다. 분리한 뒤 분압 회로를 다시 확인하세요.",
        },
        "reading-output": {
          title: "출력 읽기",
          paragraphs: [
            "USB로 연결하면 노드 펌웨어가 2초마다 측정값 하나당 JSON 한 줄을 출력합니다(참여 과정에서 실시간으로 보여 주며, 115200 baud의 시리얼 모니터도 사용할 수 있습니다). Wi-Fi로는 같은 값을 10초마다 노드 키로 서명해 업로드합니다.",
            "adc_raw는 12비트 ADC 값(0–4095)이고 adc_pin_mv는 ESP32 핀의 전압입니다. 값이 높을수록 MQ-135가 반응하는 가스(알코올 증기, 암모니아, 연기 등)가 많다는 뜻입니다. 보정되지 않은 원시 값이며 ppm, AQI, 안전 경보가 아닙니다.",
          ],
        },
        troubleshooting: {
          title: "문제가 생기면",
          bullets: [
            "포트 선택 창에 보드가 보이지 않음: 데이터 케이블을 쓰고 보드 칩에 맞는 USB-시리얼 드라이버(CP210x 또는 CH340)를 설치하세요.",
            "펌웨어 설치가 실패하거나 멈춤: 연결되는 동안 보드의 BOOT 버튼을 누르고 있다가 놓으세요.",
            "포트 사용 중: 보드를 쓰고 있는 Arduino IDE, PlatformIO 또는 다른 시리얼 모니터를 닫으세요.",
            "측정값이 0에 가까움: GPIO가 틀렸거나 AOUT이 연결되지 않았습니다. 4095에 고정됨: 분압 회로가 없습니다. 즉시 분리하세요.",
            "처음 몇 분 동안 값이 흔들림: 정상적인 히터 예열입니다. MQ 센서는 안정된 값을 내려면 긴 에이징이 필요합니다.",
          ],
          links: ["문제 해결 더 보기"],
        },
        "network-details": { title: "네트워크 정보", callout: "이 사이트는 지갑에 공개 주소만 요청합니다. 시드 문구나 개인 키는 절대 공유하지 마세요." },
        "go-further": {
          title: "더 알아보기",
          bullets: [
            "하드웨어와 펌웨어: 보드 선택, BME688 노드 설계, 펌웨어 동작 방식.",
            "데이터와 검증: 계획된 데이터 스키마, 품질 검사, 출처.",
            "연구: 열린 질문, 샘플링 프로토콜, 모델을 공정하게 평가하는 방법.",
            "기여: 코드, 하드웨어, 연구, 문서, 번역 모두 환영합니다.",
          ],
          links: ["내 노드, 이름, 소유권", "보상과 트랜잭션", "데이터 출처와 온체인 증명", "하드웨어 설정", "연구 질문", "기여하는 방법"],
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "빠른 시작",
      description: "1분 안에 ROInt Open API에 첫 요청을 보내 보세요. 키도 가입도 필요 없습니다.",
      body: `ROInt Open API는 네트워크가 만들어 내는 모든 것을 제공합니다. ROInt Node와 그 원시 센서 측정값, Peaq 위의 Merkle 증명이 붙은 서명된 업로드, 일일 공개 데이터셋, 보상, AI 모듈입니다. 무료이고 공개되어 있으며 CORS를 지원하므로 서버, 노트북, 브라우저 어디서든 호출할 수 있습니다.

기본 URL은 \`https://roint.network/v1\`입니다.

## 1. API 호출하기 {#1-call-the-api}

키는 필요 없습니다. 네트워크 요약을 요청해 보세요.

\`\`\`bash curl
curl https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network");
const { data } = await response.json();
console.log(data);
\`\`\`

\`\`\`python Python
import requests

data = requests.get("https://roint.network/v1/network").json()["data"]
print(data)
\`\`\`

모든 응답은 JSON이며 결과는 \`data\` 아래에 있습니다. 목록에는 \`page\` 객체도 있고, 오류일 때는 대신 \`error\` 객체가 옵니다. [응답과 오류](/developers/responses)를 참고하세요.

## 2. 노드 목록과 데이터 읽기 {#2-list-nodes-and-read-their-data}

지금 온라인인 노드를 나열한 다음, 그중 하나에 최근 24시간의 측정값을 요청합니다.

\`\`\`bash curl
curl "https://roint.network/v1/nodes?online=true&limit=5"
curl "https://roint.network/v1/nodes/302babc01a8f7d64/readings?sensor=MQ-135"
\`\`\`

\`\`\`js JavaScript
const BASE = "https://roint.network/v1";
const { data: nodes } = await (await fetch(\`\${BASE}/nodes?online=true&limit=5\`)).json();
const { data: readings } = await (await fetch(\`\${BASE}/nodes/\${nodes[0].id}/readings?sensor=MQ-135\`)).json();
console.log(nodes[0].name, readings.at(-1));
\`\`\`

\`\`\`python Python
from roint import Client   # pip install roint

roint = Client()
node = next(roint.nodes(online=True))
for reading in roint.readings(node["id"], sensor="MQ-135"):
    print(reading["ts"], reading["raw"])
\`\`\`

측정값은 MQ 가스 센서의 **보정되지 않은 원시** 값입니다. 농도가 아니라 시간과 장소에 따른 변화를 비교하는 데 사용하세요.

## 3. 무료 키 받기 {#3-get-a-free-key}

키 없이도 분당 30건을 요청할 수 있습니다. 분당 300건을 쓰려면 [API 키](/app/api)에서 지갑으로 로그인하고(서명 한 번, 이메일 없음) 키를 \`X-API-Key\` 헤더에 담아 보내세요.

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

[API 키](/developers/authentication)와 [요청 한도](/developers/rate-limits)를 참고하세요.

## 4. 믿지 말고 검증하세요 {#4-verify-don-t-trust}

ROInt가 다른 점은 우리 서버를 믿을 필요가 없다는 것입니다. 모든 업로드에는 Peaq 블록체인에 기록된 루트까지 이어지는 Merkle 증명이 붙고, 일일 데이터셋마다 해시가 온체인에 있습니다. [측정값 직접 검증하기](/developers/guides/verify-reading)에서 약 20줄로 전체 검증 과정을 보여 줍니다.

## 다음 단계 {#next-steps}

- [핵심 개념](/developers/nodes-and-readings): 노드, 업로드, 증명, 데이터셋이 어떻게 맞물리는지.
- [API 레퍼런스](/developers/reference): 브라우저에서 바로 요청해 볼 수 있는 모든 엔드포인트.
- [Python SDK](/developers/sdk-python)와 [TypeScript SDK](/developers/sdk-typescript).`,
    },
  },
};

export default t;
