// Docs in Japanese. Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "ROInt をはじめる",
      description: "ROInt とは何か、この公開ベータで何が動くのか、そして ESP32 と MQ-135 からブラウザでライブのセンサー値を見るまでの手順を、ここにまとめました。",
      sections: {
        "what-is-roint": {
          title: "ROInt とは",
          paragraphs: [
            "ROInt（Real-time Olfactory Intelligence Network）は、低コストの電子鼻による世界規模のネットワークをつくるオープンソースプロジェクトです。3 つの層が連携します。ROInt Node（ガスセンサー付きの ESP32）が測定値を集め、Peaq ブロックチェーンが各ノードに検証可能な ID を与えて報酬を記録し、オープンな AI 研究がレビュー済みのデータをにおいを認識するモデルに変えます。",
            "その背景にある研究課題は、安価でばらばらなセンサーのネットワークが、機器・場所・時間をまたいで、においを確実に認識できるかどうかです。",
          ],
        },
        "what-is-a-node": {
          title: "ROInt Node とは",
          paragraphs: [
            "ROInt Node は物理的なセンサー機器です。ESP32 とそのセンサー（現在は MQ-135 と MQ-3、今後は騒音などのモジュール）で構成され、環境を測ったりサンプルを記録したりするためにどこかに設置されます。初回起動時にチップが秘密鍵を生成し、その鍵はチップの外に出ません。ノード ID はこの鍵から導かれるため、同じボードは常に同じノードです。送信される測定値はすべてこの鍵で署名され、ノードを登録したウォレットに帰属します。",
            "ブロックチェーンで「ノード」といえば、ふつうはチェーンを動かすコンピューターを指します。ROInt Node はそうではありません。DePIN の意味でのデータノードであり、現実世界の測定値を提供します。データの証明とノードのオンチェーン ID は、Peaq ブロックチェーン（Peaq 自身のバリデーターが運用）が保持します。",
          ],
          bullets: [
            "すること：空気（今後は騒音も）を測り、チップの鍵ですべての測定値に署名し、ROInt ネットワークにアップロードし、エクスプローラーに表示され、所有者のためにテスト報酬（tROINT）を獲得します。",
            "しないこと：ブロックチェーンの保存や検証、ブロック生成、コンセンサスへの投票、資金の保有。独自のトークンやガスも必要ありません。",
            "ROInt ネットワークのサーバーが、すべての署名とデータ品質を確認し、データを保存して、Peaq 上の証明に封印します。",
            "ノードの所有者はあなたのウォレットです。ウォレットがノードを登録し、変更（名前・用途・譲渡）に署名し、報酬を受け取ります。",
          ],
          callout: "要するに、ROInt Node は独自の暗号 ID を持つあなたのセンサーボックスです。バリデーターでも、マイナーでも、フルノードでもありません。",
          links: ["用語集"],
        },
        "beta-status": {
          title: "公開ベータで動くもの",
          bullets: [
            "コントリビューターアプリから実機の ESP32 + MQ-135 / MQ-3 で参加：配線図の自動生成、ブラウザからの書き込み、ハードウェア検証、ウォレットでの登録、ノードの名前とアバター。",
            "1 つのウォレットで複数のノードを持て、それぞれに独自のセンサーがあります。ノードは名前の変更、USB での管理（Wi-Fi・ファームウェア・位置）、2 つの署名による別ウォレットへの譲渡ができます。",
            "10 秒ごとの署名付きアップロードが、エクスプローラー、ノードページ、アプリにライブで流れます。",
            "ファームウェア 0.4.2（最新）：Wi-Fi がなくても約 12 時間分の署名済み測定値を保持するオフラインバッファ、スマートフォンから Wi-Fi を変更できる設定用ホットスポット（BOOT を長押し）、ガイド付きのサンプルセッション、サーバー証明書を確認するアップロード。",
            "テスト報酬：有効なアップロード 1 件につき 0.01 tROINT（1 ノード 1 日最大 50）、ティア、連続記録、実績、公開リーダーボード。計算の詳細は「報酬とトランザクション」を参照してください。",
            "AI：においイベントの自動検出と、所有者のラベルで学習したオープンなモデル。",
            "証明：アップロードは Merkle ルートに封印されて Peaq に送られます。完了した 1 日分はオープンな CSV として公開され、そのハッシュ（ピン留めされた場合は IPFS アドレスも）がオンチェーンに記録されます。",
            "ID：オンチェーンの NodeRegistry コントラクトが、各チップ自身の P-256 署名を確認します。任意のカメラ認証でノードに青いチェックマークが付きます。",
            "参加方法は 2 つ：環境モニタリング（一度設定するだけ）か、サンプル収集（名前付きサンプルをガイドに沿って署名付きで記録し、完全性と物理的な妥当性を確認）。両方も可能です。",
            "Peaq Agung 上のオンチェーン要素：データの証明、NodeRegistry、アプリ（Rewards）から請求する毎日の tROINT 報酬ルート。",
          ],
        },
        "what-you-need": {
          title: "必要なもの",
          bullets: [
            "クラシック ESP32 または ESP32-S3 の開発ボードと、USB データケーブル（充電専用ケーブルは使えません）。",
            "MQ-135（または MQ-3）アナログガスセンサーモジュール。",
            "センサーのヒーター用の安定化 5 V 電源と、センサー 1 個につき 2 本の抵抗（12 kΩ と 20 kΩ）。",
            "デスクトップパソコンの Chrome または Edge（Web Serial が必要です）。",
            "任意：テストネットに参加するための MetaMask などの EVM ウォレット。",
          ],
        },
        path: {
          title: "5 ステップの流れ",
          steps: [
            {
              title: "ハードウェアを選ぶ",
              detail: "アプリを開き（Launch app → Add node）、Classic ESP32 または ESP32-S3 を選んでから、MQ-135 と MQ-3 のどちらか、または両方を選びます。",
            },
            {
              title: "配線する",
              detail: "手元の部品に合わせて生成された配線図に従います。5 V 電源を VCC に、グラウンドを共通にし、AOUT から表示された GPIO へ 12 kΩ / 20 kΩ の分圧回路を入れます。",
            },
            {
              title: "接続してテスト",
              detail: "USB を挿して Connect をクリックします。ボードが別のファームウェアで動いている場合は、ブラウザから ROInt ノードファームウェアを書き込み、各センサーが良い信号を示すまでライブの測定値を確認します。",
            },
            {
              title: "名前を付けて登録",
              detail: "ノードに名前とアバターを付けます（任意）。ボードが自身の秘密鍵で一度きりのチャレンジに署名し（ハードウェア検証）、あなたのウォレットが署名して登録します。ノード ID と QR カードが発行されます。",
            },
            {
              title: "稼働開始",
              detail: "2.4 GHz の Wi-Fi を入力します。ネットワークが最初の署名付きアップロードを受け取ると、確認画面からノードのページが開きます。ノードは 10 秒ごとにアップロードし、国と都市とともにエクスプローラーに表示されます。",
            },
          ],
          links: ["ネットワークに参加", "ライブデータを見る"],
        },
        wiring: {
          title: "MQ-135 の配線",
          image: {
            alt: "クラシック ESP32 DevKit に配線した MQ-135 モジュール。VCC は別の 5 V 電源へ、AO は 12 kΩ / 20 kΩ の分圧回路を通して GPIO 34 へ、すべてのグラウンドを接続",
            caption: "クラシック ESP32 DevKit の GPIO 34 に MQ-135 を 1 個。2 個目のセンサーは GPIO 35 に同じ回路を組みます。電源を入れる前に、モジュールのピン表記を確認してください。",
          },
          bullets: [
            "センサー VCC → 外部の安定化 5 V。ESP32 は USB から給電します。ボードの 5 V/VIN ピンに逆から給電しないでください。",
            "センサー GND、電源のマイナス、ESP32 GND → すべてつなぎます。共通グラウンドがないと、測定値に意味がありません。",
            "センサー AOUT → 12 kΩ → GPIO 34、GPIO 34 → 20 kΩ → GND。5 V ならピンは約 3.1 V になり、ESP32 の上限内に収まります。",
            "DOUT は接続しません。2 個目のセンサーは、専用の分圧回路で GPIO 35 に同じように接続します。",
          ],
          callout: "モジュールがすでに AOUT を 3.3 V に制限している場合は、先に測定し、分圧回路を二重にしないでください。測定値が 4095 に張り付くのは、ピンが上限以上になっているということです。すぐに外して分圧回路を確認してください。",
        },
        "reading-output": {
          title: "出力を読む",
          paragraphs: [
            "USB 経由では、ノードのファームウェアが 2 秒ごとに測定値 1 件につき JSON を 1 行出力します（参加フローでライブ表示されます。115200 baud のシリアルモニターでも確認できます）。Wi-Fi 経由では、同じ値を 10 秒ごとにノードの鍵で署名してアップロードします。",
            "adc_raw は 12 ビット ADC の値（0–4095）、adc_pin_mv は ESP32 のピン電圧です。値が高いほど、MQ-135 が反応するガス（アルコール蒸気、アンモニア、煙など）が多いことを意味します。これらは未校正の生の値であり、ppm でも AQI でも安全警報でもありません。",
          ],
        },
        troubleshooting: {
          title: "うまくいかないとき",
          bullets: [
            "ポート選択にボードが表示されない：データケーブルを使い、ボードのチップ用の USB シリアルドライバー（CP210x または CH340）をインストールしてください。",
            "書き込みが失敗する・止まる：接続中にボードの BOOT ボタンを押したままにし、その後離します。",
            "ポートが使用中：ボードを使っている Arduino IDE、PlatformIO、そのほかのシリアルモニターを閉じてください。",
            "測定値が 0 付近：GPIO の間違いか AOUT が未接続です。4095 に張り付く：分圧回路がありません。すぐに外してください。",
            "最初の数分は値が変動する：ヒーターの通常のウォームアップです。MQ センサーは安定するまでに長いエージングが必要です。",
          ],
          links: ["トラブルシューティングをもっと見る"],
        },
        "network-details": { title: "ネットワーク情報", callout: "このサイトがウォレットに求めるのは公開アドレスだけです。シードフレーズや秘密鍵は絶対に共有しないでください。" },
        "go-further": {
          title: "さらに詳しく",
          bullets: [
            "ハードウェアとファームウェア：ボードの選び方、BME688 を使ったノード設計、ファームウェアのしくみ。",
            "データと検証：計画中のデータスキーマ、品質チェック、来歴。",
            "研究：未解決の問い、サンプリング手順、モデルを公平に評価する方法。",
            "貢献：コード、ハードウェア、研究、ドキュメント、翻訳、どれも歓迎します。",
          ],
          links: ["ノード・名前・所有権", "報酬とトランザクション", "データの来歴とオンチェーン証明", "ハードウェアのセットアップ", "研究課題", "貢献の方法"],
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "クイックスタート",
      description: "1 分以内に ROInt Open API へ最初のリクエストを送りましょう。キーも登録も不要です。",
      body: `ROInt Open API は、ネットワークが生み出すすべてを提供します。ROInt Node とその生のセンサー値、Peaq 上の Merkle 証明付きの署名済みアップロード、毎日のオープンデータセット、報酬、AI モジュールです。無料・オープンで CORS に対応しているので、サーバー、ノートブック、ブラウザのどこからでも呼び出せます。

ベース URL は \`https://roint.network/v1\` です。

## 1. API を呼び出す {#1-call-the-api}

キーは不要です。ネットワークの概要を取得してみましょう。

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

レスポンスはすべて JSON で、結果は \`data\` の下にあります。リストには \`page\` オブジェクトも付き、エラーの場合は代わりに \`error\` オブジェクトが返ります。[レスポンスとエラー](/developers/responses)を参照してください。

## 2. ノードを一覧し、データを読む {#2-list-nodes-and-read-their-data}

いまオンラインのノードを一覧し、そのうち 1 つに直近 24 時間の測定値を問い合わせます。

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

測定値は MQ ガスセンサーの**未校正の生の値**です。濃度としてではなく、時間や場所による変化を比べるために使ってください。

## 3. 無料のキーを取得する {#3-get-a-free-key}

キーなしでは 1 分あたり 30 リクエストです。1 分あたり 300 にするには、[API キー](/app/api)でウォレットにサインインし（署名 1 回、メール不要）、キーを \`X-API-Key\` ヘッダーで送ります。

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

[API キー](/developers/authentication)と[レート制限](/developers/rate-limits)を参照してください。

## 4. 信頼せず、検証する {#4-verify-don-t-trust}

ROInt の違いは、私たちのサーバーを信頼する必要がないことです。各アップロードには Peaq ブロックチェーンに書き込まれたルートへの Merkle 証明が付き、毎日のデータセットはそのハッシュがオンチェーンにあります。[測定値を自分で検証する](/developers/guides/verify-reading)では、約 20 行で検証の全体を示しています。

## 次のステップ {#next-steps}

- [基本概念](/developers/nodes-and-readings)：ノード、アップロード、証明、データセットの関係。
- [API リファレンス](/developers/reference)：すべてのエンドポイントを、ブラウザからライブで試せます。
- [Python SDK](/developers/sdk-python) と [TypeScript SDK](/developers/sdk-typescript)。`,
    },
  },
};

export default t;
