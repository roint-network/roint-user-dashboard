// Docs in Chinese (Simplified). Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "ROInt 入门",
      description: "一站式了解：ROInt 是什么，这个公开测试版里哪些功能可用，以及如何从一块 ESP32 和一个 MQ-135 做到在浏览器里看到实时传感器读数。",
      sections: {
        "what-is-roint": {
          title: "ROInt 是什么",
          paragraphs: [
            "ROInt（Real-time Olfactory Intelligence Network，实时嗅觉智能网络）是一个开源项目，正在建设一个由低成本电子鼻组成的全球网络。三层协同工作：ROInt Node（带气体传感器的 ESP32）采集读数，Peaq 区块链为每个节点提供可验证的身份并记录奖励，开放的 AI 研究把经过审核的数据变成能识别气味的模型。",
            "背后的研究问题是：一个由廉价且各不相同的传感器组成的网络，能否跨设备、跨地点、跨时间可靠地识别气味？",
          ],
        },
        "what-is-a-node": {
          title: "ROInt Node 是什么",
          paragraphs: [
            "ROInt Node 是一台实体传感设备：一块 ESP32 加上它的传感器（目前是 MQ-135 和 MQ-3，之后会有噪声等模块），放在某处用来监测环境或录制样本。首次启动时，芯片会生成一把永不离开芯片的私钥；节点 ID 由这把私钥派生，所以同一块板子永远是同一个节点。它发送的每条读数都用这把私钥签名，并归属于认领它的钱包。",
            "在区块链领域，“节点”通常指运行链的计算机。ROInt Node 不是这样。它是 DePIN 意义上的数据节点：贡献真实世界的测量数据，而 Peaq 区块链（由 Peaq 自己的验证者运行）保存这些数据的证明以及节点的链上身份。",
          ],
          bullets: [
            "它会做：测量空气（之后还有噪声），用芯片密钥为每条读数签名，上传到 ROInt 网络，显示在浏览器中，并为其所有者赚取测试奖励（tROINT）。",
            "它不会做：存储或验证区块链、出块、参与共识投票、持有资金，也不需要自己的代币或 gas。",
            "ROInt 网络服务器会检查每个签名和数据质量，存储数据，并将其封存为 Peaq 上的证明。",
            "你的钱包拥有你的节点：它认领节点、为变更（名称、用途、转让）签名，并接收奖励。",
          ],
          callout: "简而言之：ROInt Node 是带有自己加密身份的传感器盒子。它不是验证者、矿工，也不是全节点。",
          links: ["术语表"],
        },
        "beta-status": {
          title: "公开测试版中可用的功能",
          bullets: [
            "在贡献者应用中用真实的 ESP32 + MQ-135 / MQ-3 加入：自动生成接线图、浏览器烧录、硬件验证、钱包认领，以及为节点设置名称和头像。",
            "一个钱包，多个节点，每个节点有自己的传感器。节点可以改名，可以通过 USB 管理（Wi-Fi、固件、位置），也可以用两次签名转让给另一个钱包。",
            "每 10 秒一次签名上传，实时推送到浏览器、节点页面和应用。",
            "固件 0.4.2（当前版本）：离线缓存可在没有 Wi-Fi 时保存约 12 小时的签名读数；配置热点（按住 BOOT）让你用手机更换 Wi-Fi；支持引导式样本采集；上传时会校验服务器证书。",
            "测试奖励：每次有效上传 0.01 tROINT（每个节点每天最多 50），另有等级、连续记录、成就和一个公开排行榜。完整计算见“奖励与交易”。",
            "AI：自动检测气味事件，以及一个用所有者标签训练的开放模型。",
            "证明：上传被封存进 Merkle 根并发送到 Peaq；每个完整的一天都会发布为开放 CSV，其哈希（以及固定后的 IPFS 地址）写入链上。",
            "身份：链上 NodeRegistry 合约会检查每块芯片自己的 P-256 签名。可选的摄像头验证会给节点加上蓝色认证标记。",
            "两种参与方式：环境监测（设置一次即可）或样本采集（对命名样本进行有引导、带签名的录制，并检查完整性和物理合理性），也可以两者兼顾。",
            "Peaq Agung 链上：数据证明、NodeRegistry，以及你在应用中（Rewards）领取的每日 tROINT 奖励根。",
          ],
        },
        "what-you-need": {
          title: "你需要准备",
          bullets: [
            "一块经典 ESP32 或 ESP32-S3 开发板，以及一根 USB 数据线（只能充电的线不行）。",
            "一个 MQ-135（或 MQ-3）模拟气体传感器模块。",
            "一个给传感器加热器供电的稳压 5 V 电源，以及每个传感器两只电阻：12 kΩ 和 20 kΩ。",
            "台式电脑上的 Chrome 或 Edge（需要 Web Serial）。",
            "可选：一个 EVM 钱包（例如 MetaMask），用于加入测试网。",
          ],
        },
        path: {
          title: "五步上手",
          steps: [
            { title: "选择硬件", detail: "打开应用（Launch app → Add node），选择 Classic ESP32 或 ESP32-S3，再选择 MQ-135 和/或 MQ-3。" },
            { title: "接线", detail: "按照为你的具体元件生成的接线图操作：5 V 电源接 VCC，共地，并在 AOUT 与指定 GPIO 之间接一个 12 kΩ / 20 kΩ 分压器。" },
            { title: "连接并测试", detail: "插上 USB 并点击 Connect。如果板子上是其他固件，就在浏览器里安装 ROInt 节点固件，然后观察实时读数，直到每个传感器都显示良好信号。" },
            { title: "命名并认领", detail: "为节点设置名称和头像（可选）。你的板子用自己的私钥签署一次性挑战（硬件验证），你的钱包签名认领它。你会得到一个节点 ID 和一张二维码卡片。" },
            { title: "上线", detail: "输入你的 2.4 GHz Wi-Fi。网络收到第一条签名上传后，会弹出确认并打开你的节点页面。节点每 10 秒上传一次，并带着所在国家和城市显示在浏览器中。" },
          ],
          links: ["加入网络", "查看实时数据"],
        },
        wiring: {
          title: "MQ-135 接线",
          image: {
            alt: "一个 MQ-135 模块接到经典 ESP32 DevKit：VCC 接独立 5 V 电源，AO 经 12 kΩ / 20 kΩ 分压器接 GPIO 34，所有地线相连",
            caption: "一个 MQ-135 接在经典 ESP32 DevKit 的 GPIO 34 上。第二个传感器在 GPIO 35 上重复同样的电路。通电前请核对模块的引脚标识。",
          },
          bullets: [
            "传感器 VCC → 外部稳压 5 V。ESP32 用 USB 供电。不要向板子的 5 V/VIN 引脚反向供电。",
            "传感器 GND、电源负极和 ESP32 GND → 连在一起。没有共地，读数就没有意义。",
            "传感器 AOUT → 12 kΩ → GPIO 34，GPIO 34 → 20 kΩ → GND。在 5 V 下，引脚电压约为 3.1 V，在 ESP32 的限值以内。",
            "DOUT 不接。第二个传感器在 GPIO 35 上用它自己的分压器重复接法。",
          ],
          callout: "如果你的模块已经把 AOUT 限制在 3.3 V，请先测量，不要再加第二个分压器。读数卡在 4095 表示引脚电压达到或超过上限：请断开并重新检查分压器。",
        },
        "reading-output": {
          title: "读取输出",
          paragraphs: [
            "通过 USB，节点固件每 2 秒为每条读数打印一行 JSON（加入流程会实时显示；任何 115200 波特率的串口监视器也可以）。通过 Wi-Fi，它每 10 秒上传同样的数值，并用节点密钥签名。",
            "adc_raw 是 12 位 ADC 数值（0–4095），adc_pin_mv 是 ESP32 引脚上的电压。数值越高，表示 MQ-135 敏感的气体（酒精蒸气、氨、烟雾等）越多。这些是未经校准的原始数值，不是 ppm、AQI，也不是安全警报。",
          ],
        },
        troubleshooting: {
          title: "如果遇到问题",
          bullets: [
            "端口列表里看不到板子：请使用数据线，并安装板子芯片对应的 USB 转串口驱动（CP210x 或 CH340）。",
            "烧录失败或卡住：连接时按住板子上的 BOOT 键，然后松开。",
            "端口被占用：关闭正在使用该板子的 Arduino IDE、PlatformIO 或其他串口监视器。",
            "读数接近 0：GPIO 接错或 AOUT 未连接。读数卡在 4095：缺少分压器，请立即断开。",
            "前几分钟读数漂移：这是正常的加热预热。MQ 传感器需要较长的老化时间才能稳定。",
          ],
          links: ["更多故障排查"],
        },
        "network-details": { title: "网络信息", callout: "本网站只会向你的钱包请求公开地址。永远不要分享助记词或私钥。" },
        "go-further": {
          title: "深入了解",
          bullets: [
            "硬件与固件：开发板选择、BME688 节点设计，以及固件的工作原理。",
            "数据与验证：计划中的数据结构、质量检查和数据来源。",
            "研究：开放问题、采样规程，以及如何公平地评估模型。",
            "参与贡献：代码、硬件、研究、文档和翻译都欢迎。",
          ],
          links: ["你的节点、名称与所有权", "奖励与交易", "数据来源与链上证明", "硬件安装", "研究问题", "如何参与贡献"],
        },
      },
    },
    "hardware": {
      title: "硬件安装",
      description: "规划一个传感器节点，并在组装前了解电气和研究方面的限制。",
      sections: {
        "supported-configurations": {
          title: "当前原型",
          image: {
            alt: "一个 MQ-135 模块接到经典 ESP32 DevKit：VCC 接独立 5 V 电源，AO 经 12 kΩ / 20 kΩ 分压器接 GPIO 34，所有地线相连",
            caption: "经典 ESP32 上的一个传感器。加入流程会根据你的具体开发板、传感器和引脚画出这张图。通电前请核对模块的引脚标识。",
          },
          paragraphs: [
            "ROInt 节点固件（0.4.2）运行在经典 ESP32 或 ESP32-S3 上，可接一个或两个 MQ-135 / MQ-3 模拟传感器。它报告原始 ADC 数值和 ADC 引脚的毫伏电压，用芯片自己的密钥为每条读数签名，并通过 Wi-Fi 上传。它不提供经过校准的气体浓度，也不是经过认证的安全仪器。",
          ],
        },
        "candidate-parts": {
          title: "接线检查清单",
          bullets: [
            "在经典 ESP32 上，接线图用 GPIO 34（ADC1）接一个传感器，可选的第二个传感器接 GPIO 35。浏览器中可以选择其他受支持的 ADC1 引脚。",
            "使用独立的稳压 5 V 电源，容量按所用传感器模块确定；ESP32 单独供电。把传感器地、电源负极和 ESP32 地连在一起。",
            "对于 5 V 模拟输出，每个通道在 ADC 前接一个分压器：串联 12 kΩ，对地 20 kΩ。确认 ADC 节点电压不超过 3.3 V。先检查模块：不要对已经限压的输出再分压一次。",
            "DOUT 不使用。记录传感器模块和开发板的版本，并按厂家要求预热。原始 ADC 数值不等于 ppm、AQI 或危险判定。",
            "安装固件会擦除 ESP32 上现有的程序和闪存数据。只使用你愿意重新烧录的开发板。",
          ],
          links: ["打开加入流程"],
        },
        "module-differences": {
          title: "为什么具体模块很重要",
          paragraphs: [
            "传感器芯片和分线模块不能混为一谈：不同模块的稳压器、电平转换、引脚标识和模拟输出范围可能不同。MQ 系列模块还需要给加热器供电，输出电压可能不适合直接接到 ESP32 输入端。在设计连接之前，请核对你所用开发板和模块的数据手册。",
          ],
        },
        "electrical-safety": {
          title: "电气安全",
          paragraphs: [
            "组装前，请对照厂家文档核对逻辑电压、传感器模块要求、引脚分配、加热电流和输出电平。不要把未知模块的输出直接接到 ESP32 输入端。在任何测试中都记录所用开发板和模块的确切版本。",
          ],
          callout: "BME688 在硬件路线图中；当前节点固件支持 MQ-135 和 MQ-3。给任何模块通电前，请确认其电压和引脚标识。",
        },
      },
    },
    "firmware": {
      title: "固件与节点软件",
      description: "roint-node 固件：设备密钥、USB 协议和签名上传。",
      sections: {
        overview: {
          title: "所有节点用同一个固件",
          paragraphs: [
            "加入流程直接从浏览器把 roint-node 烧录到经典 ESP32 或 ESP32-S3 开发板上。同一个固件可在任意受支持的模拟引脚上处理一个或两个 MQ-135 / MQ-3 传感器。",
          ],
          bullets: [
            "设备身份：首次启动时用硬件随机数发生器生成一把 P-256 密钥并保存在闪存中。节点 ID 是 SHA-256(公钥) 的前 8 个字节。",
            "硬件验证：通过 USB 为服务器发来的一次性挑战签名。",
            "实时测试：每 2 秒通过 USB 打印一次原始读数。",
            "签名上传：每 10 秒用 POST 上传读数，并带有 X-ROInt-Signature 请求头（对完整请求体的 SHA-256 做 DER 格式的 ECDSA 签名）。",
            "真实时间（0.3）：通过 NTP 校准时钟，并在每次上传中加入 measured_at，使读数保留其采集时刻。",
            "离线缓存（0.3）：上传失败时，仍每 30 秒签名一条读数并存入闪存（约 12 小时），之后从最早的一条开始补发。网络接受最多延迟 24 小时的缓存读数。",
            "配置热点（0.3）：按住 BOOT 3 秒（或在未设置 Wi-Fi 时启动），会开启名为 ROInt-xxxxxx 的 Wi-Fi 网络，并提供一个页面让你用手机选择新网络。那里只能更改 Wi-Fi；10 分钟后自动关闭。",
            "样本采集（0.4）：节点从常规上传的响应中领取一次引导式录制，以 1 Hz 记录，并对整段录制签名。",
            "稳定性修复（0.4.1）：旧版本可能在上传后立即崩溃（重启原因为 panic 或 watchdog），大约每 10 秒重启一次。请通过 USB 更新；节点 ID 保持不变。",
            "安全（0.4.2，当前版本）：上传到 roint.network 时会校验服务器证书，恶意 Wi-Fi 无法冒充网络；配置热点也不会在断开 Wi-Fi 时自行开启。请通过 USB 更新；节点 ID 保持不变。",
          ],
        },
        "keep-your-id": {
          title: "更新会保留节点 ID",
          paragraphs: [
            "节点密钥保存在固件更新不会触碰的闪存区域（0x9000 处的 NVS），因此更新后仍是同一个节点，名称、奖励和历史记录都保留。只有在运行其他固件的开发板上安装才会擦除它并创建新节点。",
            "每次擦除前都会先询问。运行其他固件的开发板会显示将被擦除的内容。已经是 ROInt Node 的开发板会提供 Keep this node（更新，保留身份）或 Erase and start as a new node（销毁密钥，需要你输入 ERASE）。",
            "完整安装后的首次启动会准备离线缓存存储，开发板最多可能需要 30 秒才会响应。",
            "如需在不重新加入的情况下更新或更换 Wi-Fi：App → Add node → \"A node I already have\"，然后用 USB 连接。在那里也可以在搬迁后更新节点位置。",
          ],
        },
        "usb-protocol": { title: "USB 协议", paragraphs: ["每行一个 JSON 对象，波特率 115200。浏览器发送的命令："] },
        build: {
          title: "自己编译",
          callout: "首次安装会擦除开发板；更新会保留节点 ID。Wi-Fi 信息只保存在开发板上，从不发送给 ROInt。经典 ESP32 版本使用 huge_app 分区表（3 MB 应用，896 KB 用于离线缓存）。",
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "快速开始",
      description: "一分钟内向 ROInt Open API 发出第一个请求。无需密钥，无需注册。",
      body: `ROInt Open API 提供网络产生的一切：ROInt Node 及其原始传感器读数、带 Peaq 上 Merkle 证明的签名上传、每日开放数据集、奖励和 AI 模块。它免费、开放并支持 CORS，所以你可以从服务器、notebook 或浏览器调用它。

基础 URL 是 \`https://roint.network/v1\`。

## 1. 调用 API {#1-call-the-api}

不需要密钥。先请求网络概况：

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

每个响应都是 JSON，结果放在 \`data\` 下。列表还带有一个 \`page\` 对象；出错时则是一个 \`error\` 对象。参见[响应与错误](/developers/responses)。

## 2. 列出节点并读取数据 {#2-list-nodes-and-read-their-data}

列出当前在线的节点，然后请求其中一个节点最近 24 小时的读数：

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

这些读数是 MQ 气体传感器的**原始、未校准**数值：用它们来比较随时间和地点的变化，而不要当作浓度。

## 3. 获取免费密钥 {#3-get-a-free-key}

没有密钥时每分钟可发 30 个请求。若要每分钟 300 个，请在 [API 密钥](/app/api) 页面用钱包登录（只需一次签名，无需邮箱），并在 \`X-API-Key\` 请求头中发送密钥：

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

参见 [API 密钥](/developers/authentication) 和[速率限制](/developers/rate-limits)。

## 4. 验证，而不是信任 {#4-verify-don-t-trust}

ROInt 的不同之处在于：你不必信任我们的服务器。每次上传都附带一个 Merkle 证明，指向写在 Peaq 区块链上的根；每个每日数据集的哈希也都在链上。[自己验证一条读数](/developers/guides/verify-reading)用大约 20 行代码展示了完整的检查过程。

## 下一步 {#next-steps}

- [核心概念](/developers/nodes-and-readings)：节点、上传、证明和数据集如何组合在一起。
- [API 参考](/developers/reference)：所有端点，可直接在浏览器中发起实时请求。
- [Python SDK](/developers/sdk-python) 和 [TypeScript SDK](/developers/sdk-typescript)。`,
    },
    "authentication": {
      title: "API 密钥",
      description: "API 无需密钥即可使用。用钱包登录即可创建免费密钥,提高你的限额。",
      body: `所有端点都是公开的。密钥只用于识别你的身份,因此你能获得比共用同一 IP 的匿名调用更高的限额。

| 等级 | 获取方式 | 每分钟 | 每个 UTC 日 |
|---|---|---|---|
| 匿名 | 无需任何操作 | 30 | 每个 IP 1,000 |
| 免费 | 在 [API 密钥](/app/api) 页面用钱包登录 | 300 | 50,000 |
| 研究 | 在 GitHub 上申请,并附上项目的简短说明 | 1,200 | 500,000 |

## 创建密钥 {#create-a-key}

1. 打开 [roint.network/app/api](/app/api)。
2. 用钱包登录(Sign-In with Ethereum:签名一次,不发交易,不需要邮箱)。
3. 创建密钥并复制。密钥以 \`roint_\` 开头,只显示一次。

你可以拥有多个密钥、为它们命名,并在同一页面撤销其中任何一个。

## 发送密钥 {#send-the-key}

使用以下任一请求头:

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

每个响应都会在 \`X-ROInt-Tier\` 中说明所用的等级。

> **注意:** 未知或已撤销的密钥会收到 \`401 unauthorized\`;请求不会被悄悄降级为匿名。如果你本想不带密钥调用,请去掉该请求头。

## 保管好密钥 {#keep-keys-private}

密钥与你钱包的配额绑定。请把它们放在服务器或环境变量中,不要放进前端代码或公开仓库。如果密钥泄露,请在 [API 密钥](/app/api) 页面撤销并重新创建一个。`,
    },
    "rate-limits": {
      title: "速率限制",
      description: "各等级的每分钟和每日限额、报告限额的响应头,以及如何退避重试。",
      body: `限额按密钥计算(匿名调用按 IP 计算),分为一分钟窗口和每个 UTC 日两种。

| 等级 | 每分钟 | 每个 UTC 日 |
|---|---|---|
| 匿名 | 30 | 1,000 |
| 免费密钥 | 300 | 50,000 |
| 研究密钥 | 1,200 | 500,000 |

## 响应头 {#headers}

每个响应(包括错误响应)都会告诉你当前状态:

| 响应头 | 含义 |
|---|---|
| \`X-RateLimit-Limit\` | 当前这一分钟允许的请求数 |
| \`X-RateLimit-Remaining\` | 当前这一分钟剩余的请求数 |
| \`X-RateLimit-Reset\` | 距这一分钟重置还有多少秒 |
| \`X-ROInt-Tier\` | \`anonymous\`、\`free\` 或 \`research\` |

## 达到限额时 {#when-you-hit-the-limit}

你会收到 \`429 rate_limited\`,并带有以秒为单位的 \`Retry-After\` 响应头。等待这段时间后再重试:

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

Python SDK 会自动帮你处理。

> **提示:** 需要完整历史数据时,请下载[每日数据集](/developers/datasets)(每天一个文件),不要逐页翻阅读数。这样只需一次请求。`,
    },
    "responses": {
      title: "响应与错误",
      description: "响应封装格式、分页、错误码,以及所有端点遵循的约定。",
      body: `## 封装格式 {#the-envelope}

每个响应都是 JSON,形式为以下三种之一:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## 分页 {#pagination}

列表接受 \`page\`(从 1 开始)和 \`limit\`(默认 25,最多 100;读数最多 1,000)。\`page\` 对象告诉你当前位置:

| 字段 | 含义 |
|---|---|
| \`number\` | 当前页 |
| \`size\` | 每页条目数 |
| \`total\` | 整个列表的条目数 |
| \`pages\` | 总页数 |

持续请求 \`page + 1\`,直到 \`number\` 等于 \`pages\`。SDK 会替你自动翻页。

## 错误 {#errors}

| 状态码 | \`code\` | 何时出现 |
|---|---|---|
| 400 | \`bad_request\` | 缺少参数或参数无效;\`message\` 会指出是哪一个 |
| 401 | \`unauthorized\` | API 密钥未知或已撤销 |
| 404 | \`not_found\` | 没有该节点、上传、日期或模块 |
| 429 | \`rate_limited\` | 超出限额;见 \`Retry-After\` |
| 503 | \`unavailable\` | 某个依赖(数据库或链)暂时无法访问;请重试 |

## 约定 {#conventions}

- **时间**采用 UTC 的 ISO-8601 格式(\`2026-10-31T17:37:00.000Z\`)。日期为 UTC 日(\`2026-10-31\`)。
- **节点 ID** 为 16 个十六进制字符,由节点公钥派生。
- **哈希**为小写十六进制 SHA-256,不带 \`0x\`;交易哈希和地址使用 \`0x\`。
- **代币数量**是以 18 位小数基本单位表示的十进制字符串,旁边附有易读的 \`tROINT\` 字符串。
- **模拟数据**:开放节点模拟器产生的所有数据都标有 \`simulated: true\`。传入 \`origin=real\` 可将其排除。
- **CORS** 已开放,浏览器应用可以直接调用 API。

API 遵循语义化版本;本文档与 [OpenAPI 3.1 规范](/v1/openapi.json)一致。`,
    },
    "limits": {
      title: "处理密钥和速率限制",
      description: "用速率限制响应头控制请求节奏,并在收到 429 时正确重试。",
      body: `无密钥:每个 IP 每分钟 30 次、每天 1,000 次请求。免费密钥(在 [API 密钥](/app/api) 页面用钱包登录):每分钟 300 次、每天 50,000 次。读取响应头来控制节奏;收到 \`429\` 时,等待 \`Retry-After\` 秒。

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

详见[速率限制](/developers/rate-limits)。`,
    },
    "verify-dataset": {
      title: "校验每日数据集",
      description: "下载某一天的开放数据集,并逐字节与记录在 Peaq 上的哈希比对。",
      body: `每个 UTC 日结束后,当天的所有读数会合成一个 CSV。它的 SHA-256 记录在链上,因此你下载的文件可以逐字节校验。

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

Parquet 版本(\`?format=parquet\`)包含相同的行,并带有类型。它不是上链记录的文件,但响应中带有两个哈希:\`X-ROInt-SHA256\`(Parquet 文件)和 \`X-ROInt-CSV-SHA256\`(上链记录的 CSV)。参见[数据集](/developers/datasets)。`,
    },
    "reward-root": {
      title: "重建奖励根",
      description: "根据公开列表重建每日 tROINT 奖励根,并与 Peaq 上的合约比对。",
      body: `每天一次,每个钱包累计获得的 tROINT 会合成 RewardDistributor 上的一个默克尔根。完整列表是公开的:重建这棵树并与链上数据比对。参见[奖励](/developers/rewards)。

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
      title: "用 Python 分析读数",
      description: "把节点的读数载入 pandas 并重新采样,分页和速率限制都已处理好。",
      body: `用 SDK 只需一行:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## 不用 SDK {#without-the-sdk}

逐页获取读数(每页最多 1,000 条,时间窗口最长 7 天),遇到速率限制时礼貌地等待:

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

## 一次获取一整天 {#a-whole-day-at-once}

需要完整的天数时,数据集更快,而且只需一次请求:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "真实数据与模拟数据",
      description: "区分实体开发板和开放节点模拟器,并按任一方向筛选。",
      body: `除了实体开发板,ROInt 还有一个开放的节点模拟器,这样在实体网络规模还小的时候就能开发和测试工具与模型。模拟节点使用相同的 API 和同一条链。它们产生的一切数据在节点、上传、会话和数据集行中都标有 \`simulated: true\`,而且永远不会获得可领取的奖励。

用 \`origin\` 筛选:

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

> **提示:** 如果你的结果必须只来自实体硬件,请始终传入 \`origin=real\`,即使网络目前没有模拟节点。`,
    },
  },
};

export default t;
