---
title: Lisansustu Bilimsel Arastirma Laboratuvari
emoji: 🏛️
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# Lisansüstü Bilimsel Araştırma Yöntemleri • Geri Yayılımlı Öğrenme Modeli
### *Eğitim Teknolojileri ve Uzaktan Eğitim Anabilim Dalı Deney ve Veri Toplama Platformu*

Bu uygulama, lisansüstü (Yüksek Lisans & Doktora) öğrencilerinin bilimsel araştırma tasarımı, nedensel çıkarım ve epistemik akıl yürütme becerilerini **Geri Yayılımlı Öğrenme (Backpropagated Learning)** tekniği ile ölçümleyen ve geliştiren çevrim içi deney ortamıdır.

---

## 🚀 Hugging Face Spaces Kurulumu

Bu Space, Hugging Face üzerinde **`sdk: docker`** mimarisiyle çalışacak şekilde optimize edilmiştir. Python FastAPI sunucusu verileri MongoDB Atlas'ta (veya yedek olarak SQLite'ta) saklayıp dışa aktarabilmenizi sağlar.

### Dosyalar:
* `index.html`: Katılımcı onam formu, odaklanmış çalışma alanı ve araştırmacı paneli görünümü.
* `style.css`: Akademik, sade ve yüksek kontrastlı tipografi tasarımı.
* `app.js`: Telemetri, süre ölçümü, Paas ölçeği (1-9), epistemik rubrik motoru ve CSV/JSON dışa aktarma sistemi.
* `app.py`: FastAPI sunucusu, MongoDB Atlas / SQLite kaydı, sunucu tarafı Google Sheets aktarımı ve token tabanlı araştırmacı girişi.

---

## 🔐 Zorunlu Hugging Face Secrets

Gerçek katılımcı verisi toplamadan önce **Space > Settings > Secrets and variables** bölümünden şunları ekleyiniz:

| Secret | Açıklama |
| --- | --- |
| `RESEARCHER_PASSWORD` | Araştırmacı paneli şifresi. Kod içinde **varsayılan şifre yoktur**; bu secret olmadan giriş yapılamaz. |
| `MONGODB_URI` | MongoDB Atlas bağlantı adresi. **Tam URI** (kullanıcı adı ve gerçek şifre dahil) buraya yazılır; kodda/README'de tutulmaz. Örnek biçim: `mongodb+srv://KULLANICI:SIFRE@KUME.mongodb.net/?retryWrites=true&w=majority` |
| `MONGODB_DB` *(isteğe bağlı)* | Veritabanı adı. Tanımlanmazsa `geriyay` kullanılır. |
| `GOOGLE_SHEET_WEBHOOK_URL` *(isteğe bağlı)* | Google Apps Script Web App URL'si. Tanımlanırsa her seans sunucudan E-Tabloya da iletilir. |

> Şifre ve MongoDB URI'si tarayıcıya hiç gönderilmez. Girişte sunucu rastgele bir oturum tokeni üretir (12 saat geçerli); tüm araştırmacı uç noktaları `Authorization: Bearer <token>` ile korunur. Şifreyi URL parametresi olarak gönderen eski yöntem kaldırılmıştır.

---

## 🗄️ MongoDB Atlas Kurulumu (Önerilen ve Kalıcı)

1. MongoDB Atlas'ta bir cluster ve `firat707_db_user` kullanıcısını oluşturun.
2. **Network Access** bölümünde Hugging Face Spaces dinamik IP kullandığı için `0.0.0.0/0` erişimine izin verin (veya Space'in çıkış IP'lerini ekleyin).
3. HF Space > **Settings > Secrets** bölümüne `MONGODB_URI` secret'ını gerçek şifreyle ekleyin.
4. Space'i yeniden başlatın. Araştırmacı panelinde **"✅ MongoDB Atlas bağlı"** bandı görünmelidir.
5. İlk bağlantıda `/data/research_database.sqlite` içinde kalan eski kayıtlar varsa bunlar otomatik olarak MongoDB'ye aktarılır; aynı vaka/döngü kayıtları tekilleştirilir.

