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

Bu Space, Hugging Face üzerinde **`sdk: docker`** mimarisiyle çalışacak şekilde optimize edilmiştir. Python FastAPI sunucusu verilerinizi SQLite veritabanında saklayıp dışa aktarabilmenizi sağlar.

### Dosyalar:
* `index.html`: Katılımcı onam formu, odaklanmış çalışma alanı ve araştırmacı paneli görünümü.
* `style.css`: Akademik, sade ve yüksek kontrastlı tipografi tasarımı.
* `app.js`: Telemetri, süre ölçümü, Paas ölçeği (1-9), epistemik rubrik motoru ve CSV/JSON dışa aktarma sistemi.
* `app.py`: FastAPI sunucusu, merkezi SQLite kaydı, sunucu tarafı Google Sheets aktarımı ve token tabanlı araştırmacı girişi.

---

## 🔐 Zorunlu Hugging Face Secrets

Gerçek katılımcı verisi toplamadan önce **Space > Settings > Secrets and variables** bölümünden şunları ekleyiniz:

| Secret | Açıklama |
| --- | --- |
| `RESEARCHER_PASSWORD` | Araştırmacı paneli şifresi. Kod içinde **varsayılan şifre yoktur**; bu secret olmadan giriş yapılamaz. |
| `GOOGLE_SHEET_WEBHOOK_URL` *(isteğe bağlı)* | Google Apps Script Web App URL'si. Tanımlanırsa her seans sunucudan E-Tabloya da iletilir. |

> Şifre tarayıcıya hiç gönderilmez. Girişte sunucu rastgele bir oturum tokeni üretir (12 saat geçerli); tüm araştırmacı uç noktaları `Authorization: Bearer <token>` ile korunur. Şifreyi URL parametresi olarak gönderen eski yöntem kaldırılmıştır.

---

## 💾 Veri Kalıcılığı

* Kalıcı disk mevcutsa veritabanı **`/data/research_database.sqlite`** içinde tutulur.
* `/data` yazılamıyorsa uygulama `./data` dizinine düşer ve araştırmacı panelinin en üstünde **"GEÇİCİ DEPOLAMA"** uyarısı gösterilir. Bu durumda Space yeniden başladığında veriler silinir. HF Spaces'te eski **Persistent Storage** seçeneği kaldırılmıştır; kalıcılık için **Space > Settings > Storage/Volumes > Mount a bucket** ile **özel (private)** bir Storage Bucket'ı **`/data`** yoluna **read-write** olarak bağlayınız, ardından Space'i yeniden başlatınız.
* Paneldeki depolama durumu bandı her girişte sunucudan doğrulanır.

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
* Aktif oturum kontrol noktaları `sessionStorage`'da tutulur; sayfa yenilenirse kaldığı vaka/döngüden devam edilebilir. `beforeunload` uyarısı kazara çıkışı engeller.
* Sekme değişimi (`tab_switches`) ve sekme gizliyken geçen süre (`hidden_time_sec`) ayrı sütunlarda kaydedilir.
* Her geri yayılım katmanında çözüm öncesi geçen süre (`bp_time_l3_sec` … `bp_time_l0_sec`) ve anketi açıp gönderme süresi (`survey_duration_sec`) kaydedilir; olay bazlı ham tıklama logu tutulmaz.
* Anlamsız tekrarlayan metinler ve vaka metninin birebir kopyası reddedilir; nitel soru yalnızca her vakanın son döngüsünde (toplam 4 kez) sorulur.
* Otomatik rubrik puanı yalnızca anlık geri bildirim içindir. Hakem doğrulaması için ham `learner_output` metinleri CSV/JSON çıktısında korunur; iki bağımsız kodlayıcının rubrik puanları üzerinden Cohen's Kappa analizi dışarıda yapılabilir.
* Sunucu kaydı 3 denemeli yapılır; başarısız olursa veri tarayıcıda yedek kuyruğa alınır ve bağlantı geri geldiğinde otomatik gönderilir. Başarısız kayıt için asla "başarılı" mesajı gösterilmez.
