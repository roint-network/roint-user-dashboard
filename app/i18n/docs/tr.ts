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
    "authentication": {
      title: "API anahtarları",
      description: "API anahtarsız çalışır. Cüzdanınızla giriş yaparak oluşturduğunuz ücretsiz bir anahtar limitlerinizi yükseltir.",
      body: `Tüm uç noktalar herkese açıktır. Anahtar yalnızca sizi tanımlar; böylece aynı IP'yi paylaşan anonim çağrılardan daha yüksek limitler alırsınız.

| Seviye | Nasıl alınır | Dakikada | UTC gününde |
|---|---|---|---|
| Anonim | Bir şey yapmanız gerekmez | 30 | IP başına 1.000 |
| Ücretsiz | [API anahtarları](/app/api) sayfasında cüzdanınızla giriş yapın | 300 | 50.000 |
| Araştırma | Projenin kısa bir açıklamasıyla GitHub'da isteyin | 1.200 | 500.000 |

## Anahtar oluşturun {#create-a-key}

1. [roint.network/app/api](/app/api) adresini açın.
2. Cüzdanınızla giriş yapın (Sign-In with Ethereum: tek imza, işlem yok, e-posta yok).
3. Bir anahtar oluşturup kopyalayın. Anahtarlar \`roint_\` ile başlar ve yalnızca bir kez gösterilir.

Birden fazla anahtarınız olabilir; aynı sayfada onlara ad verebilir ve istediğinizi iptal edebilirsiniz.

## Anahtarı gönderin {#send-the-key}

İki başlıktan birini kullanın:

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

Her yanıt, hangi seviyenin uygulandığını \`X-ROInt-Tier\` içinde bildirir.

> **Not:** Bilinmeyen veya iptal edilmiş bir anahtar \`401 unauthorized\` alır; istek sessizce anonime düşürülmez. Anahtarsız çağırmak istediyseniz başlığı kaldırın.

## Anahtarları gizli tutun {#keep-keys-private}

Anahtarlar cüzdanınızın kotasına bağlıdır. Onları ön yüz kodunda veya herkese açık depolarda değil, bir sunucuda ya da ortam değişkenlerinde tutun. Biri sızarsa [API anahtarları](/app/api) sayfasında iptal edip yenisini oluşturun.`,
    },
    "rate-limits": {
      title: "İstek limitleri",
      description: "Seviyeye göre dakikalık ve günlük limitler, bunları bildiren başlıklar ve yeniden denemeden önce nasıl bekleneceği.",
      body: `Limitler anahtar başına, anonim çağrılarda ise IP başına; bir dakikalık pencerede ve UTC günü başına sayılır.

| Seviye | Dakikada | UTC gününde |
|---|---|---|
| Anonim | 30 | 1.000 |
| Ücretsiz anahtar | 300 | 50.000 |
| Araştırma anahtarı | 1.200 | 500.000 |

## Başlıklar {#headers}

Hatalar dahil her yanıt durumunuzu bildirir:

| Başlık | Anlamı |
|---|---|
| \`X-RateLimit-Limit\` | Geçerli dakikada izin verilen istek sayısı |
| \`X-RateLimit-Remaining\` | Geçerli dakikada kalan istek sayısı |
| \`X-RateLimit-Reset\` | Dakikanın sıfırlanmasına kalan saniye |
| \`X-ROInt-Tier\` | \`anonymous\`, \`free\` veya \`research\` |

## Limite ulaştığınızda {#when-you-hit-the-limit}

Saniye cinsinden bir \`Retry-After\` başlığıyla \`429 rate_limited\` alırsınız. O kadar bekleyin, sonra yeniden deneyin:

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

Python SDK bunu sizin yerinize yapar.

> **İpucu:** Geçmişin tamamı için okumaları sayfa sayfa gezmek yerine bir [günlük veri seti](/developers/datasets) indirin (her gün için bir dosya). Tek bir istek tutar.`,
    },
    "responses": {
      title: "Yanıtlar ve hatalar",
      description: "Yanıt zarfı, sayfalama, hata kodları ve tüm uç noktaların uyduğu kurallar.",
      body: `## Zarf {#the-envelope}

Her yanıt şu üç biçimden birinde JSON'dur:

\`\`\`json One object
{ "data": { "id": "302babc01a8f7d64", "name": "mq3-raksi-hound" } }
\`\`\`

\`\`\`json A list
{ "data": [ { "id": "302babc01a8f7d64" } ], "page": { "number": 1, "size": 25, "total": 2, "pages": 1 } }
\`\`\`

\`\`\`json An error
{ "error": { "code": "not_found", "message": "No node with that ID." } }
\`\`\`

## Sayfalama {#pagination}

Listeler \`page\` (1'den başlar) ve \`limit\` (varsayılan 25, en çok 100; okumalarda en çok 1.000) alır. \`page\` nesnesi nerede olduğunuzu gösterir:

| Alan | Anlamı |
|---|---|
| \`number\` | Bu sayfa |
| \`size\` | Sayfa başına öğe |
| \`total\` | Listenin tamamındaki öğe sayısı |
| \`pages\` | Sayfa sayısı |

\`number\`, \`pages\` değerine eşit olana kadar \`page + 1\` istemeye devam edin. SDK'lar sayfaları sizin için dolaşır.

## Hatalar {#errors}

| Durum | \`code\` | Ne zaman |
|---|---|---|
| 400 | \`bad_request\` | Bir parametre eksik veya geçersiz; hangisi olduğunu \`message\` söyler |
| 401 | \`unauthorized\` | API anahtarı bilinmiyor veya iptal edilmiş |
| 404 | \`not_found\` | Böyle bir düğüm, yükleme, gün veya modül yok |
| 429 | \`rate_limited\` | Limitinizi aştınız; \`Retry-After\` değerine bakın |
| 503 | \`unavailable\` | Bir bağımlılığa (veritabanı veya zincir) kısa süreliğine ulaşılamıyor; yeniden deneyin |

## Kurallar {#conventions}

- **Zamanlar** UTC'de ISO-8601 biçimindedir (\`2026-10-31T17:37:00.000Z\`). Günler UTC günleridir (\`2026-10-31\`).
- **Düğüm kimlikleri**, düğümün açık anahtarından türetilen 16 onaltılık karakterdir.
- **Özetler (hash)** \`0x\` olmadan küçük harfli onaltılık SHA-256'dır; işlem özetleri ve adresler \`0x\` kullanır.
- **Token miktarları** 18 ondalıklı temel birimde ondalık dizelerdir; yanlarında okunabilir bir \`tROINT\` dizesi bulunur.
- **Simüle edilmiş veri**: açık düğüm simülatörünün ürettiği her şey \`simulated: true\` ile işaretlenir. Hariç tutmak için \`origin=real\` gönderin.
- **CORS** açıktır; tarayıcı uygulamaları API'yi doğrudan çağırabilir.

API anlamsal sürümlemeyi izler; bu belgeler [OpenAPI 3.1 belirtimi](/v1/openapi.json) ile uyumludur.`,
    },
    "limits": {
      title: "Anahtarları ve istek limitlerini yönetin",
      description: "İstek hızınızı limit başlıklarıyla ayarlayın ve 429 aldığınızda doğru şekilde yeniden deneyin.",
      body: `Anahtarsız: IP başına dakikada 30, günde 1.000 istek. Ücretsiz anahtarla ([API anahtarları](/app/api) sayfasında cüzdanınızla giriş yapın): dakikada 300, günde 50.000. Hızınızı ayarlamak için başlıkları okuyun; \`429\` aldığınızda \`Retry-After\` saniye bekleyin.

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

Ayrıntılar [İstek limitleri](/developers/rate-limits) sayfasında.`,
    },
    "verify-dataset": {
      title: "Günlük bir veri setini doğrulayın",
      description: "Bir günün açık veri setini indirin ve Peaq'e kaydedilen özete karşı bayt bayt doğrulayın.",
      body: `Her UTC günü bittiğinde o günün tüm okumaları tek bir CSV olur. Bu dosyanın SHA-256 özeti zincire kaydedilir; böylece indirdiğiniz dosya bayt bayt doğrulanabilir.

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

Parquet sürümü (\`?format=parquet\`) aynı satırları türleriyle birlikte içerir. Kaydedilen dosya bu değildir, ama yanıt iki özeti de taşır: \`X-ROInt-SHA256\` (Parquet dosyası) ve \`X-ROInt-CSV-SHA256\` (kaydedilen CSV). Bkz. [Veri setleri](/developers/datasets).`,
    },
    "reward-root": {
      title: "Bir ödül kökünü yeniden oluşturun",
      description: "Günlük bir tROINT ödül kökünü herkese açık listesinden yeniden oluşturun ve Peaq'teki sözleşmeyle karşılaştırın.",
      body: `Günde bir kez, her cüzdanın kazandığı toplam tROINT, RewardDistributor üzerinde tek bir Merkle kökü olur. Listenin tamamı herkese açıktır: ağacı yeniden oluşturup zincirle karşılaştırın. Bkz. [Ödüller](/developers/rewards).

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
      title: "Okumaları Python ile analiz edin",
      description: "Bir düğümün okumalarını pandas'a yükleyip yeniden örnekleyin; sayfalama ve istek limitleri halledilmiş olarak.",
      body: `SDK ile tek satırdır:

\`\`\`python
from roint import Client
from roint.frames import readings_frame   # pip install "roint[pandas]"

mq3 = readings_frame(Client(), "302babc01a8f7d64", sensor="MQ-3").raw.resample("15min").mean()
\`\`\`

## SDK olmadan {#without-the-sdk}

Okumaları sayfa sayfa gezin (sayfa başına en çok 1.000, en çok 7 günlük pencerelerle) ve istek limitine takıldığınızda kibarca bekleyin:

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

## Bütün bir gün tek seferde {#a-whole-day-at-once}

Tam günler için bir veri seti daha hızlıdır ve tek bir istek tutar:

\`\`\`python
from roint.frames import dataset_frame

day = dataset_frame(Client(), "2026-10-31")
real = day[~day.simulated & (day.quality == "ok")]
\`\`\``,
    },
    "real-vs-simulated": {
      title: "Gerçek ve simüle edilmiş veri",
      description: "Fiziksel kartları açık düğüm simülatöründen ayırt edin ve iki yönde de filtreleyin.",
      body: `ROInt'te fiziksel kartların yanı sıra açık bir düğüm simülatörü de vardır; böylece fiziksel ağ büyümeden araçlar ve modeller geliştirilip test edilebilir. Simüle edilmiş düğümler aynı API'leri ve aynı zinciri kullanır. Ürettikleri her şey düğümlerde, yüklemelerde, oturumlarda ve veri seti satırlarında \`simulated: true\` ile işaretlenir ve hiçbir zaman talep edilebilir ödül almazlar.

\`origin\` ile filtreleyin:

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

> **İpucu:** Sonuçlarınızın yalnızca fiziksel donanımdan gelmesi gerekiyorsa, ağda şu anda simüle edilmiş düğüm olmasa bile her zaman \`origin=real\` gönderin.`,
    },
  },
};

export default t;
