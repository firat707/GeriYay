# Lisansüstü Bilimsel Araştırma Yöntemleri • Geri Yayılımlı Öğrenme Modeli
### *Eğitim Teknolojileri ve Uzaktan Eğitim Anabilim Dalı Deney ve Veri Toplama Platformu*

Bu uygulama, lisansüstü (Yüksek Lisans & Doktora) öğrencilerinin bilimsel araştırma tasarımı, nedensel çıkarım ve epistemik akıl yürütme becerilerini **Geri Yayılımlı Öğrenme (Backpropagated Learning)** tekniği ile ölçümleyen ve geliştiren çevrim içi deney ortamıdır.

---

## 🚀 Yayın: GitHub Pages + Supabase (PostgreSQL)

Uygulama GitHub Pages üzerinden statik olarak sunulur. Pages sunucu kodu çalıştıramadığı için kayıtlar tarayıcıdan doğrudan **Supabase (PostgreSQL)** veri tabanına gönderilir.

### Dosyalar:
* `index.html`: Katılımcı onam formu, odaklanmış çalışma alanı ve araştırmacı paneli görünümü.
* `style.css`: Akademik, sade ve yüksek kontrastlı tipografi tasarımı.
* `app.js`: Telemetri, süre ölçümü, Paas ölçeği (1-9), epistemik rubrik motoru, veri tabanı kaydı ve CSV/JSON dışa aktarma sistemi.
* `config.js`: Supabase proje adresi ve herkese açık (publishable/anon) anahtar.
* `supabase/schema.sql`: Tablo, güvenlik kuralları ve veri tabanı fonksiyonları (bir kez çalıştırılır).
* `supabase/set_password.sql`: Araştırmacı paneli şifresini belirler/değiştirir.