MongoDB bağlantısı kurulamazsa uygulama çalışmaya devam eder ve yerel SQLite yedeğine yazar; panelde bağlantı hatası ve depolama durumu açıkça gösterilir. Bu durumda verilerin kalıcılığı garanti değildir.

---

## 💾 Veri Kalıcılığı

* **Birincil depolama MongoDB Atlas'tır.** Space yeniden kurulsa, güncellense veya uykuya geçse de kayıtlar korunur.
* MongoDB tanımlı değilse veya geçici olarak erişilemezse veritabanı **`/data/research_database.sqlite`** içinde tutulur; `/data` yazılamıyorsa `./data` dizinine düşer ve panelde **"GEÇİCİ DEPOLAMA"** uyarısı gösterilir. HF Spaces'te kalıcılık için **Space > Settings > Storage/Volumes > Mount a bucket** ile **özel (private)** bir Storage Bucket'ı **`/data`** yoluna **read-write** bağlamak yedek çözümdür.
* Paneldeki depolama durumu bandı her girişte sunucudan doğrulanır; MongoDB bağlıysa veritabanı adı gösterilir.
* Yedek gönderim kuyruğu tarayıcıda tutulur; bağlantı geri geldiğinde veya sayfa yeniden açıldığında kayıtlar otomatik gönderilir.

---

## 🔒 Araştırmacı Girişi

Panel girişi katılımcılara görünmez. `Alt+Shift+A` kısayoluyla veya adres çubuğuna `?researcher=1` ekleyerek giriş penceresini açın, ardından `RESEARCHER_PASSWORD` değerini girin. Giriş başarılı olduğunda `?researcher=1` parametresi adres çubuğundan kaldırılır.

* Tüm katılımcıların oturum verilerini, Paas bilişsel yük puanlarını ve açık uçlu görüşlerini inceleyebilir; tek tıkla **SPSS/Excel uyumlu `.csv`** veya ham telemetri **`.json`** olarak indirebilirsiniz.
* Panel üstünde bağımlılıksız 4 özet grafik yer alır: PAAS dağılımı, ön güven–doğruluk kalibrasyonu, döngü bazında ortalama kayıp ve vaka bazında doğruluk.
* Tabloda istemci zamanı, sunucu zamanı, cihaz kategorisi, sekme değişimi, gizli kalınan süre ve katman/anket süreleri ayrı sütunlarda yer alır.
* Veritabanı dosyası statik dosya sunucusuna dahil değildir; dışarıdan indirilemez (`/research_database.sqlite` 404 döner).

---

## 🧪 Veri Kalitesi Önlemleri

