// Docs in Turkish. Text only, laid over the English pages (see ./types.ts and TRANSLATING.md):
// code, links and anchors stay as in English; tests/docs-i18n.test.ts checks that they line up.

import type { DocsTranslation } from "./types";

const t: DocsTranslation = {
  docs: {
    "quickstart": {
      title: "ROInt'e başlayın",
      description: "Her şey tek yerde: ROInt nedir, bu herkese açık betada neler çalışıyor ve bir ESP32 ile bir MQ-135'ten tarayıcınızdaki canlı sensör okumalarına nasıl gidilir.",
      sections: {
        "what-is-roint": {
          title: "ROInt nedir",
          paragraphs: [
            "ROInt (Real-time Olfactory Intelligence Network), düşük maliyetli elektronik burunlardan oluşan dünya çapında bir ağ kuran açık kaynaklı bir projedir. Üç katman birlikte çalışır: ROInt Node'lar (gaz sensörlü bir ESP32) okuma toplar, Peaq blokzinciri her düğüme doğrulanabilir bir kimlik verir ve ödülleri kaydeder, açık yapay zekâ araştırması da incelenmiş verileri kokuları tanıyan modellere dönüştürür.",
            "Arkasındaki araştırma sorusu: ucuz ve birbirinden farklı sensörlerden oluşan bir ağ, cihazlar, yerler ve zaman boyunca kokuları güvenilir biçimde tanıyabilir mi?",
          ],
        },
        "what-is-a-node": {
          title: "ROInt Node nedir",
          paragraphs: [
            "ROInt Node fiziksel bir sensör cihazıdır: ortamı ölçmek ya da numune kaydetmek için bir yere yerleştirilmiş, sensörleriyle birlikte bir ESP32 (bugün MQ-135 ve MQ-3, ileride gürültü ve diğer modüller). İlk açılışta çipi, çipten hiç çıkmayan bir özel anahtar üretir; düğüm kimliği bu anahtardan türetilir, yani aynı kart her zaman aynı düğümdür. Gönderdiği her okuma bu anahtarla imzalanır ve düğümü sahiplenen cüzdana aittir.",
            "Blokzincirde \"düğüm\" genellikle zinciri çalıştıran bir bilgisayar demektir. ROInt Node bunu yapmaz. DePIN anlamında bir veri düğümüdür: gerçek dünyadan ölçümler sağlar; Peaq blokzinciri (Peaq'in kendi doğrulayıcıları tarafından işletilir) bu verilerin kanıtlarını ve düğümün zincir üstü kimliğini tutar.",
          ],
          bullets: [
            "Yaptıkları: havayı (ileride gürültüyü) ölçer, her okumayı çip anahtarıyla imzalar, ROInt ağına yükler, gezginde görünür ve sahibi için test ödülleri (tROINT) kazanır.",
            "Yapmadıkları: blokzinciri depolamaz veya doğrulamaz, blok üretmez, mutabakatta oy kullanmaz, fon tutmaz, kendine ait token ya da gas gerektirmez.",
            "ROInt ağ sunucusu her imzayı ve veri kalitesini kontrol eder, veriyi saklar ve Peaq üzerinde kanıtlara mühürler.",
            "Düğümleriniz cüzdanınıza aittir: cüzdan onları sahiplenir, değişiklikleri (ad, amaç, devir) imzalar ve ödülleri alır.",
          ],
          callout: "Kısacası: ROInt Node, kendi kriptografik kimliği olan sensör kutunuzdur. Doğrulayıcı, madenci ya da tam düğüm değildir.",
          links: ["Sözlük"],
        },
        "beta-status": {
          title: "Herkese açık betada neler çalışıyor",
          bullets: [
            "Katkıcı uygulamasından gerçek bir ESP32 + MQ-135 / MQ-3 ile katılın: oluşturulan bağlantı şeması, tarayıcıdan yazılım yükleme, donanım doğrulaması, cüzdanla sahiplenme ve düğümünüz için bir ad ve avatar.",
            "Bir cüzdan, birçok düğüm, her biri kendi sensörleriyle. Düğümler yeniden adlandırılabilir, USB üzerinden yönetilebilir (Wi-Fi, yazılım, konum) ve iki imzayla başka bir cüzdana devredilebilir.",
            "Her 10 saniyede bir imzalı yüklemeler; gezgine, düğüm sayfalarına ve uygulamaya canlı aktarılır.",
            "Firmware 0.4.2 (güncel): Wi-Fi olmadan yaklaşık 12 saat imzalı okuma saklayan çevrim dışı tampon, Wi-Fi'yi telefondan değiştirmek için bir kurulum erişim noktası (BOOT'a basılı tutun), rehberli numune oturumları ve sunucu sertifikasını kontrol eden yüklemeler.",
            "Test ödülleri: geçerli yükleme başına 0,01 tROINT (düğüm başına günde en çok 50), seviyeler, seriler, başarılar ve tek bir herkese açık sıralama. Tüm hesap için Ödüller ve işlemler sayfasına bakın.",
            "Yapay zekâ: otomatik koku olayı tespiti ve sahiplerin etiketleriyle eğitilmiş açık bir model.",
            "Kanıt: yüklemeler Merkle köklerine mühürlenip Peaq'e gönderilir; biten her gün, hash'i (ve sabitlendiğinde IPFS adresi) zincire yazılan açık bir CSV olarak yayımlanır.",
            "Kimlik: zincir üstü NodeRegistry sözleşmesi her çipin kendi P-256 imzasını kontrol eder. İsteğe bağlı kamera doğrulaması düğüme mavi tik verir.",
            "Katılmanın iki yolu: ortam izleme (bir kez kurulur) ya da numune toplama (adlandırılmış numunelerin rehberli, imzalı, bütünlük ve fizik açısından kontrol edilen kayıtları) veya ikisi birden.",
            "Peaq Agung'da zincir üstünde: veri kanıtları, NodeRegistry ve uygulamadan (Rewards) talep ettiğiniz günlük tROINT ödül kökleri.",
          ],
        },
        "what-you-need": {
          title: "Neye ihtiyacınız var",
          bullets: [
            "Klasik ESP32 veya ESP32-S3 geliştirme kartı ve bir USB veri kablosu (yalnızca şarj kabloları çalışmaz).",
            "Bir MQ-135 (veya MQ-3) analog gaz sensörü modülü.",
            "Sensör ısıtıcısı için regüleli bir 5 V güç kaynağı ve sensör başına iki direnç: 12 kΩ ve 20 kΩ.",
            "Masaüstü bilgisayarda Chrome veya Edge (Web Serial gerekir).",
            "İsteğe bağlı: testnet'e katılmak için MetaMask gibi bir EVM cüzdanı.",
          ],
        },
        path: {
          title: "5 adımlık yol",
          steps: [
            {
              title: "Donanımınızı seçin",
              detail: "Uygulamayı açın (Launch app → Add node), Classic ESP32 veya ESP32-S3'ü, ardından MQ-135 ve/veya MQ-3'ü seçin.",
            },
            {
              title: "Bağlayın",
              detail: "Tam parçalarınız için oluşturulan bağlantı şemasını izleyin: 5 V kaynak VCC'ye, ortak toprak ve AOUT'tan gösterilen GPIO'ya 12 kΩ / 20 kΩ gerilim bölücü.",
            },
            {
              title: "Bağlanın ve test edin",
              detail: "USB'yi takıp Connect'e tıklayın. Kartta başka bir yazılım varsa ROInt düğüm yazılımını tarayıcıdan yükleyin, ardından her sensör iyi bir sinyal gösterene kadar canlı okumaları izleyin.",
            },
            {
              title: "Adlandırın ve sahiplenin",
              detail: "Düğüme bir ad ve avatar verin (isteğe bağlı). Kartınız tek kullanımlık bir sınamayı kendi özel anahtarıyla imzalar (donanım doğrulaması) ve cüzdanınız onu sahiplenmek için imzalar. Bir düğüm kimliği ve QR kartı alırsınız.",
            },
            {
              title: "Yayına geçin",
              detail: "2,4 GHz Wi-Fi bilgilerinizi girin. Ağ ilk imzalı yüklemeyi aldığında, bir onay düğümünüzün sayfasını açar. Düğüm her 10 saniyede bir yükleme yapar ve gezginde ülkesi ve şehriyle görünür.",
            },
          ],
          links: ["Ağa katılın", "Canlı verileri keşfedin"],
        },
        wiring: {
          title: "MQ-135'i bağlamak",
          image: {
            alt: "Klasik bir ESP32 DevKit'e bağlanmış MQ-135 modülü: VCC ayrı bir 5 V kaynağa, AO 12 kΩ / 20 kΩ bölücü üzerinden GPIO 34'e, tüm topraklar birleştirilmiş",
            caption: "Klasik bir ESP32 DevKit'in GPIO 34'ünde bir MQ-135. İkinci bir sensör aynı devreyi GPIO 35'te tekrarlar. Güç vermeden önce modülünüzün pin etiketlerini kontrol edin.",
          },
          bullets: [
            "Sensör VCC → harici regüleli 5 V. ESP32'yi USB'den besleyin. Kartın 5 V/VIN pinine dışarıdan güç vermeyin.",
            "Sensör GND, kaynağın eksi ucu ve ESP32 GND → birleştirilir. Ortak toprak olmadan okumaların anlamı yoktur.",
            "Sensör AOUT → 12 kΩ → GPIO 34 ve GPIO 34 → 20 kΩ → GND. 5 V'ta bu, pinde ESP32 sınırının içinde yaklaşık 3,1 V verir.",
            "DOUT'u boş bırakın. İkinci bir sensör için GPIO 35'te kendi bölücüsüyle tekrarlayın.",
          ],
          callout: "Modülünüz AOUT'u zaten 3,3 V ile sınırlıyorsa önce ölçün ve ikinci bir bölücü eklemeyin. 4095'te takılı kalan bir okuma, pinin sınırında ya da üstünde olduğu anlamına gelir: bağlantıyı çıkarıp bölücüyü yeniden kontrol edin.",
        },
        "reading-output": {
          title: "Çıktıyı okumak",
          paragraphs: [
            "USB üzerinden düğüm yazılımı her 2 saniyede bir okuma başına bir JSON satırı yazdırır (katılım akışı bunları canlı gösterir; 115200 baud hızındaki herhangi bir seri monitör de çalışır). Wi-Fi üzerinden aynı değerleri düğümün anahtarıyla imzalayarak her 10 saniyede bir yükler.",
            "adc_raw 12 bitlik ADC değeridir (0–4095), adc_pin_mv ise ESP32 pinindeki gerilimdir. Daha yüksek değer, MQ-135'in tepki verdiği gazlardan (alkol buharı, amonyak, duman vb.) daha fazla olduğu anlamına gelir. Bunlar ham, kalibre edilmemiş değerlerdir; ppm, hava kalitesi indeksi ya da güvenlik alarmı değildir.",
          ],
        },
        troubleshooting: {
          title: "Bir şey çalışmazsa",
          bullets: [
            "Kart port listesinde görünmüyor: bir veri kablosu kullanın ve kartınızın çipi için USB-seri sürücüsünü kurun (CP210x veya CH340).",
            "Yazılım yükleme başarısız oluyor veya takılıyor: kart bağlanırken BOOT düğmesini basılı tutun, sonra bırakın.",
            "Port meşgul: kartı kullanan Arduino IDE, PlatformIO veya başka bir seri monitörü kapatın.",
            "0'a yakın okumalar: yanlış GPIO veya AOUT bağlı değil. 4095'te takılı okumalar: bölücü eksik, hemen bağlantıyı çıkarın.",
            "İlk dakikalarda okumalar kayıyor: normal ısınmadır. MQ sensörleri kararlı değerler için uzun bir alıştırma süresine ihtiyaç duyar.",
          ],
          links: ["Daha fazla sorun giderme"],
        },
        "network-details": {
          title: "Ağ bilgileri",
          callout: "Site, cüzdanınızdan yalnızca herkese açık adresinizi ister. Kurtarma ifadenizi veya özel anahtarınızı asla paylaşmayın.",
        },
        "go-further": {
          title: "Daha ileri gidin",
          bullets: [
            "Donanım ve yazılım: kart seçenekleri, BME688'li düğüm tasarımı ve yazılımın nasıl çalıştığı.",
            "Veri ve doğrulama: planlanan veri şeması, kalite kontrolleri ve kaynak izi.",
            "Araştırma: açık sorular, örnekleme protokolleri ve modellerin adil biçimde nasıl değerlendirileceği.",
            "Katkı: kod, donanım, araştırma, belgeler ve çeviri, hepsi memnuniyetle karşılanır.",
          ],
          links: [
            "Düğümleriniz, adları ve sahiplik",
            "Ödüller ve işlemler",
            "Veri kaynağı ve zincir üstü kanıtlar",
            "Donanım kurulumu",
            "Araştırma soruları",
            "Nasıl katkı verilir",
          ],
        },
      },
    },
    "hardware": {
      title: "Donanım kurulumu",
      description: "Bir sensör düğümü planlayın; montajdan önce elektriksel ve araştırma sınırlamalarını gözden geçirin.",
      sections: {
        "supported-configurations": {
          title: "Mevcut prototip",
          image: {
            alt: "Klasik bir ESP32 DevKit'e bağlanmış MQ-135 modülü: VCC ayrı bir 5 V kaynağa, AO 12 kΩ / 20 kΩ bölücü üzerinden GPIO 34'e, tüm topraklar birleştirilmiş",
            caption: "Klasik bir ESP32'de tek sensör. Katılım akışı bu şemayı tam kartınıza, sensörlerinize ve pinlerinize göre çizer. Güç vermeden önce modülünüzün pin etiketlerini kontrol edin.",
          },
          paragraphs: [
            "ROInt düğüm yazılımı (0.4.2), bir veya iki MQ-135 / MQ-3 analog sensörlü klasik ESP32 veya ESP32-S3 üzerinde çalışır. Ham ADC değerlerini ve ADC pinindeki milivoltu bildirir, her okumayı çipin kendi anahtarıyla imzalar ve Wi-Fi üzerinden yükler. Kalibre edilmiş gaz derişimi vermez ve sertifikalı bir güvenlik cihazı değildir.",
          ],
        },
        "candidate-parts": {
          title: "Bağlantı kontrol listesi",
          bullets: [
            "Klasik ESP32'de şema bir sensör için GPIO 34'ü (ADC1), isteğe bağlı ikinci sensör için GPIO 35'i kullanır. Tarayıcı, desteklenen diğer ADC1 pinlerini seçmenize izin verir.",
            "Tam sensör modül(ler)ine göre boyutlandırılmış ayrı, regüleli bir 5 V kaynak kullanın; ESP32'yi ayrıca besleyin. Sensör toprağını, kaynağın eksi ucunu ve ESP32 toprağını birleştirin.",
            "5 V analog çıkış için, ADC'den önce her kanala 12 kΩ seri / GND'ye 20 kΩ bölücü koyun. ADC noktasının ≤3,3 V kaldığını doğrulayın. Önce modülü kontrol edin: zaten sınırlanmış bir çıkışı bir kez daha bölmeyin.",
            "DOUT'u kullanmayın. Sensör modülü ve kart revizyonunu not edin, üreticinin belirttiği ısınma süresine uyun. Ham ADC değerleri ppm, hava kalitesi indeksi ya da tehlike tespiti anlamına gelmez.",
            "Yazılımı yüklemek ESP32'deki mevcut programı ve verileri siler. Yalnızca yeniden yüklemeye hazır olduğunuz bir kart kullanın.",
          ],
          links: ["Katılım akışını açın"],
        },
        "module-differences": {
          title: "Tam modül neden önemli",
          paragraphs: [
            "Bir sensör yongası ile bir modül kartı birbirinin yerine geçmez: kartların regülatörleri, seviye dönüştürücüleri, pin etiketleri ve analog çıkış aralıkları farklı olabilir. MQ ailesi modüller ayrıca ısıtıcı beslemesi gerektirir ve ESP32 girişlerine doğrudan bağlamak için güvenli olmayan gerilimler verebilir. Bir bağlantı tasarlamadan önce kullandığınız kartın ve modülün veri sayfalarını doğrulayın.",
          ],
        },
        "electrical-safety": {
          title: "Elektrik güvenliği",
          paragraphs: [
            "Montajdan önce mantık gerilimini, sensör modülünün gereksinimlerini, pin eşlemesini, ısıtıcı akımını ve çıkış seviyelerini üreticinin belgeleriyle karşılaştırın. Bilinmeyen bir modül çıkışını doğrudan bir ESP32 girişine bağlamayın. Her testte kullanılan kartın ve modülün tam revizyonunu kaydedin.",
          ],
          callout: "BME688 donanım yol haritasında; mevcut düğüm yazılımı MQ-135 ve MQ-3'ü destekler. Herhangi bir modüle güç vermeden önce gerilimini ve pin etiketlerini doğrulayın.",
        },
      },
    },
    "firmware": {
      title: "Düğüm yazılımı (firmware)",
      description: "roint-node yazılımı: cihaz anahtarı, USB protokolü ve imzalı yüklemeler.",
      sections: {
        overview: {
          title: "Her düğüm için tek yazılım",
          paragraphs: [
            "Katılım akışı roint-node yazılımını klasik ESP32 veya ESP32-S3 kartlara doğrudan tarayıcıdan yükler. Aynı yazılım, desteklenen herhangi bir analog pinde bir veya iki MQ-135 / MQ-3 sensörünü yönetir.",
          ],
          bullets: [
            "Cihaz kimliği: ilk açılışta donanım rastgele sayı üreteciyle oluşturulan ve flash belleğe kaydedilen bir P-256 anahtarı. Düğüm kimliği, SHA-256(açık anahtar) değerinin ilk 8 baytıdır.",
            "Donanım doğrulaması: sunucunun tek kullanımlık sınamalarını USB üzerinden imzalar.",
            "Canlı test: her 2 saniyede bir ham okumaları USB üzerinden yazdırır.",
            "İmzalı yüklemeler: okumaları her 10 saniyede bir X-ROInt-Signature başlığıyla gönderir (POST) (tam gövdenin SHA-256'sı üzerinde DER biçiminde ECDSA).",
            "Gerçek zaman (0.3): saatini NTP ile ayarlar ve her yüklemeye measured_at ekler; böylece okumalar alındıkları anı korur.",
            "Çevrim dışı tampon (0.3): yüklemeler ulaşamazsa her 30 saniyede bir okuma imzalamaya devam eder ve flash belleğe kaydeder (yaklaşık 12 saat), ardından birikenleri en eskiden başlayarak gönderir. Ağ, tamponlanmış okumaları 24 saate kadar gecikmeyle kabul eder.",
            "Kurulum erişim noktası (0.3): BOOT'u 3 saniye basılı tutun (veya Wi-Fi ayarlanmadan başlatın); ROInt-xxxxxx adlı bir Wi-Fi ağı açılır ve telefonunuzdan yeni ağ seçebileceğiniz bir sayfa sunar. Orada yalnızca Wi-Fi değiştirilebilir; 10 dakika sonra kapanır.",
            "Numune oturumları (0.4): düğüm, normal yüklemesine gelen yanıttan rehberli bir kaydı alır, 1 Hz'de kaydeder ve tüm kaydı imzalar.",
            "Kararlılık düzeltmesi (0.4.1): önceki sürümler bir yüklemeden hemen sonra çökebiliyor (yeniden başlatma nedeni panic veya watchdog) ve ~10 saniyede bir yeniden başlıyordu. USB ile güncelleyin; düğüm kimliğiniz korunur.",
            "Güvenlik (0.4.2, güncel): roint.network'e yapılan yüklemeler sunucunun sertifikasını kontrol eder, böylece kötü niyetli bir Wi-Fi ağın yerine geçemez; kurulum erişim noktası da Wi-Fi kesildiğinde artık kendiliğinden açılmaz. USB ile güncelleyin; düğüm kimliğiniz korunur.",
          ],
        },
        "keep-your-id": {
          title: "Güncellemeler düğüm kimliğinizi korur",
          paragraphs: [
            "Düğümün anahtarı, yazılım güncellemelerinin dokunmadığı flash depolamada (0x9000'deki NVS) durur; bu yüzden güncelleme aynı düğümü, adı, ödülleri ve geçmişi korur. Yalnızca başka bir yazılım çalıştıran karta kurulum yapmak onu siler ve yeni bir düğüm oluşturur.",
            "Her silme önce sorulur. Başka yazılım çalıştıran bir kart neyin silineceğini gösterir. Zaten ROInt Node olan bir kart Keep this node (güncelle, kimlik korunur) ya da anahtarı yok eden ve ERASE yazmanızı isteyen Erase and start as a new node seçeneklerini sunar.",
            "Tam kurulumdan sonraki ilk açılış çevrim dışı tampon depolamasını hazırlar ve kartın yanıt vermesi 30 saniyeyi bulabilir.",
            "Yeniden katılmadan güncellemek veya Wi-Fi değiştirmek için: App → Add node → \"A node I already have\" ve USB ile bağlayın. Oradan, taşındıktan sonra düğümün konumunu da güncelleyebilirsiniz.",
          ],
        },
        "usb-protocol": {
          title: "USB protokolü",
          paragraphs: [
            "Her satırda bir JSON nesnesi, 115200 baud. Tarayıcının gönderdiği komutlar:",
          ],
        },
        build: {
          title: "Kendiniz derleyin",
          callout: "İlk kurulum kartı siler; güncellemeler düğüm kimliğini korur. Wi-Fi bilgileri kartta kalır ve asla ROInt'e gönderilmez. Klasik ESP32 derlemesi huge_app bölüm tablosunu kullanır (3 MB uygulama, çevrim dışı tampon için 896 KB).",
        },
      },
    },
  },
  dev: {
    "quickstart": {
      title: "Hızlı başlangıç",
      description: "ROInt Open API'ye ilk isteğinizi bir dakikadan kısa sürede yapın. Anahtar yok, kayıt yok.",
      body: `ROInt Open API, ağın ürettiği her şeyi sunar: ROInt Node'lar ve ham sensör okumaları, Peaq üzerinde Merkle kanıtlarıyla imzalı yüklemeler, günlük açık veri kümeleri, ödüller ve yapay zekâ modülleri. Ücretsizdir, açıktır ve CORS'u destekler; bu yüzden onu bir sunucudan, bir not defterinden veya tarayıcıdan çağırabilirsiniz.

Temel URL \`https://roint.network/v1\` adresidir.

## 1. API'yi çağırın {#1-call-the-api}

Anahtar gerekmez. Ağın bir özetini isteyin:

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

Her yanıt, sonucu \`data\` altında taşıyan JSON'dur. Listelerde ayrıca bir \`page\` nesnesi bulunur; hatalarda ise onun yerine bir \`error\` nesnesi vardır. Bkz. [Yanıtlar ve hatalar](/developers/responses).

## 2. Düğümleri listeleyin ve verilerini okuyun {#2-list-nodes-and-read-their-data}

Şu anda çevrimiçi olan düğümleri listeleyin, ardından birinden son 24 saatin okumalarını isteyin:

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

Okumalar MQ gaz sensörlerinden gelen **ham ve kalibre edilmemiş** değerlerdir: bunları derişim olarak değil, zaman içindeki ve yerler arasındaki değişimi karşılaştırmak için kullanın.

## 3. Ücretsiz bir anahtar alın {#3-get-a-free-key}

Anahtarsız dakikada 30 istek hakkınız vardır. Dakikada 300 için [API anahtarları](/app/api) sayfasında cüzdanınızla oturum açın (tek imza, e-posta yok) ve anahtarı \`X-API-Key\` başlığında gönderin:

\`\`\`bash
curl -H "X-API-Key: roint_..." https://roint.network/v1/nodes
\`\`\`

Bkz. [API anahtarları](/developers/authentication) ve [Hız sınırları](/developers/rate-limits).

## 4. Güvenmeyin, doğrulayın {#4-verify-don-t-trust}

ROInt'i farklı kılan şey: sunucumuza güvenmek zorunda değilsiniz. Her yükleme, Peaq blokzincirine yazılmış bir köke giden bir Merkle kanıtıyla gelir ve her günlük veri kümesinin hash'i zincirdedir. [Bir okumayı kendiniz doğrulayın](/developers/guides/verify-reading) rehberi tüm kontrolü yaklaşık 20 satırda gösterir.

## Sonraki adımlar {#next-steps}

- [Temel kavramlar](/developers/nodes-and-readings): düğümler, yüklemeler, kanıtlar ve veri kümeleri nasıl bir araya gelir.
- [API başvurusu](/developers/reference): tarayıcınızdan canlı isteklerle tüm uç noktalar.
- [Python SDK](/developers/sdk-python) ve [TypeScript SDK](/developers/sdk-typescript).`,
    },
  },
};

export default t;