### Kurulum (bir kez)
1. [supabase.com](https://supabase.com) üzerinde ücretsiz bir proje oluşturun. Bölge olarak **Avrupa (ör. Frankfurt / eu-central-1)** seçmeniz önerilir.
2. **SQL Editor**'de `supabase/schema.sql` dosyasının tamamını yapıştırıp çalıştırın.
3. **SQL Editor**'de `supabase/set_password.sql` içeriğini yapıştırın; editörde yalnızca `v_password` satırındaki `BURAYA_YENI_SIFRENIZI_YAZIN` metnini kendi şifrenizle (en az 8 karakter) değiştirip çalıştırın. **Dosyanın kendisini değiştirmeyin; gerçek şifre GitHub'a gitmemeli.**
4. **Project Settings > API Keys** (veya **Connect**) bölümünden *Project URL* ile *publishable* (`sb_publishable_...`) ya da eski *anon public* anahtarını kopyalayıp `config.js` içine yazın. **`secret` / `service_role` anahtarını asla yazmayın.**
5. Değişiklikleri GitHub'a gönderin; Pages birkaç dakika içinde güncellenir.
6. Kendiniz bir döngüyü baştan sona tamamlayın, araştırmacı panelinde kaydın göründüğünü doğrulayın ve **Tüm Verileri Sıfırla** ile test kaydını silin.

> Ücretsiz Supabase projeleri **7 gün hiç kullanılmazsa duraklatılır**; veriler silinmez, Supabase panelinden **Restore** ile yeniden açılır. Veri toplama aralarında projeyi kontrol ediniz.

### Güvenlik modeli
* Tarayıcıdaki anahtar herkese açıktır; bu yüzden tablolara doğrudan erişim kapalıdır (RLS açık, politika yok, yetkiler geri alınmış).
* Katılımcılar `submit_session()` ile sonuç ekler ve `save_session_draft()` ile taslak kaydeder. Tabloları okuyamazlar.
* Okuma, dışa aktarma ve silme yalnızca araştırmacı şifresini her çağrıda doğrulayan `admin_*()` fonksiyonlarıyla yapılır. Şifre veri tabanında bcrypt özeti olarak saklanır.
* Aynı **katılımcı + vaka + döngü** veri tabanında benzersizdir (`session_records_logical_key`); tekrar gönderimler yeni satır oluşturmaz, ilk kayıt korunur.

---

## 💾 Veri Kalıcılığı

* **Mevcut kurulumlarda** yeni arayüzü yayınlamadan önce güncel `supabase/schema.sql` dosyasını Supabase SQL Editor içinde tekrar çalıştırın. Mevcut sonuçlar korunur. Onam metnindeki taslak saklama bilgisini araştırma protokolünüzle karşılaştırın.
* Yarım kalan döngüleri Supabase Table Editor → `public.session_drafts` içinde görebilirsiniz. `answers` alanı yanıtları ve aşamayı, `updated_at` son kayıt zamanını gösterir. Taslaklar panel ve dışa aktarımlara katılmaz. Aynı katılımcı, vaka ve döngü için sonuç kaydedildiğinde taslaklar silinir. Çekilme taleplerinde katılımcı koduyla iki tabloyu da kontrol edin. Panelde tüm verileri sıfırlamak taslakları da siler.
* Metin girişi yaklaşık bir saniye içinde, seçimler ve aşama geçişleri sırasında da otomatik gönderilir. Bağlantı geri geldiğinde açık sekme yeniden dener. Çevrimdışıyken sekmeyi kapatmak veya tarayıcının son isteği iptal etmesi durumunda son değişiklikler kaybolabilir.
* Tamamlanan döngü kayıtları Supabase'deki `public.session_records` tablosunda tutulur. Verileri araştırmacı panelinden CSV/JSON olarak veya Supabase **Table Editor**'den doğrudan indirebilirsiniz.
* Kayıt gönderilemezse (bağlantı kopması vb.) veri tarayıcıda yedek kuyruğa alınır; bağlantı geri geldiğinde veya sayfa yeniden açıldığında otomatik gönderilir.

---

## 🔒 Araştırmacı Girişi

Onam ekranındaki araştırmacı düğmesi, `Alt+Shift+A` kısayolu veya adres çubuğuna `?researcher=1` eklenmesiyle giriş penceresi açılır; `set_password.sql` ile belirlediğiniz şifre girilir. Şifre yalnızca o tarayıcı sekmesinde tutulur ve her veri tabanı çağrısında yeniden doğrulanır.

* Tüm katılımcıların oturum verilerini, Paas bilişsel yük puanlarını ve açık uçlu görüşlerini inceleyebilir; tek tıkla **SPSS/Excel uyumlu `.csv`** veya ham telemetri **`.json`** olarak indirebilirsiniz.
* Panel üstünde bağımlılıksız 4 özet grafik yer alır: PAAS dağılımı, ön güven–doğruluk kalibrasyonu, döngü bazında ortalama kayıp ve vaka bazında doğruluk.
* Tabloda istemci zamanı, sunucu zamanı, cihaz kategorisi, sekme değişimi, gizli kalınan süre ve katman/anket süreleri ayrı sütunlarda yer alır.
* **Tüm Verileri Sıfırla** işlemi şifrenin yeniden girilmesini ister ve bu şifreyi veri tabanında doğrular.

---

## 🧪 Veri Kalitesi Önlemleri

* Katılımcı kodu `OGR-XXXXXX` biçiminde kriptografik rastgele üretilir; vaka sırası katılımcıya göre Latin kare ile dengelenir ve her kayda `scenario_order` olarak yazılır.
* **Kaydet ve sonra devam et** çalışma ekranında ve anket penceresinde bulunur. Onaydan sonra ilerleme aynı tarayıcı profilinde `localStorage` içinde saklanır. Sayfayı yeniden açıp **Kaldığım Yerden Devam Et** seçeneğini kullanın. Mola süresi etkin süreye eklenmez. Her profilde bir devam kaydı tutulur. Çalışma tamamlandığında veya yeni oturum onaylandığında bu kayıt kaldırılır. Tarayıcı verilerini silmek veya gizli pencereyi kapatmak devam kaydını kaybettirebilir. Paylaşılan profillerde diğer kullanıcılar yanıtlara erişebilir. Supabase taslakları tarayıcıya geri okunmaz.
* Aktif oturum kontrol noktaları `sessionStorage`'da tutulur; sayfa yenilenirse kaldığı vaka/döngü **ve aşamadan** devam edilir. Faz 1 yanıtı gönderildikten sonra (doğru yanıt görüldüğü için) Faz 1'e geri dönülmez; devam edilen döngülerde `backprop_log` içine `RESUME_P2/3/4` işareti yazılır. `beforeunload` uyarısı kazara çıkışı engeller.
* **Süreler etkin süredir:** tüm aşama (`time_phase1_sec` … `time_phase4_sec`, `total_time_sec`), katman (`bp_time_l3_sec` … `bp_time_l0_sec`), uyumsuzluk ve anket (`survey_duration_sec`) süreleri; sekme gizliyken ve pencere odak dışındayken anında durur. Sekme/pencere odakta kaldığı sürece okuma ve düşünme etkin çalışma sayılır; yalnızca 15 dakikadan uzun kesintisiz etkileşimsizlik (uyku/askıya alma dahil) "uzakta" kabul edilir ve bu sürenin son 2 dakikası dışında tamamı süreye eklenmez. Bu dışarıda kalan süre `away_time_sec`, döngünün ham duvar saati süresi (döngü başlangıcından anket gönderimine) `wall_time_sec` sütununda tutulur. Ayrıca onam formunu okuma ve döngüler arasındaki etkin bekleme `transition_time_sec` olarak kaydedilir; bitiş ekranındaki toplam süre bu üç bileşeni kapsar, böylece katılımcının baştan sona ölçtüğü süreyle uyumlu olur.
* Sekme değişimi (`tab_switches`) ve sekme gizliyken geçen süre (`hidden_time_sec`) **döngü bazında** (her satırın kendi döngüsü için) kaydedilir.
* Bitiş ekranındaki toplam süre = döngülerin etkin görev süreleri + anket süreleri.
* Açık uçlu yanıtlar (Faz 1 yanıtı, yeni metodolojik ilke, nitel görüş) için metin denetimi: en az 3 farklı kelime; Türkçe ses yapısına aykırı kelimeler (sesli harfsiz, 4+ ardışık ünsüz, tekrar eden hece vb.) ve klavyede komşu tuşlara art arda basılarak oluşan uzun diziler (asdfgh, hjklşi…) en fazla %10; "deneme/test" gibi dolgu kelimeler dörtte birden az; en az 2 farklı tanınan Türkçe içerik kökü (genel kök listesi + vaka metinlerinden türetilen kökler). Denetim anlamsız klavye dizilerini engeller; gerçek kelimelerle yazılmış ama içeriksiz yanıtları anlamsal olarak değerlendiremez.
* Kopya denetimi: yeni metodolojik ilke ve nitel görüşte yanıt, ekranda gösterilen bir metinle 5+ kelimelik birebir dizi paylaşırsa ya da 3'lü kelime-kök gruplarının %50'sini aşarsa reddedilir. Faz 1 yanıtında vaka metnini kısaca anmak doğal olduğu için eşik %65'tir. Faz 1 yanıtı vaka metnine; yeni metodolojik ilke vaka metnine, "Olması Gereken Bilimsel Standart" metnine, "Eski Yanılgınız" ifadesine, geri yayılım seçeneklerine, aynı vakanın diğer döngülerindeki bilimsel standarda, katılımcının kendi Faz 1 yanıtına ve önceki yanıtlarına karşı denetlenir. Nitel soru yalnızca her vakanın son döngüsünde (toplam 4 kez) sorulur.
* Her döngü kaydının kimliği (`client_record_id`) katılımcı + deneme + vaka + döngüden oluşur; anket gönder düğmesi kayıt sürerken kilitlenir ve aynı döngünün yeniden gönderimi veri tabanında tek kayda indirgenir. Veri tabanındaki asıl tekilleştirme anahtarı **katılımcı + vaka + döngü**dür: deneme kimliği değişse bile aynı döngü tek satır olarak saklanır ve ilk gelen kayıt korunur. Böylece tekrarlanan yedek gönderimleri veri setini şişirmez.
* Otomatik rubrik puanı yalnızca anlık geri bildirim içindir. Hakem doğrulaması için ham `learner_output` metinleri CSV/JSON çıktısında korunur; iki bağımsız kodlayıcının rubrik puanları üzerinden Cohen's Kappa analizi dışarıda yapılabilir.
* Veri tabanı kaydı 4 denemeli yapılır (her deneme 30 sn zaman aşımlı). Başarısız olursa veri tarayıcıda yedek kuyruğa alınır ve bağlantı geri geldiğinde otomatik gönderilir. Başarısız kayıt için asla "başarılı" mesajı gösterilmez; başarılı kayıtta da her döngüde açılır pencere (alert) çıkmaz, durum aşama kartında satır içi gösterilir.

## Katılımcı molaları

Yayın öncesinde güncel `supabase/schema.sql` dosyasını SQL Editor'da yeniden çalıştırın. `public.study_breaks` tablosunda her yeni onamlı başlangıç için bir `start`, her başarılı “Kaydet ve sonra devam et” işlemi için bir `pause` satırı oluşur. Katılımcı verilerini silerken bu tabloyu da katılımcı koduyla temizleyin. Yönetim panelindeki tüm verileri silme işlemi bu tabloyu da kapsar.

Araştırmacı panelinde **Katılımcı molaları** bölümünü açın. Mola özeti CSV dosyasını ana veriyle `participant_id` üzerinden eşleştirin. Aynı kodla birden fazla deneme birleştirilir. Katılımcı toplamlarını döngüler üzerinden tekrar toplamayın. JSON dosyası her molanın denemesini, vakasını, döngüsünü, aşamasını, zamanlarını ve saniye cinsinden süresini içerir.

* `took_break` ara verenlerde 1, izlenen ama ara vermeyenlerde 0 olur. Önceki sürümden izlenmeyen katılımcılar eksik veri sayılmalıdır.
* `break_count` tüm kaydedilmiş molaları, `resume_count` eşleşen dönüşleri, `open_count` dönüş kaydı olmayanları sayar. Sayfa yenileme, odak kaybı ve sekme değiştirme dahil değildir.
* `total_break_sec` yalnızca tamamlanmış molaları toplar. Açık molaların süresi JSON'da null olur. Süreler cihaz saatine dayanır. Saat değişikliği ölçümü etkileyebilir. Çevrimdışı olaylar aynı tarayıcıda yeniden denenir. Tarayıcı verileri silinirse gönderilmemiş olaylar kaybolabilir.

## Tek kullanımlık katılımcı kodları

Önce güncel `supabase/schema.sql` dosyasını SQL Editor'da çalıştırın, ardından yeni arayüzü yayınlayın. Eski sürümün açık kaldığı sekmelerin yenilenmesi gerekir. Yeni başlangıçlar için internet bağlantısı zorunludur.

Onam gönderildiğinde `start_study` kodu kontrol eder ve ilk başlangıcı aynı veritabanı işlemi içinde `study_breaks` tablosuna yazar. Baş ve son boşluklar ile büyük/küçük harf farkı yok sayılır. `study_breaks`, `session_drafts` veya `session_records` tablolarından birinde bulunan kodla yeniden başlanamaz. Daha önce sunucuya hiç ulaşmamış yerel kayıtlar bu kontrolde görünmez. Üç tablodan da silinen kodlar tekrar kullanılabilir.

Kod bir giriş parolası değildir. Devam etmek için aynı tarayıcı profilinde “Kaldığım Yerden Devam Et” seçilir. Yeni oturum açmak için devam kaydını silmek eski kodu serbest bırakmaz. Kontrol kod başınadır, aynı kişinin başka bir kod kullanmasını engellemez.

## Otomatik rubrik v2

Yeni oturumlarda 12 döngünün her birinde üç ayrı ifade kuralı kullanılır. Türkçe harfler ve noktalama normalize edilir. Bazı olumsuz ifadeler ve sözcük birleşimleri bağlam içinde değerlendirilir. Otomatik eşleşme insan değerlendirmesiyle aynı kabul edilmemelidir. Ölçüt ağırlıkları, kayıp sınırları ve MCE hesabı korunmuştur.

Önceki devam kayıtları v1 ile sürer. Yeni kayıtların backprop_log dizisindeki ilk öğe RUBRIC_V1 veya RUBRIC_V2 sürüm etiketidir. Bu öğeyi katman denemesi olarak saymayın. Sunucudan alınan ana CSV ve JSON çıktılarında rubric_version alanı bu etiketten türetilir. Etiketsiz eski kayıtlar v1 kabul edilir. Önceden gösterilen geri bildirim ve puanlar değiştirilmez. Analizlerde sürümleri ayırın ve ölçüm geçerliği için örnek yanıtları bağımsız uzman puanlarıyla karşılaştırın.

Test komutu `node rubric.test.cjs`. Örnek yanıtların her üç ölçütü karşılaması, yanlış eşleşmeler, olumsuzluk ve eski puanlama uyumluluğu denetlenir.
