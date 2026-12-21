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
    "hardware": {
      title: "ハードウェアのセットアップ",
      description: "センサーノードを計画し、組み立て前に電気面と研究面の制約を確認します。",
      sections: {
        "supported-configurations": {
          title: "現在のプロトタイプ",
          image: {
            alt: "クラシック ESP32 DevKit に配線した MQ-135 モジュール。VCC は別の 5 V 電源へ、AO は 12 kΩ / 20 kΩ の分圧回路を通して GPIO 34 へ、すべてのグラウンドを接続",
            caption: "クラシック ESP32 にセンサー 1 個。参加フローが、手元のボード・センサー・ピンに合わせてこの図を描きます。電源を入れる前に、モジュールのピン表記を確認してください。",
          },
          paragraphs: [
            "ROInt ノードファームウェア（0.4.2）は、MQ-135 / MQ-3 アナログセンサーを 1〜2 個つないだクラシック ESP32 または ESP32-S3 で動作します。生の ADC 値と ADC ピンの電圧（mV）を出力し、すべての測定値にチップ固有の鍵で署名して、Wi-Fi でアップロードします。校正済みのガス濃度は出せず、認証済みの安全機器でもありません。",
          ],
        },
        "candidate-parts": {
          title: "接続チェックリスト",
          bullets: [
            "クラシック ESP32 の場合、配線図ではセンサー 1 個目に GPIO 34（ADC1）、任意の 2 個目に GPIO 35 を使います。ブラウザで、対応するほかの ADC1 ピンも選べます。",
            "使用するセンサーモジュールに合った容量の、別の安定化 5 V 電源を使い、ESP32 は別に給電します。センサーの GND、電源のマイナス、ESP32 の GND をつなぎます。",
            "5 V のアナログ出力には、チャンネルごとに ADC の手前へ 12 kΩ（直列）/ 20 kΩ（GND へ）の分圧回路を入れます。ADC 側の電圧が 3.3 V 以下であることを確認してください。まずモジュールを確認し、すでに制限された出力をさらに分圧しないでください。",
            "DOUT は使いません。センサーモジュールとボードのリビジョンを記録し、メーカー指定のウォームアップを守ってください。生の ADC 値は ppm でも AQI でも危険判定でもありません。",
            "ファームウェアを書き込むと、ESP32 にある既存のプログラムとデータが消えます。書き換えてよいボードだけを使ってください。",
          ],
          links: ["参加フローを開く"],
        },
        "module-differences": {
          title: "モジュールの型番が重要な理由",
          paragraphs: [
            "センサー IC とブレイクアウトモジュールは同じものではありません。モジュールによって、レギュレーター、レベル変換、ピン表記、アナログ出力の範囲が異なります。MQ 系のモジュールはヒーターへの給電も必要で、ESP32 の入力に直接つなぐと危険な電圧が出ることがあります。接続を設計する前に、使うボードとモジュールのデータシートを確認してください。",
          ],
        },
        "electrical-safety": {
          title: "電気的な安全",
          paragraphs: [
            "組み立て前に、ロジック電圧、センサーモジュールの要件、ピン割り当て、ヒーター電流、出力レベルをメーカーの資料と照らし合わせてください。正体のわからないモジュールの出力を ESP32 の入力に直接つながないでください。テストに使ったボードとモジュールの正確なリビジョンを記録してください。",
          ],
          callout: "BME688 はハードウェアのロードマップにあります。現在のノードファームウェアは MQ-135 と MQ-3 に対応しています。どのモジュールも、電源を入れる前に電圧とピン表記を確認してください。",
        },
      },
    },
    "firmware": {
      title: "ファームウェアとノードのソフトウェア",
      description: "roint-node ファームウェア：デバイス鍵、USB プロトコル、署名付きアップロード。",
      sections: {
        overview: {
          title: "すべてのノードに 1 つのファームウェア",
          paragraphs: [
            "参加フローは、ブラウザから直接クラシック ESP32 や ESP32-S3 に roint-node を書き込みます。同じファームウェアで、対応する任意のアナログピンに MQ-135 / MQ-3 センサーを 1〜2 個扱えます。",
          ],
          bullets: [
            "デバイス ID：初回起動時にハードウェア乱数生成器で P-256 鍵を生成し、フラッシュに保存します。ノード ID は SHA-256(公開鍵) の先頭 8 バイトです。",
            "ハードウェア検証：サーバーから届く一度きりのチャレンジに USB 経由で署名します。",
            "ライブテスト：2 秒ごとに生の測定値を USB に出力します。",
            "署名付きアップロード：10 秒ごとに X-ROInt-Signature ヘッダー（本文そのものの SHA-256 に対する DER 形式の ECDSA）付きで測定値を POST します。",
            "実時刻（0.3）：NTP で時計を合わせ、各アップロードに measured_at を付けるので、測定値は取得した時刻を保ちます。",
            "オフラインバッファ（0.3）：アップロードできないときも 30 秒ごとに測定値に署名してフラッシュに保存し（約 12 時間分）、あとで古い順に送ります。ネットワークは最大 24 時間遅れのバッファ済み測定値を受け付けます。",
            "設定用ホットスポット（0.3）：BOOT を 3 秒押す（または Wi-Fi 未設定で起動する）と、ROInt-xxxxxx という Wi-Fi ネットワークが開き、スマートフォンから新しいネットワークを選べる設定ページが表示されます。変更できるのは Wi-Fi だけで、10 分後に閉じます。",
            "サンプルセッション（0.4）：ノードは通常のアップロードへの応答からガイド付き記録を受け取り、1 Hz で記録して、記録全体に署名します。",
            "安定性の修正（0.4.1）：以前のバージョンはアップロード直後にクラッシュし（リセット理由は panic または watchdog）、約 10 秒ごとに再起動することがありました。USB で更新してください。ノード ID はそのままです。",
            "セキュリティ（0.4.2、最新）：roint.network へのアップロードでサーバー証明書を確認するため、悪意のある Wi-Fi がネットワークになりすますことはできません。また、Wi-Fi が切れても設定用ホットスポットが勝手に開かなくなりました。USB で更新してください。ノード ID はそのままです。",
          ],
        },
        "keep-your-id": {
          title: "更新してもノード ID は変わりません",
          paragraphs: [
            "ノードの鍵は、ファームウェア更新で書き換えられないフラッシュ領域（0x9000 の NVS）にあります。そのため更新しても、同じノード・名前・報酬・履歴が保たれます。別のファームウェアが入ったボードにインストールしたときだけ鍵が消え、新しいノードになります。",
            "消去の前には必ず確認があります。別のファームウェアが入ったボードでは、何が消えるかが表示されます。すでに ROInt Node であるボードでは、Keep this node（更新、ID はそのまま）か、鍵を破棄して ERASE の入力が必要な Erase and start as a new node を選べます。",
            "フルインストール後の初回起動ではオフラインバッファ用の領域を準備するため、ボードが応答するまで最大 30 秒かかることがあります。",
            "参加し直さずに更新や Wi-Fi の変更をするには：App → Add node →「A node I already have」を選び、USB で接続します。移設後のノードの位置もそこから更新できます。",
          ],
        },
        "usb-protocol": { title: "USB プロトコル", paragraphs: ["1 行に 1 つの JSON オブジェクト、115200 baud。ブラウザが送るコマンド："] },
        build: {
          title: "自分でビルドする",
          callout: "初回のインストールではボードが消去されますが、更新ではノード ID が保たれます。Wi-Fi の情報はボード内に残り、ROInt に送られることはありません。クラシック ESP32 のビルドは huge_app パーティションテーブルを使います（アプリ 3 MB、オフラインバッファ用 896 KB）。",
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
    "authentication": {
      title: "API キー",
      description: "API はキーなしで使えます。ウォレットでサインインして作る無料のキーで、上限が上がります。",
      body: `すべてのエンドポイントは公開されています。キーはあなたを識別するだけなので、同じ IP を共有する匿名の呼び出しより高い上限が使えます。

| ティア | 入手方法 | 1 分あたり | UTC 1 日あたり |
|---|---|---|---|
| 匿名 | 何もしなくてよい | 30 | IP ごとに 1,000 |
| 無料 | [API キー](/app/api) でウォレットを使ってサインイン | 300 | 50,000 |
| 研究 | プロジェクトの簡単な説明を添えて GitHub で依頼 | 1,200 | 500,000 |

## キーを作成する {#create-a-key}

1. [roint.network/app/api](/app/api) を開きます。
2. ウォレットでサインインします(Sign-In with Ethereum:署名 1 回、トランザクションなし、メール不要)。
3. キーを作成してコピーします。キーは \`roint_\` で始まり、表示は 1 回だけです。

キーは複数持てます。同じページで名前を付けたり、どれでも失効させたりできます。

## キーを送る {#send-the-key}

次のどちらかのヘッダーを使います:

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

どのティアが適用されたかは、すべてのレスポンスの \`X-ROInt-Tier\` に示されます。

> **メモ:** 不明なキーや失効したキーには \`401 unauthorized\` が返ります。リクエストが黙って匿名扱いになることはありません。キーなしで呼び出すつもりなら、ヘッダーを外してください。

## キーを秘密にする {#keep-keys-private}

キーはウォレットのクォータに結び付いています。フロントエンドのコードや公開リポジトリではなく、サーバーや環境変数に置いてください。漏れた場合は [API キー](/app/api) で失効させ、新しいキーを作成します。`,
    },
    "rate-limits": {
      title: "レート制限",
      description: "ティアごとの 1 分あたり・1 日あたりの上限、それを知らせるヘッダー、待ってから再試行する方法。",
      body: `上限はキーごと(匿名の呼び出しは IP ごと)に、1 分間のウィンドウと UTC の 1 日単位で数えます。

| ティア | 1 分あたり | UTC 1 日あたり |
|---|---|---|
| 匿名 | 30 | 1,000 |
| 無料キー | 300 | 50,000 |
| 研究キー | 1,200 | 500,000 |

## ヘッダー {#headers}

エラーを含むすべてのレスポンスで、現在の状況がわかります:

| ヘッダー | 意味 |
|---|---|
| \`X-RateLimit-Limit\` | 現在の 1 分間に許可されるリクエスト数 |
| \`X-RateLimit-Remaining\` | 現在の 1 分間に残っているリクエスト数 |
| \`X-RateLimit-Reset\` | 1 分間がリセットされるまでの秒数 |
| \`X-ROInt-Tier\` | \`anonymous\`、\`free\`、\`research\` のいずれか |

## 上限に達したとき {#when-you-hit-the-limit}

秒単位の \`Retry-After\` ヘッダー付きで \`429 rate_limited\` が返ります。その時間だけ待ってから再試行します:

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

Python SDK はこれを自動で行います。

> **ヒント:** 履歴をまとめて取得するなら、読み取り値をページ送りする代わりに[日次データセット](/developers/datasets)(1 日 1 ファイル)をダウンロードしてください。リクエスト 1 回で済みます。`,
    },
    "responses": {
      title: "レスポンスとエラー",
      description: "レスポンスの形式、ページ分割、エラーコード、すべてのエンドポイントに共通するルール。",
      body: `## レスポンスの形式 {#the-envelope}

すべてのレスポンスは JSON で、次の 3 つの形のいずれかです:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## ページ分割 {#pagination}

一覧は \`page\`(1 から)と \`limit\`(既定 25、最大 100。読み取り値は最大 1,000)を受け付けます。\`page\` オブジェクトで現在の位置がわかります:

| フィールド | 意味 |
|---|---|
| \`number\` | このページ |
| \`size\` | 1 ページあたりの件数 |
| \`total\` | 一覧全体の件数 |
| \`pages\` | ページ数 |

\`number\` が \`pages\` と等しくなるまで \`page + 1\` を要求し続けます。SDK はページ送りを自動で行います。

## エラー {#errors}

| ステータス | \`code\` | 発生する場面 |
|---|---|---|
| 400 | \`bad_request\` | パラメーターがないか無効。どれかは \`message\` に示されます |
| 401 | \`unauthorized\` | API キーが不明か失効済み |
| 404 | \`not_found\` | そのノード、アップロード、日付、モジュールが存在しない |
| 429 | \`rate_limited\` | 上限を超えた。\`Retry-After\` を参照 |
| 503 | \`unavailable\` | 依存先(データベースまたはチェーン)に一時的に接続できない。再試行してください |

## ルール {#conventions}

- **時刻**は UTC の ISO-8601 形式です(\`2026-10-31T17:37:00.000Z\`)。日付は UTC の日です(\`2026-10-31\`)。
- **ノード ID** はノードの公開鍵から導いた 16 文字の 16 進数です。
- **ハッシュ**は \`0x\` なしの小文字 16 進 SHA-256 です。トランザクションハッシュとアドレスには \`0x\` が付きます。
- **トークン量**は小数点以下 18 桁の基本単位による 10 進文字列で、読みやすい \`tROINT\` 文字列が隣に付きます。
- **シミュレーションデータ**:オープンなノードシミュレーターが作ったものにはすべて \`simulated: true\` が付きます。除外するには \`origin=real\` を指定します。
- **CORS** は開放されているので、ブラウザーアプリから API を直接呼び出せます。

API はセマンティック バージョニングに従います。このドキュメントは [OpenAPI 3.1 仕様](/v1/openapi.json)に対応しています。`,
    },
    "limits": {
      title: "キーとレート制限を扱う",
      description: "レート制限ヘッダーでリクエストのペースを調整し、429 のときは正しく再試行します。",
      body: `キーなし:IP ごとに 1 分 30 回、1 日 1,000 回。無料キー([API キー](/app/api) でウォレットを使ってサインイン):1 分 300 回、1 日 50,000 回。ヘッダーを読んでペースを調整し、\`429\` のときは \`Retry-After\` 秒待ちます。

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

詳しくは[レート制限](/developers/rate-limits)を参照してください。`,
    },
    "verify-dataset": {
      title: "日次データセットを検証する",
      description: "1 日分のオープンデータセットをダウンロードし、Peaq に記録されたハッシュとバイト単位で照合します。",
      body: `UTC の 1 日が終わるたびに、その日の読み取り値がすべて 1 つの CSV になります。その SHA-256 はオンチェーンに記録されるので、ダウンロードしたファイルをバイト単位で検証できます。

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

Parquet 版(\`?format=parquet\`)は同じ行を型付きで持ちます。記録されたファイルではありませんが、レスポンスには両方のハッシュが付きます:\`X-ROInt-SHA256\`(Parquet ファイル)と \`X-ROInt-CSV-SHA256\`(記録された CSV)。[データセット](/developers/datasets)を参照してください。`,
    },
    "reward-root": {
      title: "報酬ルートを再構築する",
      description: "公開リストから日次の tROINT 報酬ルートを再構築し、Peaq 上のコントラクトと照合します。",
      body: `1 日に 1 回、各ウォレットが獲得した tROINT の合計が RewardDistributor 上の 1 つのマークルルートになります。リスト全体は公開されています。ツリーを再構築してチェーンと照合してください。[報酬](/developers/rewards)を参照してください。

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
      title: "Python で読み取り値を分析する",
      description: "ノードの読み取り値を pandas に読み込んでリサンプリングします。ページ送りとレート制限は処理済みです。",
      body: `SDK なら 1 行です:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## SDK を使わない場合 {#without-the-sdk}

読み取り値をページごとに取得し(1 ページ最大 1,000 件、ウィンドウは最長 7 日)、レート制限に達したら行儀よく待ちます:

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

## 1 日分をまとめて取得する {#a-whole-day-at-once}

丸 1 日分なら、データセットのほうが速く、リクエストも 1 回で済みます:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "実データとシミュレーションデータ",
      description: "物理ボードとオープンなノードシミュレーターを見分け、どちらでも絞り込めます。",
      body: `ROInt には物理ボードのほかにオープンなノードシミュレーターがあり、物理ネットワークが大きくなる前にツールやモデルを開発・テストできます。シミュレーションノードは同じ API と同じチェーンを使います。それらが作るものにはすべて、ノード、アップロード、セッション、データセットの行に \`simulated: true\` が付き、請求できる報酬は一切受け取りません。

\`origin\` で絞り込みます:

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

> **ヒント:** 結果を物理ハードウェアのデータだけに限る必要があるなら、ネットワークに現在シミュレーションノードがなくても、常に \`origin=real\` を指定してください。`,
    },
  },
};

export default t;