* Katılımcı kodu `OGR-XXXXXX` biçiminde kriptografik rastgele üretilir; vaka sırası katılımcıya göre Latin kare ile dengelenir ve her kayda `scenario_order` olarak yazılır.
* Aktif oturum kontrol noktaları `sessionStorage`'da tutulur; sayfa yenilenirse kaldığı vaka/döngü **ve aşamadan** devam edilir. Faz 1 yanıtı gönderildikten sonra (doğru yanıt görüldüğü için) Faz 1'e geri dönülmez; devam edilen döngülerde `backprop_log` içine `RESUME_P2/3/4` işareti yazılır. `beforeunload` uyarısı kazara çıkışı engeller.
* **Süreler etkin süredir:** tüm aşama (`time_phase1_sec` … `time_phase4_sec`, `total_time_sec`), katman (`bp_time_l3_sec` … `bp_time_l0_sec`), uyumsuzluk ve anket (`survey_duration_sec`) süreleri; sekme gizliyken ve pencere odak dışındayken anında durur. Sekme/pencere odakta kaldığı sürece okuma ve düşünme etkin çalışma sayılır; yalnızca 15 dakikadan uzun kesintisiz etkileşimsizlik (uyku/askıya alma dahil) "uzakta" kabul edilir ve bu sürenin son 2 dakikası dışında tamamı süreye eklenmez. Bu dışarıda kalan süre `away_time_sec`, döngünün ham duvar saati süresi (döngü başlangıcından anket gönderimine) `wall_time_sec` sütununda tutulur. Ayrıca onam formunu okuma ve döngüler arasındaki etkin bekleme `transition_time_sec` olarak kaydedilir; bitiş ekranındaki toplam süre bu üç bileşeni kapsar, böylece katılımcının baştan sona ölçtüğü süreyle uyumlu olur.
* Sekme değişimi (`tab_switches`) ve sekme gizliyken geçen süre (`hidden_time_sec`) **döngü bazında** (her satırın kendi döngüsü için) kaydedilir.
* Bitiş ekranındaki toplam süre = döngülerin etkin görev süreleri + anket süreleri.
* Açık uçlu yanıtlar (Faz 1 yanıtı, yeni metodolojik ilke, nitel görüş) için metin denetimi: en az 3 farklı kelime; Türkçe ses yapısına aykırı kelimeler (sesli harfsiz, 4+ ardışık ünsüz, tekrar eden hece vb.) ve klavyede komşu tuşlara art arda basılarak oluşan uzun diziler (asdfgh, hjklşi…) en fazla %10; "deneme/test" gibi dolgu kelimeler dörtte birden az; en az 2 farklı tanınan Türkçe içerik kökü (genel kök listesi + vaka metinlerinden türetilen kökler). Denetim anlamsız klavye dizilerini engeller; gerçek kelimelerle yazılmış ama içeriksiz yanıtları anlamsal olarak değerlendiremez.
* Kopya denetimi: yeni metodolojik ilke ve nitel görüşte yanıt, ekranda gösterilen bir metinle 5+ kelimelik birebir dizi paylaşırsa ya da 3'lü kelime-kök gruplarının %50'sini aşarsa reddedilir. Faz 1 yanıtında vaka metnini kısaca anmak doğal olduğu için eşik %65'tir. Faz 1 yanıtı vaka metnine; yeni metodolojik ilke vaka metnine, "Olması Gereken Bilimsel Standart" metnine, "Eski Yanılgınız" ifadesine, geri yayılım seçeneklerine, aynı vakanın diğer döngülerindeki bilimsel standarda, katılımcının kendi Faz 1 yanıtına ve önceki yanıtlarına karşı denetlenir. Nitel soru yalnızca her vakanın son döngüsünde (toplam 4 kez) sorulur.
* Her döngü kaydının kimliği (`client_record_id`) katılımcı + deneme + vaka + döngüden oluşur; anket gönder düğmesi kayıt sürerken kilitlenir ve aynı döngünün yeniden gönderimi sunucuda tek kayda indirgenir. Eski sürümlerden kalan kimliksiz kayıtlar için sunucu alanlardan kararlı bir kimlik türetir. Ayrıca panel, özet ve dışa aktarmada asıl tekilleştirme anahtarı **katılımcı + vaka + döngü**dür: deneme kimliği değişse bile aynı döngü tek satır gösterilir ve en güncel kayıt korunur. Böylece tekrarlanan yedek gönderimleri veri setini şişirmez.
* Otomatik rubrik puanı yalnızca anlık geri bildirim içindir. Hakem doğrulaması için ham `learner_output` metinleri CSV/JSON çıktısında korunur; iki bağımsız kodlayıcının rubrik puanları üzerinden Cohen's Kappa analizi dışarıda yapılabilir.
* Sunucu kaydı 4 denemeli yapılır (her deneme 30 sn zaman aşımlı; Space uykudan uyanırken ilk istek uzun sürebilir). Başarısız olursa veri tarayıcıda yedek kuyruğa alınır ve bağlantı geri geldiğinde otomatik gönderilir. Başarısız kayıt için asla "başarılı" mesajı gösterilmez; başarılı kayıtta da her döngüde açılır pencere (alert) çıkmaz, durum aşama kartında satır içi gösterilir.
