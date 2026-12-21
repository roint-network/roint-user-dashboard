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
    "hardware": {
      title: "하드웨어 설정",
      description: "센서 노드를 계획하고, 조립하기 전에 전기적·연구상의 한계를 확인하세요.",
      sections: {
        "supported-configurations": {
          title: "현재 프로토타입",
          image: {
            alt: "클래식 ESP32 DevKit에 배선한 MQ-135 모듈: VCC는 별도 5 V 전원, AO는 12 kΩ / 20 kΩ 분압 회로를 거쳐 GPIO 34, 모든 접지 연결",
            caption: "클래식 ESP32에 센서 하나. 참여 과정에서 내 보드, 센서, 핀에 맞춰 이 배선도를 그려 줍니다. 전원을 넣기 전에 모듈의 핀 표기를 확인하세요.",
          },
          paragraphs: [
            "ROInt 노드 펌웨어(0.4.2)는 MQ-135 / MQ-3 아날로그 센서를 한두 개 연결한 클래식 ESP32 또는 ESP32-S3에서 동작합니다. 원시 ADC 값과 ADC 핀의 밀리볼트를 보고하고, 모든 측정값에 칩 고유의 키로 서명해 Wi-Fi로 업로드합니다. 보정된 가스 농도를 제공하지 않으며 인증된 안전 장비가 아닙니다.",
          ],
        },
        "candidate-parts": {
          title: "연결 점검 목록",
          bullets: [
            "클래식 ESP32에서 배선도는 센서 하나에 GPIO 34(ADC1)를, 선택 사항인 두 번째 센서에 GPIO 35를 씁니다. 브라우저에서 지원되는 다른 ADC1 핀을 고를 수도 있습니다.",
            "사용하는 센서 모듈에 맞는 용량의 별도 정전압 5 V 전원을 쓰고, ESP32는 따로 전원을 공급하세요. 센서 접지, 전원 음극, ESP32 접지를 함께 연결합니다.",
            "5 V 아날로그 출력에는 채널마다 ADC 앞에 12 kΩ 직렬 / GND로 20 kΩ 분압 회로를 넣으세요. ADC 쪽 전압이 3.3 V 이하인지 확인하세요. 먼저 모듈을 확인하고, 이미 제한된 출력을 한 번 더 분압하지 마세요.",
            "DOUT은 사용하지 않습니다. 센서 모듈과 보드의 리비전을 기록하고 제조사가 정한 예열 시간을 지키세요. 원시 ADC 값은 ppm, AQI, 위험 판정이 아닙니다.",
            "펌웨어를 설치하면 ESP32에 있던 프로그램과 데이터가 지워집니다. 다시 써도 되는 보드만 사용하세요.",
          ],
          links: ["참여 과정 열기"],
        },
        "module-differences": {
          title: "정확한 모듈이 중요한 이유",
          paragraphs: [
            "센서 칩과 브레이크아웃 모듈은 서로 바꿔 부를 수 있는 것이 아닙니다. 모듈마다 레귤레이터, 레벨 변환, 핀 표기, 아날로그 출력 범위가 다를 수 있습니다. MQ 계열 모듈은 히터 전원도 필요하며, ESP32 입력에 바로 연결하기에 안전하지 않은 전압을 낼 수 있습니다. 연결을 설계하기 전에 사용하는 보드와 모듈의 데이터시트를 확인하세요.",
          ],
        },
        "electrical-safety": {
          title: "전기 안전",
          paragraphs: [
            "조립하기 전에 로직 전압, 센서 모듈 요구 사항, 핀 배치, 히터 전류, 출력 레벨을 제조사 문서와 대조하세요. 정체를 모르는 모듈의 출력을 ESP32 입력에 직접 연결하지 마세요. 시험에 사용한 보드와 모듈의 정확한 리비전을 기록하세요.",
          ],
          callout: "BME688은 하드웨어 로드맵에 있으며, 현재 노드 펌웨어는 MQ-135와 MQ-3를 지원합니다. 어떤 모듈이든 전원을 넣기 전에 전압과 핀 표기를 확인하세요.",
        },
      },
    },
    "firmware": {
      title: "펌웨어와 노드 소프트웨어",
      description: "roint-node 펌웨어: 기기 키, USB 프로토콜, 서명된 업로드.",
      sections: {
        overview: {
          title: "모든 노드에 하나의 펌웨어",
          paragraphs: [
            "참여 과정은 브라우저에서 바로 클래식 ESP32나 ESP32-S3 보드에 roint-node를 설치합니다. 같은 펌웨어가 지원되는 어느 아날로그 핀에서든 MQ-135 / MQ-3 센서 한두 개를 처리합니다.",
          ],
          bullets: [
            "기기 신원: 처음 부팅할 때 하드웨어 난수 생성기로 P-256 키를 만들어 플래시에 저장합니다. 노드 ID는 SHA-256(공개 키)의 앞 8바이트입니다.",
            "하드웨어 검증: 서버가 보낸 일회용 챌린지에 USB로 서명합니다.",
            "실시간 테스트: 2초마다 원시 측정값을 USB로 출력합니다.",
            "서명된 업로드: 10초마다 X-ROInt-Signature 헤더(본문 그대로의 SHA-256에 대한 DER 형식 ECDSA)와 함께 측정값을 POST합니다.",
            "실제 시각(0.3): NTP로 시계를 맞추고 업로드마다 measured_at을 붙여, 측정값이 측정된 순간을 유지합니다.",
            "오프라인 버퍼(0.3): 업로드가 되지 않으면 30초마다 측정값에 서명해 플래시에 저장하고(약 12시간), 나중에 가장 오래된 것부터 보냅니다. 네트워크는 최대 24시간 늦은 버퍼 측정값까지 받습니다.",
            "설정용 핫스팟(0.3): BOOT를 3초 누르면(또는 Wi-Fi 설정 없이 켜면) ROInt-xxxxxx라는 Wi-Fi 네트워크가 열리고, 휴대폰으로 새 네트워크를 고르는 설정 페이지가 나옵니다. 여기서는 Wi-Fi만 바꿀 수 있으며 10분 뒤에 닫힙니다.",
            "샘플 세션(0.4): 노드가 평소 업로드에 대한 응답에서 안내형 기록을 받아 1 Hz로 기록하고 전체 기록에 서명합니다.",
            "안정성 수정(0.4.1): 이전 버전은 업로드 직후 멈추고(재시작 사유 panic 또는 watchdog) 약 10초마다 다시 시작될 수 있었습니다. USB로 업데이트하세요. 노드 ID는 그대로입니다.",
            "보안(0.4.2, 현재): roint.network로 업로드할 때 서버 인증서를 확인하므로 악의적인 Wi-Fi가 네트워크를 사칭할 수 없고, Wi-Fi가 끊겨도 설정용 핫스팟이 저절로 열리지 않습니다. USB로 업데이트하세요. 노드 ID는 그대로입니다.",
          ],
        },
        "keep-your-id": {
          title: "업데이트해도 노드 ID는 유지됩니다",
          paragraphs: [
            "노드의 키는 펌웨어 업데이트가 건드리지 않는 플래시 영역(0x9000의 NVS)에 있어서, 업데이트해도 같은 노드, 이름, 보상, 기록이 유지됩니다. 다른 펌웨어가 설치된 보드에 설치할 때만 키가 지워지고 새 노드가 됩니다.",
            "지우기 전에는 항상 먼저 묻습니다. 다른 펌웨어가 있는 보드는 무엇이 지워지는지 보여 줍니다. 이미 ROInt Node인 보드는 Keep this node(업데이트, 신원 유지) 또는 키를 없애고 ERASE를 입력해야 하는 Erase and start as a new node를 제공합니다.",
            "전체 설치 후 처음 켤 때는 오프라인 버퍼 저장 공간을 준비하므로 보드가 응답하기까지 최대 30초가 걸릴 수 있습니다.",
            "다시 참여하지 않고 업데이트하거나 Wi-Fi를 바꾸려면: App → Add node → \"A node I already have\"를 선택하고 USB로 연결하세요. 이사한 뒤 노드 위치도 여기서 업데이트할 수 있습니다.",
          ],
        },
        "usb-protocol": { title: "USB 프로토콜", paragraphs: ["한 줄에 JSON 객체 하나, 115200 baud. 브라우저가 보내는 명령:"] },
        build: {
          title: "직접 빌드하기",
          callout: "처음 설치하면 보드가 지워지지만 업데이트는 노드 ID를 유지합니다. Wi-Fi 정보는 보드에만 남고 ROInt로 보내지지 않습니다. 클래식 ESP32 빌드는 huge_app 파티션 테이블을 씁니다(앱 3 MB, 오프라인 버퍼 896 KB).",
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
    "authentication": {
      title: "API 키",
      description: "API는 키 없이도 동작합니다. 지갑으로 로그인해 만드는 무료 키를 쓰면 한도가 올라갑니다.",
      body: `모든 엔드포인트는 공개되어 있습니다. 키는 사용자를 식별할 뿐이므로, 같은 IP를 공유하는 익명 호출보다 높은 한도를 받습니다.

| 등급 | 받는 방법 | 분당 | UTC 하루당 |
|---|---|---|---|
| 익명 | 할 일 없음 | 30 | IP당 1,000 |
| 무료 | [API 키](/app/api)에서 지갑으로 로그인 | 300 | 50,000 |
| 연구 | 프로젝트에 대한 짧은 설명과 함께 GitHub에서 요청 | 1,200 | 500,000 |

## 키 만들기 {#create-a-key}

1. [roint.network/app/api](/app/api)를 엽니다.
2. 지갑으로 로그인합니다(Sign-In with Ethereum: 서명 한 번, 트랜잭션 없음, 이메일 없음).
3. 키를 만들고 복사합니다. 키는 \`roint_\`로 시작하며 한 번만 표시됩니다.

키를 여러 개 만들고 이름을 붙일 수 있으며, 같은 페이지에서 어느 것이든 폐기할 수 있습니다.

## 키 보내기 {#send-the-key}

다음 헤더 중 하나를 사용하세요:

\`\`\`bash curl
curl -H "X-API-Key: roint_..." https://roint.network/v1/network
# or
curl -H "Authorization: Bearer roint_..." https://roint.network/v1/network
\`\`\`

\`\`\`js JavaScript
const response = await fetch("https://roint.network/v1/network", {
  headers: { "X-API-Key": process.env.ROINT_API_KEY },
});
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key=os.environ["ROINT_API_KEY"])
\`\`\`

모든 응답은 어떤 등급이 적용되었는지 \`X-ROInt-Tier\`로 알려 줍니다.

> **참고:** 알 수 없거나 폐기된 키는 \`401 unauthorized\`를 받습니다. 요청이 조용히 익명으로 낮춰지지 않습니다. 키 없이 호출하려 했다면 헤더를 빼세요.

## 키는 비공개로 {#keep-keys-private}

키는 지갑의 할당량에 묶여 있습니다. 프런트엔드 코드나 공개 저장소가 아니라 서버나 환경 변수에 보관하세요. 키가 유출되면 [API 키](/app/api)에서 폐기하고 새로 만드세요.`,
    },
    "rate-limits": {
      title: "요청 한도",
      description: "등급별 분당·일일 한도, 한도를 알려 주는 헤더, 그리고 기다렸다가 다시 시도하는 방법.",
      body: `한도는 키별로(익명 호출은 IP별로) 1분 창과 UTC 하루 단위로 계산합니다.

| 등급 | 분당 | UTC 하루당 |
|---|---|---|
| 익명 | 30 | 1,000 |
| 무료 키 | 300 | 50,000 |
| 연구 키 | 1,200 | 500,000 |

## 헤더 {#headers}

오류를 포함한 모든 응답이 현재 상태를 알려 줍니다:

| 헤더 | 의미 |
|---|---|
| \`X-RateLimit-Limit\` | 현재 1분 동안 허용되는 요청 수 |
| \`X-RateLimit-Remaining\` | 현재 1분 동안 남은 요청 수 |
| \`X-RateLimit-Reset\` | 1분이 초기화될 때까지 남은 초 |
| \`X-ROInt-Tier\` | \`anonymous\`, \`free\`, \`research\` 중 하나 |

## 한도에 도달하면 {#when-you-hit-the-limit}

초 단위의 \`Retry-After\` 헤더와 함께 \`429 rate_limited\`를 받습니다. 그만큼 기다린 뒤 다시 시도하세요:

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
\`\`\`

\`\`\`python Python
import time, requests

def get(url, key=None):
    while True:
        response = requests.get(url, headers={"X-API-Key": key} if key else {})
        if response.status_code != 429:
            return response.json()
        time.sleep(int(response.headers["Retry-After"]))
\`\`\`

Python SDK는 이 작업을 대신 해 줍니다.

> **팁:** 전체 기록이 필요하면 측정값을 페이지별로 넘기지 말고 [일일 데이터셋](/developers/datasets)(하루에 파일 하나)을 내려받으세요. 요청 한 번이면 됩니다.`,
    },
    "responses": {
      title: "응답과 오류",
      description: "응답 형식, 페이지 나누기, 오류 코드, 그리고 모든 엔드포인트가 따르는 규칙.",
      body: `## 응답 형식 {#the-envelope}

모든 응답은 다음 세 가지 형태 중 하나의 JSON입니다:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## 페이지 나누기 {#pagination}

목록은 \`page\`(1부터)와 \`limit\`(기본 25, 최대 100, 측정값은 최대 1,000)을 받습니다. \`page\` 객체가 현재 위치를 알려 줍니다:

| 필드 | 의미 |
|---|---|
| \`number\` | 현재 페이지 |
| \`size\` | 페이지당 항목 수 |
| \`total\` | 전체 목록의 항목 수 |
| \`pages\` | 페이지 수 |

\`number\`가 \`pages\`와 같아질 때까지 \`page + 1\`을 계속 요청하세요. SDK는 페이지를 자동으로 넘겨 줍니다.

## 오류 {#errors}

| 상태 | \`code\` | 발생 시점 |
|---|---|---|
| 400 | \`bad_request\` | 매개변수가 없거나 잘못됨. 어느 것인지 \`message\`에 나옵니다 |
| 401 | \`unauthorized\` | API 키를 알 수 없거나 폐기됨 |
| 404 | \`not_found\` | 해당 노드, 업로드, 날짜 또는 모듈이 없음 |
| 429 | \`rate_limited\` | 한도 초과. \`Retry-After\` 참고 |
| 503 | \`unavailable\` | 의존 서비스(데이터베이스 또는 체인)에 잠시 연결할 수 없음. 다시 시도하세요 |

## 규칙 {#conventions}

- **시간**은 UTC 기준 ISO-8601 형식입니다(\`2026-10-31T17:37:00.000Z\`). 날짜는 UTC 날짜입니다(\`2026-10-31\`).
- **노드 ID**는 노드의 공개 키에서 만든 16자리 16진수입니다.
- **해시**는 \`0x\` 없는 소문자 16진수 SHA-256입니다. 트랜잭션 해시와 주소에는 \`0x\`가 붙습니다.
- **토큰 수량**은 소수점 18자리 기본 단위의 10진 문자열이며, 옆에 읽기 쉬운 \`tROINT\` 문자열이 함께 있습니다.
- **시뮬레이션 데이터**: 공개 노드 시뮬레이터가 만든 모든 데이터에는 \`simulated: true\`가 붙습니다. 제외하려면 \`origin=real\`을 넘기세요.
- **CORS**가 열려 있어 브라우저 앱에서 API를 바로 호출할 수 있습니다.

API는 유의적 버전을 따르며, 이 문서는 [OpenAPI 3.1 명세](/v1/openapi.json)와 일치합니다.`,
    },
    "limits": {
      title: "키와 요청 한도 다루기",
      description: "요청 한도 헤더로 요청 속도를 조절하고, 429를 받으면 올바르게 다시 시도합니다.",
      body: `키 없음: IP당 분당 30회, 하루 1,000회. 무료 키([API 키](/app/api)에서 지갑으로 로그인): 분당 300회, 하루 50,000회. 헤더를 읽어 속도를 조절하고, \`429\`를 받으면 \`Retry-After\`초 동안 기다리세요.

\`\`\`js JavaScript
async function get(url, key) {
  for (;;) {
    const response = await fetch(url, { headers: key ? { "X-API-Key": key } : {} });
    if (response.status !== 429) return response.json();
    await new Promise((resolve) => setTimeout(resolve, Number(response.headers.get("Retry-After")) * 1000));
  }
}
// X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset (s), X-ROInt-Tier on every response.
\`\`\`

\`\`\`python Python
from roint import Client

roint = Client(api_key="roint_...")   # retries 429 after Retry-After automatically
list(roint.nodes())
print(roint.rate_limit)               # the last X-RateLimit-* values
\`\`\`

자세한 내용은 [요청 한도](/developers/rate-limits)를 보세요.`,
    },
    "verify-dataset": {
      title: "일일 데이터셋 검증하기",
      description: "하루치 공개 데이터셋을 내려받아 Peaq에 기록된 해시와 바이트 단위로 비교합니다.",
      body: `UTC 하루가 끝날 때마다 그날의 모든 측정값이 하나의 CSV가 됩니다. 그 SHA-256은 온체인에 기록되므로, 내려받은 파일을 바이트 단위로 검증할 수 있습니다.

\`\`\`bash Shell
curl -s https://roint.network/v1/datasets | jq '.data[0] | {day, sha256, tx: .commitment.txHash}'
curl -s -o day.csv https://roint.network/v1/datasets/2026-10-31
shasum -a 256 day.csv     # must equal sha256 above

# The commitment transaction's data is ROINT-DATASET:v1:<day>:<sha256>
# (v2 adds :<ipfs cid> when the file is pinned).
\`\`\`

\`\`\`python Python
from roint import Client

# Raises if the file's SHA-256 differs from the published (on-chain) hash.
Client().download_dataset("2026-10-31", path="day.csv")
\`\`\`

## Parquet {#parquet}

Parquet 버전(\`?format=parquet\`)은 같은 행을 타입과 함께 담고 있습니다. 기록된 파일은 아니지만, 응답에 두 해시가 모두 들어 있습니다: \`X-ROInt-SHA256\`(Parquet 파일)과 \`X-ROInt-CSV-SHA256\`(기록된 CSV). [데이터셋](/developers/datasets)을 참고하세요.`,
    },
    "reward-root": {
      title: "보상 루트 다시 만들기",
      description: "공개 목록으로 일일 tROINT 보상 루트를 다시 만들고 Peaq의 컨트랙트와 비교합니다.",
      body: `하루에 한 번, 각 지갑이 얻은 tROINT 합계가 RewardDistributor의 머클 루트 하나가 됩니다. 전체 목록은 공개되어 있으니 트리를 다시 만들어 체인과 비교하세요. [보상](/developers/rewards)을 참고하세요.

\`\`\`ts TypeScript
import { buildRewardTree, createAgungPublicClient, AGUNG_CONTRACTS, REWARD_DISTRIBUTOR_ABI } from "@roint/sdk";

const { data: epoch } = await (await fetch("https://roint.network/v1/rewards/epochs/1")).json();
const tree = buildRewardTree(epoch.entries.map((e) => ({ account: e.account, cumulative: BigInt(e.cumulative) })));
console.log("list builds the published root:", tree.root === epoch.root);

const chain = createAgungPublicClient();
const active = await chain.readContract({ address: AGUNG_CONTRACTS.rewardDistributor, abi: REWARD_DISTRIBUTOR_ABI, functionName: "activeEpoch" });
console.log("and it's the root on-chain:", active.root === epoch.root);
\`\`\`

\`\`\`python Python
from roint import Client
from roint.rewards import build_reward_tree   # pip install "roint[rewards]"

epoch = Client().reward_epoch(1)
assert build_reward_tree(epoch["entries"]).root == epoch["root"]
\`\`\``,
    },
    "readings-python": {
      title: "Python으로 측정값 분석하기",
      description: "노드의 측정값을 pandas로 불러와 리샘플링합니다. 페이지 나누기와 요청 한도는 처리되어 있습니다.",
      body: `SDK를 쓰면 한 줄입니다:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## SDK 없이 {#without-the-sdk}

측정값을 페이지별로 가져오고(페이지당 최대 1,000개, 최대 7일 범위), 요청 한도에 걸리면 정중하게 기다립니다:

\`\`\`python
import time, requests, pandas as pd

BASE = "https://roint.network/v1"
HEADERS = {"X-API-Key": "YOUR_API_KEY"}   # optional
rows, page = [], 1
while True:
    r = requests.get(f"{BASE}/nodes/302babc01a8f7d64/readings",
                     params={"sensor": "MQ-3", "page": page, "limit": 1000}, headers=HEADERS)
    if r.status_code == 429:
        time.sleep(int(r.headers["Retry-After"])); continue
    body = r.json()
    rows += body["data"]
    if page >= body["page"]["pages"]: break
    page += 1

df = pd.DataFrame(rows).assign(ts=lambda d: pd.to_datetime(d["ts"])).set_index("ts")
print(df["raw"].resample("15min").mean().tail())
\`\`\`

## 하루치를 한 번에 {#a-whole-day-at-once}

하루 전체가 필요하면 데이터셋이 더 빠르고 요청도 한 번이면 됩니다:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "실제 데이터와 시뮬레이션 데이터",
      description: "실제 보드와 공개 노드 시뮬레이터를 구분하고, 어느 쪽으로든 필터링합니다.",
      body: `ROInt에는 실제 보드 외에 공개 노드 시뮬레이터가 있어, 실제 네트워크가 커지기 전에 도구와 모델을 개발하고 테스트할 수 있습니다. 시뮬레이션 노드는 같은 API와 같은 체인을 사용합니다. 이들이 만드는 모든 것에는 노드, 업로드, 세션, 데이터셋 행에 \`simulated: true\`가 붙으며, 청구할 수 있는 보상은 절대 받지 않습니다.

\`origin\`으로 필터링하세요:

\`\`\`bash Shell
curl "https://roint.network/v1/nodes?origin=real"         # physical boards only
curl "https://roint.network/v1/uploads?origin=simulated"  # only the simulator
curl "https://roint.network/v1/sessions?origin=real&status=calibrated"
\`\`\`

\`\`\`python Python
from roint import Client

for node in Client().nodes(origin="real"):
    print(node["name"])
\`\`\`

> **팁:** 결과가 실제 하드웨어에서만 나와야 한다면, 지금 네트워크에 시뮬레이션 노드가 없더라도 항상 \`origin=real\`을 넘기세요.`,
    },
  },
};

export default t;
