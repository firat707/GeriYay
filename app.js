// Lisansüstü Bilimsel Araştırma Yöntemleri • Geri Yayılımlı Öğrenme Laboratuvarı
// Versiyon 4.9: 4 Evrensel Vaka, en fazla 3 Döngü, MongoDB kalıcılığı ve İnteraktif Geri Yayılım Teşhis Motoru

const scenarios = {
    correlation: {
        id: 'correlation',
        category: 'Nedensel Çıkarım',
        topic: 'Korelasyonu Nedensellik Sanma ve Üçüncü Değişken (Confounder) Yanılgısı',
        epochs: [
            {
                epoch: 1,
                subtitle: 'Temel Vaka: Sosyal Medya ve Notlar',
                promptHTML: `
                    <p><strong>Vaka:</strong> 500 öğrencide sosyal medya süresi arttıkça not ortalaması düşüyor (r = -0.48, p < 0.001).</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Sosyal medya notları düşürüyor; kullanım kısıtlanmalı."</em>
                    </div>
                `,
                groundTruth: `Birlikte görülme (korelasyon), birinin diğerinin nedeni olduğu anlamına gelmez. Uyku, stres, ders çalışma süresi gibi üçüncü bir etken ikisini birden etkileyebilir; notu düşük olan öğrenci de sosyal medyaya daha çok yönelebilir. Bu yüzden sadece kısıtlama kararı bu veriye dayanamaz.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Korelasyonun neden-sonuç olmadığını belirtme', weight: 0.4, keywords: ['korelasyon', 'nedensel', 'neden-sonuç', 'neden sonuç', 'sebep değildir', 'kanıtlamaz'] },
                    { id: 'c2', name: 'Üçüncü/karıştırıcı bir etkeni belirtme', weight: 0.35, keywords: ['üçüncü', 'karıştır', 'başka', 'uyku', 'stres', 'kaygı', 'çalışma', 'motivasyon'] },
                    { id: 'c3', name: 'Ters yön veya kısıtlamanın geçersizliğini belirtme', weight: 0.25, keywords: ['ters', 'tam tersi', 'kaçış', 'kısıtla', 'yeterli değil', 'kesin değil'] }
                ],
                backpropSteps: {
                    q3: {
                        question: "Katman 3: 'Sosyal medya notları düşürüyor' çıkarımının ana sorunu nedir?",
                        options: [
                            { text: "500 öğrenci azdır.", correct: false, feedback: "500 öğrenci yeterli olabilir; sorun sayı değil." },
                            { text: "Birlikte görülme bulgusu, neden-sonuç ilişkisiyle karıştırılmış.", correct: true, feedback: "Doğru. Veri bir ilişki gösteriyor; sosyal medyanın nota neden olduğunu kanıtlamıyor." },
                            { text: "r değeri zayıftır.", correct: false, feedback: "Sorun katsayının gücü değil, yorumudur." }
                        ]
                    },
                    q2: {
                        question: "Katman 2: Hangi alternatif açıklama gözden kaçmış olabilir?",
                        options: [
                            { text: "Öğrencilerin yaş dağılımı.", correct: false, feedback: "Buradaki temel alternatif bu değil." },
                            { text: "Stres, uyku veya ders çalışma süresi gibi üçüncü bir etken.", correct: true, feedback: "Doğru. Üçüncü etken iki değişkeni de etkileyebilir." },
                            { text: "Hangi sosyal medya uygulaması kullanıldığı.", correct: false, feedback: "Bu ayrıntı ana yöntembilim hatasını açıklamaz." }
                        ]
                    },
                    q1: {
                        question: "Katman 1: Hangi iki kavram karıştırılmış?",
                        options: [
                            { text: "Birlikte görülme ile neden-sonuç.", correct: true, feedback: "Doğru. Birlikte olmak, sebep olmak demek değildir." },
                            { text: "Anket ile mülakat.", correct: false, feedback: "Hata veri toplama aracında değil." },
                            { text: "Yüksek lisans ile doktora.", correct: false, feedback: "Bu kavramlar bu vakayla ilgili değil." }
                        ]
                    },
                    q0: {
                        question: "Katman 0: Bu hatayı doğuran temel varsayım hangisi?",
                        options: [
                            { text: "İki şey birlikteyse biri diğerinin sebebidir.", correct: true, feedback: "Doğru. Bu, en temel yanılgıdır." },
                            { text: "Araştırmalar sadece laboratuvarda yapılmalıdır.", correct: false, feedback: "Bu, vakadaki kök yanılgı değil." }
                        ]
                    }
                },
                oldSchema: "İki şey birlikte görülüyorsa biri diğerinin sebebidir.",
                recommendedUpdate: "Birlikte görülme, sebep kanıtı değildir; üçüncü etkenler kontrol edilmelidir."
            },
            {
                epoch: 2,
                subtitle: 'Derinleştirme 1: Sabahlamak ve Sınav',
                promptHTML: `
                    <p><strong>Vaka:</strong> Kütüphanede sabahlayan öğrencilerin sınav notları ortalama 15 puan daha yüksek.</p>
                    <div class="methodology-box">
                        <strong>Yazarın önerisi:</strong> <em>"Başarı için sabahlamak zorunlu olsun."</em>
                    </div>
                `,
                groundTruth: `Sabahlamak başarıyı tek başına açıklamaz. Sabahlayan öğrenciler zaten daha motive veya daha çalışkan olabilir. Ayrıca herkesi sabahlatmak uykusuzluk yapıp zararlı da olabilir.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Sabahlamanın tek neden olmadığını belirtme', weight: 0.4, keywords: ['sebep değil', 'neden değil', 'tek başına', 'korelasyon', 'kesin değil'] },
                    { id: 'c2', name: 'Motivasyon/çalışkanlık gibi üçüncü etken', weight: 0.35, keywords: ['motivasyon', 'çalışkan', 'hedef', 'azim', 'üçüncü', 'başka'] },
                    { id: 'c3', name: 'Zorunluluğun zarar verebileceğini belirtme', weight: 0.25, keywords: ['uyku', 'zarar', 'ters', 'yor', 'düşür', 'zorunlu'] }
                ],
                backpropSteps: {
                    q3: {
                        question: "Katman 3: 'Sabahlamak başarıyı artırır' önerisinin ana sorunu nedir?",
                        options: [
                            { text: "Sabahlayan öğrencilerin yüksek not alması, sabahlamanın başarıya neden olduğunu kanıtlamaz.", correct: true, feedback: "Doğru. İlişki var, ama sebep kanıtlanmamış." },
                            { text: "Kütüphane küçükmüş.", correct: false, feedback: "Bu yöntem sorusu değil." }
                        ]
                    },
                    q2: {
                        question: "Katman 2: Gözden kaçan etken hangisi olabilir?",
                        options: [
                            { text: "Öğrencinin motivasyonu ve çalışma alışkanlığı.", correct: true, feedback: "Doğru." },
                            { text: "Kütüphaneye nasıl gidildiği.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q1: {
                        question: "Katman 1: Hangi mantık hatası var?",
                        options: [
                            { text: "Birlikte görülen davranışı tek neden saymak.", correct: true, feedback: "Doğru." },
                            { text: "Sınav sorularını tartışmamak.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q0: {
                        question: "Katman 0: En temel kural hangisi?",
                        options: [
                            { text: "Gizli etkenler kontrol edilmeden politika yapılmamalı.", correct: true, feedback: "Doğru." },
                            { text: "Herkes sabahlamalıdır.", correct: false, feedback: "Bu bir genelleme hatası." }
                        ]
                    }
                },
                oldSchema: "Sabahlayanlar başarılıysa sabahlamak sebepdir.",
                recommendedUpdate: "Başarının arkasında motivasyon gibi başka etkenler olabilir; tek alışkanlığa sebep yüklenemez."
            },
            {
                epoch: 3,
                subtitle: 'Derinleştirme 2: Eğitim Videosu ve Satış',
                promptHTML: `
                    <p><strong>Vaka:</strong> Satış videolarını çok izleyen çalışanlar daha çok satış yapıyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın önerisi:</strong> <em>"Herkes günde 2 saat video izlemeli."</em>
                    </div>
                `,
                groundTruth: `Videoları çok izleyenler zaten daha deneyimli, hırslı veya motive olabilir. Bu yüzden satış artışının tek nedeni video olmayabilir; herkese zorunlu izletmek aynı sonucu vermeyebilir.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Motivasyon/deneyim gibi üçüncü etken', weight: 0.4, keywords: ['motivasyon', 'hırs', 'deneyim', 'yetenek', 'üçüncü', 'başka'] },
                    { id: 'c2', name: 'Videonun tek neden olmadığını belirtme', weight: 0.35, keywords: ['sebep değil', 'neden değil', 'tek', 'korelasyon', 'kesin'] },
                    { id: 'c3', name: 'Zorunlu izlemenin aynı sonucu vermeyebileceği', weight: 0.25, keywords: ['zorunlu', 'herkes', 'aynı', 'artırmaz', 'garanti'] }
                ],
                backpropSteps: {
                    q3: {
                        question: "Katman 3: 'Videolar satışları artırıyor' çıkarımının ana sorunu nedir?",
                        options: [
                            { text: "Video izleme ile satışın birlikte görülmesi, videonun satışı artırdığı sanılmış.", correct: true, feedback: "Doğru. İki şey birlikte görülünce biri diğerinin nedeni olmaz." },
                            { text: "Videolar uzunmuş.", correct: false, feedback: "Bu yöntem sorunu değil." }
                        ]
                    },
                    q2: {
                        question: "Katman 2: Gözden kaçan etken hangisi olabilir?",
                        options: [
                            { text: "Çalışanın deneyimi ve motivasyonu.", correct: true, feedback: "Doğru." },
                            { text: "İnternet hızı.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q1: {
                        question: "Katman 1: Hangi mantık hatası var?",
                        options: [
                            { text: "Birlikte görülmeyi neden sanmak.", correct: true, feedback: "Doğru." },
                            { text: "Şirket bütçesini tartışmamak.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q0: {
                        question: "Katman 0: Temel kural hangisi?",
                        options: [
                            { text: "Gizli farklar kontrol edilmeden neden-sonuç kurulmaz.", correct: true, feedback: "Doğru." },
                            { text: "Video eğitimi gereksizdir.", correct: false, feedback: "Bu, doğru kural değil." }
                        ]
                    }
                },
                oldSchema: "Çok video izleyen çok satıyorsa video sebepdir.",
                recommendedUpdate: "Başarının arkasındaki kişi farkları kontrol edilmeden eğitime doğrudan neden-sonuç yüklenemez."
            }
        ]
    },
    sampling: {
        id: 'sampling',
        category: 'Örnekleme & Genelleme',
        topic: 'Örneklem Temsiliyeti ve Gönüllü Seçilim Yanlılığı (Selection Bias)',
        epochs: [
            {
                epoch: 1,
                subtitle: 'Temel Vaka: LinkedIn Anketi',
                promptHTML: `
                    <p><strong>Vaka:</strong> Bir öğrenci LinkedIn'de anket yapıyor. 1000 kişinin %88'i "Online eğitim daha iyi" diyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Türkiye'deki çoğunluk online eğitimi tercih ediyor."</em>
                    </div>
                `,
                groundTruth: `LinkedIn kullananlar herkesin temsilcisi değildir. Dijital erişimi az olanlar, farklı yaş grupları veya bu platformu kullanmayanlar dışarıda kalır. Örneklem büyük olsa da taraflıysa genelleme yapılamaz.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Örneklemin taraflı/özel grup olduğunu belirtme', weight: 0.4, keywords: ['taraflı', 'yanlı', 'seçilim', 'gönüllü', 'özel grup', 'linkedin'] },
                    { id: 'c2', name: 'Herkesi temsil etmediğini belirtme', weight: 0.35, keywords: ['temsil', 'evren', 'türkiye', 'herkes', 'dışarıda', 'kapsam'] },
                    { id: 'c3', name: 'Büyük sayının yanlılığı düzeltmediğini belirtme', weight: 0.25, keywords: ['1000', 'büyük', 'sayı', 'yetmez', 'düzeltmez', 'genellenemez'] }
                ],
                backpropSteps: {
                    q3: {
                        question: "Katman 3: 'Türkiye'nin çoğunluğu online eğitimi tercih ediyor' genellemesinin ana sorunu nedir?",
                        options: [
                            { text: "LinkedIn'deki 1000 kişinin görüşü, tüm Türkiye'nin görüşü sayılmış.", correct: true, feedback: "Doğru. Katılımcılar tüm ülkeyi temsil etmiyor." },
                            { text: "1000 kişi çok azdır.", correct: false, feedback: "Sorun sayıdan çok, kimin katıldığıdır." }
                        ]
                    },
                    q2: {
                        question: "Katman 2: Kimler dışarıda kalmış olabilir?",
                        options: [
                            { text: "LinkedIn kullanmayan veya internet erişimi sınırlı olanlar.", correct: true, feedback: "Doğru." },
                            { text: "Yurtdışındaki akademisyenler.", correct: false, feedback: "Bu, asıl temsil sorunu değil." }
                        ]
                    },
                    q1: {
                        question: "Katman 1: Hangi iki kavram karışmış?",
                        options: [
                            { text: "Çok kişi olması ile herkesi temsil etme.", correct: true, feedback: "Doğru." },
                            { text: "Nitel ile nicel araştırma.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q0: {
                        question: "Katman 0: Temel yanılgı hangisi?",
                        options: [
                            { text: "Sayı büyükse örneklem taraflı olsa da olur.", correct: true, feedback: "Doğru." },
                            { text: "İnternette anket yapılamaz.", correct: false, feedback: "Yapılabilir, ama genelleme dikkat ister." }
                        ]
                    }
                },
                oldSchema: "Sayı büyükse sonuç herkese genellenebilir.",
                recommendedUpdate: "Genelleme için örneklemin büyük olması değil, hedef grubu temsil etmesi gerekir."
            },
            {
                epoch: 2,
                subtitle: 'Derinleştirme 1: Hafıza Takviyesi',
                promptHTML: `
                    <p><strong>Vaka:</strong> Hafıza şikayetiyle kliniğe gelen 200 gönüllü bir takviye alıyor ve test puanları %20 artıyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Bu takviye herkesin hafızasını güçlendirir."</em>
                    </div>
                `,
                groundTruth: `Kliniğe başvuranlar zaten hafıza sorunu yaşayan özel bir gruptur; sağlıklı herkesi temsil etmez. Ayrıca karşılaştırma grubu yoksa artışın takviyeden geldiği de kesin değildir.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Katılımcıların özel/taraflı grup olması', weight: 0.4, keywords: ['özel grup', 'hasta', 'şikayet', 'gönüllü', 'taraflı', 'seçilim'] },
                    { id: 'c2', name: 'Herkese genellenemeyeceği', weight: 0.35, keywords: ['genellen', 'herkes', 'sağlıklı', 'temsil', 'evren'] },
                    { id: 'c3', name: 'Karşılaştırma/kontrol eksikliği', weight: 0.25, keywords: ['kontrol', 'karşılaştır', 'plasebo', 'grup'] }
                ],
                backpropSteps: {
                    q3: {
                        question: "Katman 3: 'Bu takviye herkesin hafızasını güçlendirir' çıkarımının ana sorunu nedir?",
                        options: [
                            { text: "Hafıza şikayetiyle gelen özel grubun sonucu herkese genellenmiş.", correct: true, feedback: "Doğru. Bu grup sağlıklı herkesi temsil etmiyor." },
                            { text: "Test süresi kısa.", correct: false, feedback: "Asıl sorun bu değil." }
                        ]
                    },
                    q2: {
                        question: "Katman 2: Bu grubun özelliği nedir?",
                        options: [
                            { text: "Zaten hafıza sorunu yaşayan gönüllüler olmaları.", correct: true, feedback: "Doğru." },
                            { text: "Hastanenin merkezde olması.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q1: {
                        question: "Katman 1: Hangi kavram hatası var?",
                        options: [
                            { text: "Özel klinik grubunu tüm toplum sanmak.", correct: true, feedback: "Doğru." },
                            { text: "Doz hesabı yapmak.", correct: false, feedback: "İlgisiz." }
                        ]
                    },
                    q0: {
                        question: "Katman 0: Temel kural hangisi?",
                        options: [
                            { text: "Özel gönüllü gruplar herkesi temsil etmeyebilir.", correct: true, feedback: "Doğru." },
                            { text: "Hastanede araştırma yapılmaz.", correct: false, feedback: "Yanlış." }
                        ]
                    }
                },
                oldSchema: "Bir grupta işe yaradıysa herkes için geçerlidir.",
                recommendedUpdate: "Özel bir gruptan gelen sonuç, hedef evreni temsil etmiyorsa herkese genellenemez."
            },
            {
                epoch: 3,
                subtitle: 'Derinleştirme 2: Robotik Atölyesi',
                promptHTML: `
                    <p><strong>Vaka:</strong> Hafta sonu gönüllü robotik atölyesine gelen 40 öğrencinin matematiği yükseliyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın önerisi:</strong> <em>"Tüm okullarda robotik zorunlu olsun."</em>
                    </div>
                `,
                groundTruth: `Hafta sonu gelenler zaten istekli olabilir; aile desteği de yüksek olabilir. Bu grup tüm öğrencileri temsil etmez, zorunlu yapılınca aynı sonuç çıkmayabilir.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Gönüllü/istekli grubun özel olması', weight: 0.4, keywords: ['gönüllü', 'istekli', 'heves', 'aile', 'ilgi', 'seçilim'] },
                    { id: 'c2', name: 'Tüm öğrencilere genellenemeyeceği', weight: 0.35, keywords: ['tüm', 'genellen', 'temsil', 'herkes', 'aynı'] },
                    { id: 'c3', name: 'Zorunlunun aynı sonucu vermeyebileceği', weight: 0.25, keywords: ['zorunlu', 'aynı', 'çıkmaz', 'garanti'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: 'Tüm okullarda robotik zorunlu olmalı' önerisinin ana sorunu nedir?", options: [{ text: "Gönüllü ve istekli 40 öğrencinin başarısı tüm öğrencilere genellenmiş.", correct: true, feedback: "Doğru. Bu grup herkesi temsil etmiyor." }, { text: "Atölye cumartesiymiş.", correct: false, feedback: "İlgisiz." }] },
                    q2: { question: "Katman 2: Bu grubun farkı ne olabilir?", options: [{ text: "Zaten istekli öğrenciler ve ilgili aileler.", correct: true, feedback: "Doğru." }, { text: "Robot kitinin markası.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi kavram hatası var?", options: [{ text: "İstekli küçük grubu tüm öğrencilere eşitlemek.", correct: true, feedback: "Doğru." }, { text: "Matematikle kodlamayı ayırmak.", correct: false, feedback: "İlgisiz." }] },
                    q0: { question: "Katman 0: Temel kural hangisi?", options: [{ text: "Gönüllü grubun başarısı herkese genellenemez.", correct: true, feedback: "Doğru." }, { text: "Kodlama faydasızdır.", correct: false, feedback: "Yanlış." }] }
                },
                oldSchema: "İstekli grupta işe yaradıysa herkese zorunlu olmalı.",
                recommendedUpdate: "Gönüllü gruplar özel olabilir; zorunlu genel kitleye aynı sonuç beklenemez."
            }
        ]
    },
    question_bias: {
        id: 'question_bias',
        category: 'Ölçme & Geçerlilik',
        topic: 'Yönlendirici Sorular (Leading Questions) ve Yapısal Geçerlilik Yanılgısı',
        epochs: [
            {
                epoch: 1,
                subtitle: 'Temel Vaka: Yönlendirici Anket Sorusu',
                promptHTML: `
                    <p><strong>Vaka:</strong> Bir araştırmacı öğrencilere soruyor: <em>"Yenilikçi ve modern portalımız öğrenmenizi ne kadar kolaylaştırdı?"</em> %94 "kolaylaştırdı" diyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Portal öğrenmeyi kanıtlanmış şekilde artırdı."</em>
                    </div>
                `,
                groundTruth: `Soru yönlendiricidir; "yenilikçi, modern, kolaylaştırdı" ifadeleri cevabı etkiler. Ayrıca beğeni anketi gerçek öğrenmeyi ölçmez. Öğrenme için sınav, performans veya ön-son ölçüm gerekir.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Sorunun yönlendirici olduğunu belirtme', weight: 0.4, keywords: ['yönlendir', 'taraflı', 'övücü', 'beklenti', 'yanlı'] },
                    { id: 'c2', name: 'Memnuniyet ile öğrenmenin aynı olmadığını belirtme', weight: 0.35, keywords: ['memnuniyet', 'algı', 'öğrenme', 'aynı değil', 'performans', 'başarı'] },
                    { id: 'c3', name: 'Kanıtın yeterli olmadığını belirtme', weight: 0.25, keywords: ['kanıt', 'ölçmez', 'yeterli değil', 'geçersiz'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: 'Portal öğrenmeyi kanıtlanmış şekilde artırdı' çıkarımının ana sorunu nedir?", options: [{ text: "Öğrencilerin memnuniyet cevabı, öğrenmenin gerçekten arttığına dair kanıt sayılmış.", correct: true, feedback: "Doğru. Beğenmek, öğrenmeyi kanıtlamaz." }, { text: "%94 çok yüksek.", correct: false, feedback: "Sorun oran değil." }] },
                    q2: { question: "Katman 2: Sorunun sorunu nedir?", options: [{ text: "Soruda övücü ve yönlendirici ifadeler var.", correct: true, feedback: "Doğru." }, { text: "Türkçe yanlış yazılmış.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi kavramlar karışmış?", options: [{ text: "Beğenmek ile öğrenmek.", correct: true, feedback: "Doğru." }, { text: "Sınav süresi ile ders süresi.", correct: false, feedback: "İlgisiz." }] },
                    q0: { question: "Katman 0: Temel yanılgı hangisi?", options: [{ text: "İnsanlara faydalı mı diye sormak öğrenmeyi kanıtlar.", correct: true, feedback: "Doğru." }, { text: "Anketler asla kullanılmaz.", correct: false, feedback: "Yanlış." }] }
                },
                oldSchema: "Öğrenci faydalı dediysen öğrenme kanıtlanmıştır.",
                recommendedUpdate: "Beğeni anketi öğrenme kanıtı değildir; tarafsız soru ve nesnel ölçüm gerekir."
            },
            {
                epoch: 2,
                subtitle: 'Derinleştirme 1: Seminer Memnuniyeti',
                promptHTML: `
                    <p><strong>Vaka:</strong> Seminer sonunda soruluyor: <em>"Bu ilham verici seminer liderlik becerinizi ne kadar geliştirdi?"</em> %98 olumlu yanıt veriyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Seminer liderlik becerisini artırdı."</em>
                    </div>
                `,
                groundTruth: `"İlham verici" ifadesi yönlendiricidir. Semineri beğenmek, liderlik becerisinin gerçekten arttığı anlamına gelmez; bunun için gözlem veya performans ölçümü gerekir.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Yönlendirici ifade', weight: 0.4, keywords: ['ilham', 'yönlendir', 'taraflı', 'övücü'] },
                    { id: 'c2', name: 'Beğeni ile becerinin farklı olması', weight: 0.35, keywords: ['beğeni', 'memnuniyet', 'beceri', 'aynı değil', 'kanıtlamaz'] },
                    { id: 'c3', name: 'Nesnel ölçüm gereği', weight: 0.25, keywords: ['gözlem', 'performans', 'nesnel', 'ölçüm', 'test'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: 'Seminer liderlik becerisini artırdı' çıkarımının ana sorunu nedir?", options: [{ text: "Katılımcıların semineri beğenmesi, becerinin arttığına dair kanıt sayılmış.", correct: true, feedback: "Doğru. Beğeni, beceri gelişimini göstermez." }, { text: "Seminer 2 saatmiş.", correct: false, feedback: "İlgisiz." }] },
                    q2: { question: "Katman 2: Soru tuzağı nedir?", options: [{ text: "'İlham verici' ifadesi yönlendirici.", correct: true, feedback: "Doğru." }, { text: "Kameralar kapalıymış.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi kavramlar karışmış?", options: [{ text: "Beğenmek ile beceri kazanmak.", correct: true, feedback: "Doğru." }, { text: "Sertifika ile ders.", correct: false, feedback: "İlgisiz." }] },
                    q0: { question: "Katman 0: Temel kural hangisi?", options: [{ text: "Beğeni anketi beceri kanıtı değildir.", correct: true, feedback: "Doğru." }, { text: "Seminerler faydasızdır.", correct: false, feedback: "Yanlış." }] }
                },
                oldSchema: "Katılımcı gelişti dediysen beceri artmıştır.",
                recommendedUpdate: "Beceri artışı beğeniyle değil, nesnel gözlem veya performansla ölçülmelidir."
            },
            {
                epoch: 3,
                subtitle: 'Derinleştirme 2: Tablet Sorusu',
                promptHTML: `
                    <p><strong>Vaka:</strong> Velilere soruluyor: <em>"Çocuğunuzun sokakta zararlı şeyler yapması yerine evde eğitici tablet kullanmasını destekler misiniz?"</em> %92 destek çıkıyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Veliler saatlerce tablet kullanımını onaylıyor."</em>
                    </div>
                `,
                groundTruth: `Soru, "sokakta zararlı" seçeneğiyle veliyi korkutup tableti tek iyi seçenek gibi gösteriyor. Bu yönlendirici bir sorudur; "saatlerce tablet onayı" anlamına gelmez.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Yönlendirme/sahte ikilem', weight: 0.4, keywords: ['yönlendir', 'korku', 'sahte ikilem', 'ikilem', 'taraflı', 'mecbur'] },
                    { id: 'c2', name: 'Saatlerce onayına genellenemeyeceği', weight: 0.35, keywords: ['saatlerce', 'onay', 'genellen', 'anlamına gelmez'] },
                    { id: 'c3', name: 'Soru tasarımının geçersizliği', weight: 0.25, keywords: ['geçersiz', 'bilimsel değil', 'taraflı', 'hatalı'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: 'Veliler saatlerce tablet kullanımını onaylıyor' çıkarımının ana sorunu nedir?", options: [{ text: "Yönlendirici soruya verilen 'evet' cevabı, genel tablet onayı olarak yorumlanmış.", correct: true, feedback: "Doğru. Soru cevabı yönlendiriyordu." }, { text: "Veliler çocuklarını sevmiyor.", correct: false, feedback: "İlgisiz." }] },
                    q2: { question: "Katman 2: Soru tuzağı nedir?", options: [{ text: "Kötü bir seçenekle tableti tek iyi seçenek gibi göstermek.", correct: true, feedback: "Doğru." }, { text: "Anket internetten yapılmış.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi kavram hatası var?", options: [{ text: "Mecbur seçilen cevabı koşulsuz onay sanmak.", correct: true, feedback: "Doğru." }, { text: "Tablet ile telefonu karıştırmak.", correct: false, feedback: "İlgisiz." }] },
                    q0: { question: "Katman 0: Temel kural hangisi?", options: [{ text: "Yönlendirici sorular güvenilir veri vermez.", correct: true, feedback: "Doğru." }, { text: "Tabletler zararlıdır.", correct: false, feedback: "Bu bir genelleme." }] }
                },
                oldSchema: "Evet cevabı çıktıysa soru iyidir.",
                recommendedUpdate: "Soru nötr olmalıdır; yönlendirici sorular sonucu çarpıtır."
            }
        ]
    },
    survivorship: {
        id: 'survivorship',
        category: 'Örnekleme & Yanlılık',
        topic: 'Hayatta Kalma Yanlılığı (Survivorship Bias) ve Sadece Başarılıları İnceleme Hatası',
        epochs: [
            {
                epoch: 1,
                subtitle: 'Temel Vaka: Sadece Başarılılara Bakmak',
                promptHTML: `
                    <p><strong>Vaka:</strong> Doktorayı 3 yılda bitiren 10 kişiyle görüşülüyor. Hepsi "günde 4 saat uyudum, sosyal hayatı bıraktım" diyor.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Başarının formülü: 4 saat uyku ve sosyal hayatı bırakmak."</em>
                    </div>
                `,
                groundTruth: `Bu, hayatta kalma yanlılığıdır. Aynı şeyi yapıp tükenen, hastalanan veya doktorayı bırakanlar görülmüyor. Sadece başarılılara bakarak genel bir formül çıkarılamaz.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Sadece başarılılara bakıldığını/bırakanların unutulduğunu belirtme', weight: 0.4, keywords: ['başarılı', 'sadece', 'bırak', 'terk', 'başarısız', 'görünmeyen'] },
                    { id: 'c2', name: 'Hayatta kalma/seçilim yanlılığına değinme', weight: 0.35, keywords: ['hayatta kal', 'survivorship', 'yanlı', 'seçilim', 'örneklem'] },
                    { id: 'c3', name: 'Formülün genellenemeyeceğini belirtme', weight: 0.25, keywords: ['formül', 'genellen', 'kesin değil', 'kanıtlamaz', 'yanıltıcı'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: '4 saat uyku başarının formülüdür' çıkarımının ana sorunu nedir?", options: [{ text: "Sadece başarıya ulaşan 10 kişiye bakılmış; aynı yolu izleyip başarısız olanlar göz ardı edilmiş.", correct: true, feedback: "Doğru. Başarısızlar olmadan formül kurulamaz." }, { text: "Mülakat yüz yüze yapılmamış.", correct: false, feedback: "Asıl sorun bu değil." }] },
                    q2: { question: "Katman 2: Hangi grup unutulmuş?", options: [{ text: "Aynı şeyi yapıp doktorayı bırakanlar.", correct: true, feedback: "Doğru." }, { text: "Lisans öğrencileri.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi kural ihlal edilmiş?", options: [{ text: "Başarısızları görmeden neden bulunamaz.", correct: true, feedback: "Doğru." }, { text: "Uyku anketle ölçülmez.", correct: false, feedback: "İlgisiz." }] },
                    q0: { question: "Katman 0: Temel yanılgı hangisi?", options: [{ text: "Sadece başarılılara bakmak yeterlidir.", correct: true, feedback: "Doğru." }, { text: "Az uyumak her zaman iyidir.", correct: false, feedback: "Bu kök yöntem hatası değil." }] }
                },
                oldSchema: "Başarılıların ortak özelliği başarı formülüdür.",
                recommendedUpdate: "Sadece başarılılara bakmak yetmez; aynı yolu izleyip başaramayanlar da incelenmelidir."
            },
            {
                epoch: 2,
                subtitle: 'Derinleştirme 1: Okulu Bırakan Girişimciler',
                promptHTML: `
                    <p><strong>Vaka:</strong> 5 ünlü girişimci üniversiteyi bırakıp başarılı olmuş.</p>
                    <div class="methodology-box">
                        <strong>Yazarın çıkarımı:</strong> <em>"Başarı için üniversiteyi bırakmak gerekir."</em>
                    </div>
                `,
                groundTruth: `Okulu bırakıp başarısız olan çok daha fazla kişi görülemiyor. Sadece başarılı birkaç örneğe bakmak hayatta kalma yanlılığıdır; bırakmak başarı formülü sayılamaz.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Başarısız/görünmeyen grubu belirtme', weight: 0.4, keywords: ['başarısız', 'batan', 'iflas', 'görünmeyen', 'daha çok'] },
                    { id: 'c2', name: 'Sadece başarılı örneklere bakma yanlılığı', weight: 0.35, keywords: ['sadece', 'başarılı', 'hayatta kal', 'yanlı', 'az örnek'] },
                    { id: 'c3', name: 'Bırakmanın formül olmadığını belirtme', weight: 0.25, keywords: ['formül', 'sebep değil', 'genellen', 'kesin değil'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: 'Başarı için üniversiteyi bırakmak gerekir' çıkarımının ana sorunu nedir?", options: [{ text: "Sadece başarılı birkaç girişimciye bakılmış; bırakıp başarısız olanlar göz ardı edilmiş.", correct: true, feedback: "Doğru. Görünmeyen çoğunluk atlanmış." }, { text: "Sektörler farklıymış.", correct: false, feedback: "İlgisiz." }] },
                    q2: { question: "Katman 2: Görünmeyen grup kim?", options: [{ text: "Okulu bırakıp başarısız olanlar.", correct: true, feedback: "Doğru." }, { text: "Öğretmenler.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi kural ihlal edilmiş?", options: [{ text: "Sadece zirvedekilere bakmak riski gizler.", correct: true, feedback: "Doğru." }, { text: "Diploma şarttır.", correct: false, feedback: "Bu yöntem kuralı değil." }] },
                    q0: { question: "Katman 0: Temel kural hangisi?", options: [{ text: "Görünmeyen başarısızlar incelenmeden kural yazılmaz.", correct: true, feedback: "Doğru." }, { text: "Hiç risk alınmamalı.", correct: false, feedback: "Yanlış." }] }
                },
                oldSchema: "Başarılı girişimciler okulu bıraktıysa bırakmak iyidir.",
                recommendedUpdate: "Birkaç başarılı örnek, görünmeyen başarısızlar incelenmeden kural olamaz."
            },
            {
                epoch: 3,
                subtitle: 'Derinleştirme 2: Hâlâ Çalışan Öğretmenler',
                promptHTML: `
                    <p><strong>Vaka:</strong> 5 yıldır aynı okulda çalışan 30 öğretmene soruluyor: "Tükenmişlik yok." Yönetim raporu: <em>"Tükenmişlik %0."</em></p>
                `,
                groundTruth: `Tükenmişlik yaşayan öğretmenler zaten ayrılmış olabilir. Sadece kalanlara sorulursa sonuç yanıltıcı olur; bu da hayatta kalma yanlılığıdır.`,
                rubricCriteria: [
                    { id: 'c1', name: 'Ayrılan/istifa edenlerin eksik olduğunu belirtme', weight: 0.4, keywords: ['ayrılan', 'istifa', 'terk', 'giden', 'önceki'] },
                    { id: 'c2', name: 'Sadece kalanlara bakma yanlılığı', weight: 0.35, keywords: ['kalan', 'sadece', 'hayatta kal', 'yanlı'] },
                    { id: 'c3', name: '%0 sonucunun yanıltıcı olabileceği', weight: 0.25, keywords: ['%0', 'sıfır', 'yanıltıcı', 'sahte', 'gerçek değil'] }
                ],
                backpropSteps: {
                    q3: { question: "Katman 3: 'Kurumda tükenmişlik oranı %0'dır' raporunun ana sorunu nedir?", options: [{ text: "Tükenip okuldan ayrılanlar anket dışında kalmış; bu yüzden %0 sonucu gerçeği yansıtmayabilir.", correct: true, feedback: "Doğru. Sadece kalanlara bakmak yanıltıcıdır." }, { text: "30 öğretmen az.", correct: false, feedback: "Asıl sorun bu değil." }] },
                    q2: { question: "Katman 2: Kimler ankete girmemiş olabilir?", options: [{ text: "Tükenip istifa eden eski öğretmenler.", correct: true, feedback: "Doğru." }, { text: "Öğrenciler.", correct: false, feedback: "İlgisiz." }] },
                    q1: { question: "Katman 1: Hangi sorun var?", options: [{ text: "Sadece sistemde kalanları herkes sanmak.", correct: true, feedback: "Doğru." }, { text: "Maaşlara bakmamak.", correct: false, feedback: "İlgisiz." }] },
                    q0: { question: "Katman 0: Temel kural hangisi?", options: [{ text: "Ayrılanlar dahil edilmeden sonuç tamamlanmaz.", correct: true, feedback: "Doğru." }, { text: "Tüm okullarda mobbing vardır.", correct: false, feedback: "Bu genelleme yanlış." }] }
                },
                oldSchema: "Kalanlar mutluysa tükenmişlik yoktur.",
                recommendedUpdate: "Sadece kalanları ölçmek yanlı sonuç verir; ayrılanlar da hesaba katılmalıdır."
            }
        ]
    }
};

// Global App State
const BASE_SCENARIO_KEYS = ['correlation', 'sampling', 'question_bias', 'survivorship'];
let scenarioOrder = BASE_SCENARIO_KEYS.slice();
let currentScenarioKey = BASE_SCENARIO_KEYS[0];
let currentScenario = scenarios[currentScenarioKey];
let currentEpochIndex = 0;
let currentEpoch = 1;
let currentPhase = 1;
let sessionLogs = [];
let returnViewAfterResearcher = 'consent';
// Supabase fonksiyonları araştırmacı şifresini her çağrıda doğrular; şifre yalnızca bu sekmede tutulur.
let researcherPassword = sessionStorage.getItem('researcher_pass') || '';

const ACTIVE_SESSION_KEY = 'research_active_session_v1';
const PENDING_KEY = 'research_pending_sessions';
let sessionActive = false;
let surveySubmitted = false;
let surveySubmitting = false;
// Her katılım denemesine özgü kimlik: seans kayıt kimliğini (clientRecordId) belirler,
// böylece aynı döngünün tekrar gönderimi sunucuda tek kayda indirgenir.
let attemptId = '';
let resumeState = null;

function generateParticipantId() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const values = new Uint32Array(6);
    if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(values);
    } else {
        for (let i = 0; i < values.length; i++) values[i] = Math.floor(Math.random() * 0xffffffff);
    }
    return 'OGR-' + Array.from(values, value => alphabet[value % alphabet.length]).join('');
}

function generateAttemptId() {
    return generateParticipantId().slice(4);
}

function hashString(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
    return Math.abs(hash);
}

// Katılımcı bazında Latin kare (döngüsel kaydırma): vaka sırası dengelenir ve kaydedilir.
function buildBalancedOrder(id) {
    const rotation = hashString(id) % BASE_SCENARIO_KEYS.length;
    return BASE_SCENARIO_KEYS.map((_, i) => BASE_SCENARIO_KEYS[(i + rotation) % BASE_SCENARIO_KEYS.length]);
}

function detectDeviceType() {
    if (window.innerWidth < 768) return 'mobil';
    if (window.innerWidth < 1024) return 'tablet';
    return 'masaustu';
}

let participant = {
    id: generateParticipantId(),
    level: 'Doktora',
    experience: 'Tez',
    department: 'Eğitim Bilimleri / Sosyal Bilimler',
    consent: true
};

let phaseStartTime = 0;
let phase2StartTime = 0;
let phaseDurations = { 1: 0, 2: 0, 3: 0, 4: 0 };
let currentPreConfidence = 1;
let currentMCE = 0;
let rubricVersion = 2;
let currentDynamicLoss = 8.5;
let currentLearnerOutput = '';
let currentUpdatedRule = '';

let backpropErrorCount = 0;
let backpropLog = [];
let dissonanceTimeSec = 0;

// Kısa süre ölçümleri: her geri yayılım katmanı ve anket doldurma süresi.
let bpLayerTimes = { 3: 0, 2: 0, 1: 0, 0: 0 };
let bpLayerStartTime = 0;
let surveyOpenedAt = 0;

// Dikkat / telemetri (döngü bazında): sekme değişimi ve gizli kalınan süre ayrı sütunlarda kaydedilir.
let tabSwitchCount = 0;
let hiddenTimeSec = 0;
let hiddenStartedAt = 0;
let deviceType = detectDeviceType();

// -----------------------------------------------------------------------------
// Etkin süre saati: tüm aşama/katman/anket süreleri bu saatle ölçülür. Sekme gizliyken,
// pencere odak dışındayken veya uzun süre hiç etkileşim (fare, klavye, dokunma, kaydırma)
// yokken saat durur. Bu "uzakta" geçen süre döngü bazında away_time_sec olarak,
// döngünün ham duvar saati süresi de wall_time_sec olarak ayrıca kaydedilir.
// -----------------------------------------------------------------------------
// Sekme/pencere odakta kaldığı sürece düşünme ve okuma etkin çalışma sayılır. Yalnızca
// çok uzun (15 dk+) etkileşimsizlik "uzakta" kabul edilir; gerçek ayrılmalar zaten
// görünürlük/odak kaybıyla anında ölçülür. Böylece 10-11 dk'lık normal oturumlar eksik sayılmaz.
const IDLE_LIMIT_MS = 15 * 60 * 1000;
// Idle tespit edildiğinde, geriye dönük olarak yalnızca kısa bir düşünme payı bırakılır;
// 2 saatlik bir ayrılma tümüyle süreye eklenmez.
const IDLE_GRACE_MS = 2 * 60 * 1000;
const awayFlags = { hidden: document.visibilityState === 'hidden', blurred: false, idle: false };
let awayStartedAt = 0;
let awayTotalMs = 0;
let epochAwaySec = 0;
let epochWallStartedAt = Date.now();
let lastInteractionAt = Date.now();
// Döngüler arasındaki ve onam ekranındaki etkin süre. Toplam süre yalnızca aşamaları değil,
// katılımcının onam okuma ve döngü geçişlerinde harcadığı etkin zamanı da kapsar.
let currentTransitionSec = 0;
let pendingTransitionSec = 0;
let transitionStartedAtActive = activeNow();
let surveyCompletedAtActive = 0;

function activeNow() {
    const openAwayMs = awayStartedAt ? Date.now() - awayStartedAt : 0;
    return Date.now() - awayTotalMs - openAwayMs;
}

function refreshAwayState() {
    const away = awayFlags.hidden || awayFlags.blurred || awayFlags.idle;
    if (away && !awayStartedAt) {
        awayStartedAt = Date.now();
    } else if (!away && awayStartedAt) {
        const awayMs = Date.now() - awayStartedAt;
        awayTotalMs += awayMs;
        if (sessionActive) epochAwaySec += awayMs / 1000;
        awayStartedAt = 0;
    }
}

function markInteraction(endsBlur) {
    lastInteractionAt = Date.now();
    awayFlags.idle = false;
    if (endsBlur) awayFlags.blurred = false;
    refreshAwayState();
}

function currentEpochAwaySec() {
    const openAwayMs = awayStartedAt ? Date.now() - awayStartedAt : 0;
    return epochAwaySec + openAwayMs / 1000;
}

// Interactive Backpropagation State Tracker (Layers: 3 -> 2 -> 1 -> 0)
let bpCurrentSolvedLayer = 4; // 4 means none solved yet

// DOM Elements
const viewConsent = document.getElementById('view-consent');
const viewStudy = document.getElementById('view-study');
const viewCompleted = document.getElementById('view-completed');
const viewResearcher = document.getElementById('view-researcher');

const formConsent = document.getElementById('form-participant-consent');
const inputPartId = document.getElementById('input-part-id');
const inputEduLevel = document.getElementById('input-edu-level');
const inputDepartment = document.getElementById('input-department');
const inputPriorExp = document.getElementById('input-prior-exp');

const studyPartDisplay = document.getElementById('study-part-display');
const globalEpochEl = document.getElementById('global-epoch');
const scenarioPromptEl = document.getElementById('scenario-prompt-text');
const confidenceRange = document.getElementById('confidence-range');
const confidenceValDisplay = document.getElementById('confidence-val-display');
const studentForwardInput = document.getElementById('student-forward-input');

const phase1Card = document.getElementById('phase-1-card');
const phase2Card = document.getElementById('phase-2-card');
const phase3Card = document.getElementById('phase-3-card');
const phase4Card = document.getElementById('phase-4-card');

const stepTab1 = document.getElementById('step-tab-1');
const stepTab2 = document.getElementById('step-tab-2');
const stepTab3 = document.getElementById('step-tab-3');
const stepTab4 = document.getElementById('step-tab-4');

const lossUserOutputEl = document.getElementById('loss-user-output');
const lossGroundTruthEl = document.getElementById('loss-ground-truth');
const dispPreConfidence = document.getElementById('disp-pre-confidence');
const dispActualLoss = document.getElementById('disp-actual-loss');
const dispMceScore = document.getElementById('disp-mce-score');
const rubricTableBody = document.getElementById('rubric-table-body');
const rubricTotalAcc = document.getElementById('rubric-total-acc');

const schemaOldTextEl = document.getElementById('schema-old-text');
const schemaNewInputEl = document.getElementById('schema-new-input');
const epochSuccessCard = document.getElementById('epoch-success-card');
const epochSuccessTitle = document.getElementById('epoch-success-title');
const epochSuccessDesc = document.getElementById('epoch-success-desc');
const btnUpdateWeight = document.getElementById('btn-update-weight');
const btnOpenSurvey = document.getElementById('btn-open-survey');
const btnNextEpoch = document.getElementById('btn-next-epoch');
const postConfidenceRange = document.getElementById('post-confidence-range');
const postConfidenceValDisplay = document.getElementById('post-confidence-val-display');

// Interactive Backpropagation DOM Elements
const bpStep3 = document.getElementById('bp-step-3');
const bpStep2 = document.getElementById('bp-step-2');
const bpStep1 = document.getElementById('bp-step-1');
const bpStep0 = document.getElementById('bp-step-0');
const bpQ3Text = document.getElementById('bp-q3-text');
const bpQ2Text = document.getElementById('bp-q2-text');
const bpQ1Text = document.getElementById('bp-q1-text');
const bpQ0Text = document.getElementById('bp-q0-text');
const bpQ3Options = document.getElementById('bp-q3-options');
const bpQ2Options = document.getElementById('bp-q2-options');
const bpQ1Options = document.getElementById('bp-q1-options');
const bpQ0Options = document.getElementById('bp-q0-options');
const bpSuccessBanner = document.getElementById('bp-success-banner');
const btnBackpropProceed = document.getElementById('btn-backprop-proceed');

// Modals
const modalLogin = document.getElementById('modal-login');
const formLogin = document.getElementById('form-researcher-login');
const inputAdminPass = document.getElementById('input-admin-pass');
const modalSurvey = document.getElementById('modal-survey');
const formSurvey = document.getElementById('form-survey');
const surveyQualitative = document.getElementById('survey-qualitative');
const surveyQualitativeBox = document.getElementById('survey-qualitative-box');

const resumeBanner = document.getElementById('resume-banner');
const resumeBannerDetail = document.getElementById('resume-banner-detail');
const storageStatusBanner = document.getElementById('storage-status-banner');
const completedPrivacyCode = document.getElementById('completed-privacy-code');
const completedSyncNote = document.getElementById('completed-sync-note');
const surveySaveStatus = document.getElementById('survey-save-status');

// Researcher Dashboard Elements
const statTotalParticipants = document.getElementById('stat-total-participants');
const statTotalSessions = document.getElementById('stat-total-sessions');
const statMeanLoss = document.getElementById('stat-mean-loss');
const statMeanPaas = document.getElementById('stat-mean-paas');
const statMeanMce = document.getElementById('stat-mean-mce');
const adminLogBody = document.getElementById('admin-log-body');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    inputPartId.value = participant.id;
    bindAllEvents();
    initializeSessionRecovery();
    retryBreaks();
    flushPendingQueue();
});

function switchView(viewName) {
    viewConsent.classList.add('hidden');
    viewStudy.classList.add('hidden');
    if (viewCompleted) viewCompleted.classList.add('hidden');
    viewResearcher.classList.add('hidden');

    if (viewName === 'consent') {
        viewConsent.classList.remove('hidden');
    } else if (viewName === 'study') {
        viewStudy.classList.remove('hidden');
        studyPartDisplay.textContent = participant.id;
    } else if (viewName === 'completed') {
        if (viewCompleted) viewCompleted.classList.remove('hidden');
    } else if (viewName === 'researcher') {
        viewResearcher.classList.remove('hidden');
        updateResearcherDashboard();
        updateStorageStatus();
    }
}



function getConfidenceDescription(val) {
    if (val <= 3) return 'Düşük Güven';
    if (val <= 6) return 'Orta Güven';
    if (val <= 8) return 'Oldukça Eminim';
    return 'Kesinlikle Eminim';
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function syncRibbonOrder() {
    const ribbon = document.getElementById('scenario-progress-ribbon');
    if (!ribbon) return;
    scenarioOrder.forEach(key => {
        const btn = ribbon.querySelector(`.ribbon-btn[data-scenario="${key}"]`);
        if (!btn) return;
        const strong = btn.querySelector('strong');
        if (strong) strong.textContent = `Vaka ${scenarioOrder.indexOf(key) + 1}:`;
        ribbon.appendChild(btn);
    });
}

function isFinalEpoch() {
    return currentEpochIndex === (currentScenario.epochs?.length || 1) - 1;
}

// -----------------------------------------------------------------------------
// Metin kalite denetimi
// 1) Anlamlılık: rastgele klavye dizileri, klavyede komşu tuşlara art arda basma,
//    sesli harfsiz/ünsüz yığını kelimeler ve "deneme/test" gibi dolgu kelimeler
//    reddedilir. Metinde en az 2 farklı tanınan Türkçe içerik kökü ve makul bir
//    tanınan kelime oranı aranır (genel kök listesi + vaka metinlerinden türetilen kökler).
// 2) Kopya: yanıtın ekranda gösterilen bir metinle (vaka, bilimsel standart, eski
//    yanılgı, geri yayılım seçenekleri, kendi ilk/önceki yanıtları) uzun birebir
//    kelime dizisi paylaşması ya da 3'lü kök gruplarının fazlasıyla örtüşmesi kopya sayılır.
// -----------------------------------------------------------------------------
const FUNCTION_WORDS = new Set([
    'bu', 'şu', 'o', 'bir', 've', 'ile', 'ama', 'fakat', 'ancak', 'lakin', 'veya', 'ya', 'yada', 'de', 'da',
    'ki', 'ne', 'mi', 'mı', 'mu', 'mü', 'için', 'gibi', 'kadar', 'göre', 'daha', 'en', 'çok', 'az', 'her',
    'hiç', 'hem', 'ise', 'eğer', 'çünkü', 'yani', 'bile', 'diye', 'onlar', 'bunlar', 'bunu', 'buna', 'bunun',
    'bundan', 'bunda', 'şunu', 'onu', 'ona', 'onun', 'ondan', 'ben', 'biz', 'sen', 'siz', 'evet', 'hayır',
    'zaten', 'olarak', 'ayrıca', 'hatta', 'belki', 'kendi', 'bazı', 'tüm', 'bütün', 'şey', 'nasıl', 'hangi'
]);
// Bu kelimeler içerik sayılmaz; metnin dörtte birinden fazlasını oluşturamaz.
const FILLER_PREFIXES = ['denem', 'test', 'asd', 'qwe', 'lorem', 'ipsum', 'blabla', 'falan', 'filan', 'xyz', 'abc'];
// Türkçe Q klavye satırları: aynı satırda komşu tuşlara art arda basılarak oluşturulan
// uzun diziler (asdfgh, hjklşi, qwerty...) rastgele klavye girişi sayılır.
const KEYBOARD_ROWS = ['qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç'];
const KEYBOARD_ADJACENT = (() => {
    const pairs = new Set();
    KEYBOARD_ROWS.forEach(row => {
        for (let i = 0; i + 1 < row.length; i++) {
            pairs.add(row[i] + row[i + 1]);
            pairs.add(row[i + 1] + row[i]);
        }
    });
    return pairs;
})();
const CONTENT_STEMS = [
    'araştır', 'çalış', 'öğren', 'öğret', 'okul', 'sınıf', 'ders', 'sınav', 'not', 'başar', 'bilim', 'bilgi',
    'yöntem', 'metod', 'metot', 'model', 'kuram', 'teori', 'hipotez', 'varsay', 'kanıt', 'ispat', 'delil',
    'veri', 'örnek', 'evren', 'nüfus', 'popül', 'temsil', 'genel', 'seçil', 'seçim', 'seç', 'taraf', 'yanlı',
    'yanıl', 'hata', 'yanlış', 'doğru', 'sorun', 'problem', 'eksik', 'kusur', 'sonuç', 'bulgu', 'etki', 'etken',
    'faktör', 'değiş', 'ilişk', 'bağlan', 'bağlant', 'korel', 'neden', 'nedensel', 'sebep', 'kontrol', 'deney',
    'grup', 'karşı', 'kıyas', 'ölç', 'anket', 'soru', 'sor', 'cevap', 'yanıt', 'görüş', 'mülakat', 'gözlem',
    'analiz', 'istatist', 'olasılık', 'oran', 'sayı', 'miktar', 'büyük', 'küçük', 'yüksek', 'düşük', 'art',
    'azal', 'düş', 'yüksel', 'fark', 'benzer', 'aynı', 'başka', 'diğer', 'gizli', 'üçüncü', 'ikinci', 'birinci',
    'tek', 'iki', 'üç', 'dört', 'beş', 'hepsi', 'herkes', 'kimse', 'kişi', 'insan', 'birey', 'katıl', 'gönüll',
    'veli', 'aile', 'çocuk', 'yaş', 'cinsiyet', 'sosyal', 'medya', 'internet', 'dijital', 'platform', 'online',
    'çevrim', 'uzaktan', 'eğitim', 'beceri', 'yetenek', 'motiv', 'istek', 'ilgi', 'çaba', 'emek', 'zaman',
    'süre', 'saat', 'gün', 'yıl', 'uyku', 'uyu', 'stres', 'kaygı', 'sağlık', 'hasta', 'klinik', 'ilaç', 'takviye',
    'plasebo', 'tedavi', 'iyileş', 'geliş', 'ilerle', 'perform', 'verim', 'etkin', 'yarar', 'fayda', 'zarar',
    'risk', 'tehlike', 'güven', 'emin', 'kesin', 'belirsiz', 'olası', 'mümkün', 'gerek', 'lazım', 'şart',
    'zorun', 'yeter', 'önem', 'temel', 'kök', 'ilke', 'kural', 'şema', 'inanç', 'düşün', 'fikir', 'algı', 'his',
    'duygu', 'memnun', 'beğen', 'mutlu', 'tüken', 'istifa', 'ayrıl', 'kal', 'bırak', 'terk', 'devam', 'sür',
    'başla', 'bitir', 'tamam', 'yap', 'edil', 'ede', 'eder', 'etm', 'ett', 'ola', 'olu', 'olm', 'old', 'olac',
    'ols', 'gör', 'göster', 'belirt', 'açıkla', 'anla', 'bil', 'iste', 'söyle', 'demek', 'der', 'kullan',
    'uygula', 'alın', 'alm', 'ver', 'getir', 'gel', 'git', 'bul', 'koy', 'kur', 'oluş', 'sağla', 'yol', 'yön',
    'yönelt', 'ifade', 'cümle', 'kelime', 'terim', 'kavram', 'tanım', 'anlam', 'mantık', 'akıl', 'çıkar',
    'yorum', 'karar', 'politika', 'öner', 'iddia', 'savun', 'rapor', 'makale', 'yazar', 'uzman', 'nesnel',
    'öznel', 'objektif', 'sübjektif', 'geçer', 'tutar', 'sistem', 'süreç', 'durum', 'koşul', 'şekil', 'biçim',
    'tür', 'çeşit', 'alan', 'konu', 'sorgu', 'eleştir', 'değer', 'dikkat', 'ihmal', 'göz', 'kaç', 'atla',
    'unut', 'hesap', 'dahil', 'hariç', 'dışarı', 'dış', 'iç', 'kapsa', 'sınır', 'kısıt', 'engel', 'yüzde',
    'ortalama', 'puan', 'skor', 'matemat', 'robot', 'atölye', 'hafta', 'seminer', 'lider', 'tablet', 'sokak',
    'portal', 'video', 'satış', 'şirket', 'girişim', 'ünivers', 'doktora', 'lisans', 'kütüphane', 'sabah',
    'ülke', 'toplum', 'halk', 'kurum', 'meslek', 'para', 'değil', 'var', 'yok', 'sadece', 'yalnız', 'iyi',
    'kötü', 'yeni', 'eski', 'gerçek', 'asıl', 'ana', 'ilk', 'son', 'ön', 'arka', 'üst', 'alt', 'yer', 'baz',
    'birlikte', 'beraber', 'ayrı', 'özel', 'özellik', 'nitel', 'nicel', 'tasarım', 'desen', 'boylamsal',
    'kesitsel', 'rastgele', 'random', 'atama', 'müdahale', 'uygun', 'yeterli', 'zayıf', 'güçlü', 'doğrul',
    'yanlışla', 'tahmin', 'beklenti', 'sapma', 'yanlılık', 'bias', 'hayatta', 'survivorship', 'confound',
    'selection', 'leading', 'geri', 'yayılım', 'katman', 'teşhis', 'döngü', 'vaka', 'senaryo', 'teknik',
    'geleneksel', 'bakış', 'açı', 'kafa', 'zihin', 'farkın', 'katkı', 'yardım', 'zor', 'kolay', 'net', 'açık',
    'karmaşık', 'basit', 'derin', 'yüzey', 'dönüşüm', 'mekanizma', 'adım', 'aşama', 'süreklilik', 'tekrar'
];

let scenarioLexicon = null;

function tokenizeTurkish(text) {
    const raw = String(text || '')
        .replace(/['’‘`´]\p{L}*/gu, '') // Türkiye'ye -> Türkiye
        .match(/\p{L}+/gu) || [];
    return raw.map(token => {
        const word = token.toLocaleLowerCase('tr-TR')
            .replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
        const isAbbreviation = token.length >= 2 && token.length <= 6
            && token === token.toLocaleUpperCase('tr-TR') && token !== word;
        return { word, isAbbreviation };
    }).filter(item => item.word.length >= 2);
}

function getLexicon() {
    if (scenarioLexicon) return scenarioLexicon;
    scenarioLexicon = new Set();
    // Kökün kendisi ve ek alan biçimlerin eşleşebilmesi için 4/5 harflik önekleri eklenir.
    const addStem = (word) => {
        if (!word || word.length < 3 || FUNCTION_WORDS.has(word)) return;
        scenarioLexicon.add(word);
        if (word.length >= 4) scenarioLexicon.add(word.slice(0, 4));
        if (word.length >= 5) scenarioLexicon.add(word.slice(0, 5));
    };
    CONTENT_STEMS.forEach(addStem);
    const add = (text) => tokenizeTurkish(text).forEach(({ word }) => addStem(word));
    const div = document.createElement('div');
    Object.values(scenarios).forEach(scen => {
        add(scen.topic);
        scen.epochs.forEach(ep => {
            div.innerHTML = ep.promptHTML || '';
            add(div.textContent);
            [ep.groundTruth, ep.oldSchema, ep.recommendedUpdate, ep.subtitle].forEach(add);
            (ep.rubricCriteria || []).forEach(c => { add(c.name); (c.keywords || []).forEach(add); });
            Object.values(ep.backpropSteps || {}).forEach(step => {
                add(step.question);
                step.options.forEach(opt => { add(opt.text); add(opt.feedback); });
            });
        });
    });
    return scenarioLexicon;
}

function looksLikeKeyboardMash(word) {
    if (word.length < 5) return false;
    let run = 1;
    for (let i = 1; i < word.length; i++) {
        if (KEYBOARD_ADJACENT.has(word[i - 1] + word[i])) {
            run++;
            if (run >= 5) return true;
        } else {
            run = 1;
        }
    }
    return false;
}

function classifyWord(word) {
    if (FUNCTION_WORDS.has(word)) return 'function';
    if (FILLER_PREFIXES.some(prefix => word.startsWith(prefix))) return 'filler';
    const lexicon = getLexicon();
    if (lexicon.has(word)) return 'content';
    // Türkçe ses yapısına aykırı (kalfdsjk, hjklş...) diziler içerik sayılmaz.
    if (isImplausibleWord(word) || looksLikeKeyboardMash(word)) return 'implausible';
    // Ek almış gerçek kelimeler yalnızca 4/5 harflik kök önekiyle eşleşir. Daha kısa
    // (3 harf) gevşek eşleşme rastgele dizileri yanlışlıkla içerik sayıyordu.
    if (word.length >= 5 && (lexicon.has(word.slice(0, 5)) || lexicon.has(word.slice(0, 4)))) {
        return 'content';
    }
    return null;
}

function isImplausibleWord(word) {
    if (!/[aeıioöuü]/.test(word)) return true;            // sesli harf yok (ktyjy, mhgmgh)
    if (/[^aeıioöuü]{4,}/.test(word)) return true;        // 4+ ardışık ünsüz (psflaipfsf)
    if (/[aeıioöuü]{3,}/.test(word)) return true;         // 3+ ardışık ünlü
    if (/(.)\1\1/.test(word)) return true;                // aynı harf 3 kez üst üste
    if (/(^|[^aeıioöuü])ğ/.test(word)) return true;       // ğ Türkçede yalnızca ünlüden sonra gelir
    if (/[qwx]/.test(word)) return true;                  // Türk alfabesinde yok
    if (/^(.{2,4})\1+$/.test(word)) return true;          // tekrar eden hece (dasdas, kjkj)
    return false;
}

// Metnin anlamlı Türkçe yanıt olup olmadığını değerlendirir.
function assessTextQuality(text) {
    const tokens = tokenizeTurkish(text);
    if (tokens.length < 3 || new Set(tokens.map(t => t.word)).size < 3) return false;

    let known = 0;
    let filler = 0;
    let implausible = 0;
    let counted = 0;
    const contentStems = new Set();
    tokens.forEach(({ word, isAbbreviation }) => {
        const kind = classifyWord(word);
        if (kind === 'filler') { filler++; return; }
        if (kind === 'function' || kind === 'content') {
            known++;
            counted++;
            if (kind === 'content') contentStems.add(word.slice(0, 5));
            return;
        }
        if (isAbbreviation) return; // RCT, SPSS gibi kısaltmalar nötr
        counted++;
        if (kind === 'implausible') implausible++;
    });

    if (filler * 4 >= tokens.length) return false;
    if (implausible > Math.floor(tokens.length * 0.1)) return false;
    // En az 2 farklı tanınan içerik kökü yoksa metin anlamsızdır. Bu, rastgele
    // klavye dizilerini elerken kısa ama anlamlı yanıtları korur.
    if (contentStems.size < 2) return false;
    return counted === 0 ? false : known / counted >= 0.4;
}

function stemSequence(text) {
    return tokenizeTurkish(text).map(t => t.word.slice(0, 5));
}

function trigramSet(seq) {
    const grams = new Set();
    for (let i = 0; i + 3 <= seq.length; i++) grams.add(seq.slice(i, i + 3).join(' '));
    return grams;
}

// Yanıttaki 3'lü kök gruplarının kaynakta birebir geçen oranı (0–1).
function copiedFraction(answer, source) {
    const answerGrams = trigramSet(stemSequence(answer));
    if (!answerGrams.size) return 0;
    const sourceGrams = trigramSet(stemSequence(source));
    let hits = 0;
    answerGrams.forEach(gram => { if (sourceGrams.has(gram)) hits++; });
    return hits / answerGrams.size;
}

const COPY_THRESHOLD = 0.5;

// Yanıt ile kaynak arasındaki en uzun birebir ardışık kelime-kök dizisinin uzunluğu.
function longestCommonRun(answer, source) {
    const a = stemSequence(answer);
    const b = stemSequence(source);
    let best = 0;
    for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < b.length; j++) {
            let k = 0;
            while (i + k < a.length && j + k < b.length && a[i + k] === b[j + k]) k++;
            if (k > best) best = k;
        }
    }
    return best;
}

function findCopiedSource(text, sources, strict = false) {
    const answerTokens = stemSequence(text).length;
    // Faz 1'de vaka metnini kısaca anmak doğal olabilir; sonraki fazlarda kopya denetimi
    // daha sıkıdır. Ancak Faz 1'de bile vaka metninden 8+ kelimelik birebir alıntı kopya sayılır.
    const fractionLimit = strict ? COPY_THRESHOLD : 0.65;
    const runLimit = strict
        ? Math.max(5, Math.ceil(answerTokens * 0.4))
        : Math.max(8, Math.ceil(answerTokens * 0.55));
    return sources.find(src => {
        if (!src.text) return false;
        if (copiedFraction(text, src.text) >= fractionLimit) return true;
        return answerTokens >= runLimit && longestCommonRun(text, src.text) >= runLimit;
    }) || null;
}

function getPriorAnswerTexts() {
    const currentId = currentScenario && currentScenario.id;
    return sessionLogs
        .filter(item => !currentId || item.scenarioId === currentId)
        .flatMap(item => [item && item.learnerOutput, item && item.updatedRule])
        .filter(Boolean);
}

function getCopySources(includeLaterPhases) {
    const ep = currentScenario.epochs[currentEpochIndex] || currentScenario.epochs[0];
    const div = document.createElement('div');
    div.innerHTML = ep.promptHTML || '';
    const sources = [{ label: 'vaka metninin', text: div.textContent }];
    if (includeLaterPhases) {
        sources.push({ label: '"Olması Gereken Bilimsel Standart" metninin', text: ep.groundTruth });
        sources.push({ label: '"Eski Yanılgınız" ifadesinin', text: ep.oldSchema });
        Object.values(ep.backpropSteps || {}).forEach(step => {
            step.options.forEach(opt => sources.push({ label: 'geri yayılım seçeneklerinden birinin', text: opt.text }));
        });
        // Aynı vakanın diğer döngülerindeki bilimsel standart metinleri de kopyalanamaz.
        (currentScenario.epochs || []).forEach(other => {
            if (other !== ep) {
                sources.push({ label: 'başka bir döngüdeki "Olması Gereken Bilimsel Standart" metninin', text: other.groundTruth });
            }
        });
        sources.push({ label: 'ilk yanıtınızın (Faz 1)', text: currentLearnerOutput });
        getPriorAnswerTexts().forEach(text =>
            sources.push({ label: 'önceki yanıtlarınızdan birinin', text }));
    }
    return sources;
}

function validateAcademicText(text, label, copySources = [], strictCopy = false) {
    if (!assessTextQuality(text)) {
        alert(`${label} anlamlı Türkçe cümlelerle ve en az 3 kelimeyle yazılmalıdır.\n\nRastgele harf/klavye dizileri, "deneme/test" gibi dolgu kelimeler veya anlamsız kelime grupları kabul edilmez.`);
        return false;
    }
    const copied = findCopiedSource(text, copySources, strictCopy);
    if (copied) {
        alert(`${label}, ${copied.label} kopyası ya da çok yakın bir tekrarı görünüyor.\n\nLütfen kendi düşüncenizi kendi cümlelerinizle yazınız.`);
        return false;
    }
    return true;
}

const PAUSED_KEY = ACTIVE_SESSION_KEY + '_paused';
let rememberProgress = false;
let draftId, draftTimer, draftDirty = false;
let revision = 0;

function scheduleDraft() {
    if (!sessionActive || surveySubmitted) return;
    draftDirty = true;
    // Sürekli yazarken de en geç bir saniye içinde gönder.
    if (!draftTimer) draftTimer = setTimeout(saveCheckpoint, 1000);
}

const BREAK_PREFIX = 'geriyay_break_v1:';

function newBreakEvent(kind) {
    return { id: crypto.randomUUID(), kind, participantId: participant.id, attemptId,
        scenarioId: currentScenario.id, epoch: currentEpoch, phase: currentPhase, startedAt: Date.now() };
}

// Başlangıç ve dönüş farklı kuyruk anahtarlarında, sunucuda aynı satırda tutulur.
async function sendBreak(event) {
    const key = BREAK_PREFIX + event.id + (event.resumedAt ? ':end' : ':start');
    try { localStorage.setItem(key, JSON.stringify(event)); } catch (err) {
        console.warn('Mola kuyruğuna yazılamadı', err);
    }
    const result = await callRpc('record_study_break', { p: event }, 15000, true);
    if (result.ok) {
        try { localStorage.removeItem(key); } catch (err) {}
    } else console.warn('Mola kaydı gönderilemedi', result.error);
}

function retryBreaks(clear = false) {
    try {
        for (const key of Object.keys(localStorage).filter(k => k.startsWith(BREAK_PREFIX))) {
            if (clear) localStorage.removeItem(key);
            else sendBreak(JSON.parse(localStorage.getItem(key)));
        }
    } catch (err) { console.warn('Mola kuyruğu okunamadı', err); }
}

function saveCheckpoint(leaving = false, pendingBreak = null) {
    if (!sessionActive) return;
    try {
        clearTimeout(draftTimer);
        draftTimer = null;
        const checkpoint = {
            pendingBreak,
            solvedLayer: bpCurrentSolvedLayer,
            bpLayerTimes,
            layerElapsedMs: currentPhase === 3 ? activeNow() - bpLayerStartTime : 0,
            ruleSaved: !!currentUpdatedRule,
            surveyElapsedMs: surveyOpenedAt ? activeNow() - surveyOpenedAt : 0,
            draftId, revision: ++revision,
            paasEffort: document.querySelector('input[name="paas_effort"]:checked')?.value || null,
            epistemicClarity: document.querySelector('input[name="clarity"]:checked')?.value || null,
            qualitativeFeedback: surveyQualitative?.value || '',
            postConfidence: currentPhase >= 4 ? postConfidenceRange?.value : null,
            participant,
            scenarioOrder,
            scenarioKey: currentScenarioKey,
            epochIndex: currentEpochIndex,
            phase: currentPhase,
            phaseDurations,
            phaseElapsedSec: (activeNow() - phaseStartTime) / 1000,
            transitionSec: currentTransitionSec,
            pendingTransitionSec,
            learnerOutput: studentForwardInput.value,
            submittedAnswer: currentPhase >= 2 ? currentLearnerOutput : '',
            preConfidence: currentPhase >= 2 ? currentPreConfidence : confidenceRange.value,
            updatedRule: schemaNewInputEl ? schemaNewInputEl.value : '',
            rubricVersion,
            dynamicLoss: currentDynamicLoss,
            mceScore: currentMCE,
            backpropErrorCount,
            backpropLog,
            dissonanceTimeSec,
            sessionLogs,
            surveySubmitted,
            attemptId,
            tabSwitchCount,
            hiddenTimeSec,
            epochAwaySec: currentEpochAwaySec(),
            epochWallStartedAt,
            deviceType,
            savedAt: Date.now()
        };
        if (!surveySubmitted && draftId && (draftDirty || currentPhase > 1 || checkpoint.learnerOutput)) {
            const { pendingBreak: localBreak, sessionLogs: previousCycles, participant: person, ...answers } = checkpoint;
            const p = { ...answers, participantId: person.id, educationLevel: person.level,
                priorExperience: person.experience, department: person.department,
                scenarioId: currentScenario.id, epoch: currentEpoch };
            draftDirty = true;
            callRpc('save_session_draft', { p }, 15000, leaving).then(result => {
                if (revision === p.revision && draftId === p.draftId) draftDirty = !result.ok;
                if (!result.ok) console.warn('Taslak gönderilemedi:', result.error);
            });
        }
        const data = JSON.stringify(checkpoint);
        try { sessionStorage.setItem(ACTIVE_SESSION_KEY, data); } catch (err) {
            console.warn('Sekme kaydı yapılamadı', err);
        }
        if (rememberProgress) localStorage.setItem(PAUSED_KEY, data);
        return checkpoint;
    } catch (err) {
        console.warn('Oturum kontrol noktası kaydedilemedi:', err);
    }
}

function pauseStudy() {
    if (!sessionActive) return;
    if (surveySubmitting) return alert('Gönderim sürüyor. Lütfen tamamlanmasını bekleyin.');
    if (!confirm('Yanıtlarınız bu tarayıcıda saklanacak. Bu profili kullanan kişiler yanıtlarınıza erişebilir. Aynı cihaz ve tarayıcıdan devam etmek için kaydedilsin mi?')) return;
    const previous = rememberProgress;
    rememberProgress = true;
    const saved = saveCheckpoint(true, newBreakEvent('pause'));
    if (!saved) {
        rememberProgress = previous;
        alert('Bu tarayıcıya kaydedilemedi. Sekmeyi kapatmayın. Tarayıcının depolama izinlerini ve boş alanı kontrol edin.');
        return;
    }
    sendBreak(saved.pendingBreak);
    sessionActive = false;
    modalSurvey.classList.add('hidden');
    switchView('consent');
    initializeSessionRecovery(saved);
    resumeBannerDetail.textContent = 'İlerlemeniz bu tarayıcıya kaydedildi. Sekmeyi kapatabilirsiniz. Devam etmek için bu sayfayı aynı tarayıcı profilinde açın. ' + resumeBannerDetail.textContent;
    resumeBanner.scrollIntoView({ block: 'center' });
}

function clearCheckpoint() {
    if (rememberProgress) {
        try { localStorage.removeItem(PAUSED_KEY); } catch (err) {}
        rememberProgress = false;
    }
    try { sessionStorage.removeItem(ACTIVE_SESSION_KEY); } catch (err) {}
}

function initializeSessionRecovery(saved = null) {
    let persisted;
    try { persisted = JSON.parse(localStorage.getItem(PAUSED_KEY)); } catch (err) {}
    if (persisted?.savedAt) {
        rememberProgress = true;
        if (!saved) saved = persisted;
    }
    if (!saved) {
        try { saved = JSON.parse(sessionStorage.getItem(ACTIVE_SESSION_KEY)); } catch (err) {}
    }
    if (!saved || !saved.savedAt || (!rememberProgress && Date.now() - saved.savedAt > 7 * 24 * 60 * 60 * 1000)) {
        clearCheckpoint();
        return;
    }
    if (!saved.participant?.id || !scenarios[saved.scenarioKey]) {
        clearCheckpoint();
        return;
    }

    resumeState = saved;
    participant = { ...participant, ...(saved.participant || {}) };
    if (Array.isArray(saved.scenarioOrder) && saved.scenarioOrder.length === BASE_SCENARIO_KEYS.length) {
        scenarioOrder = saved.scenarioOrder.slice();
    }
    sessionLogs = Array.isArray(saved.sessionLogs) ? dedupeRecords(saved.sessionLogs.slice()) : [];
    rubricVersion = saved.rubricVersion === 2 ? 2 : 1;
    attemptId = saved.attemptId || generateAttemptId();

    inputPartId.value = participant.id;
    inputEduLevel.value = participant.level;
    inputDepartment.value = participant.department;
    inputPriorExp.value = participant.experience;

    const scenIdx = scenarioOrder.indexOf(saved.scenarioKey);
    resumeBannerDetail.textContent = `Vaka ${scenIdx + 1}, Döngü ${(saved.epochIndex || 0) + 1}, Aşama ${saved.phase}.`;
    document.getElementById('consent-card-main').classList.add('hidden');
    resumeBanner.classList.remove('hidden');
}

function applyResume() {
    if (!resumeState || sessionActive) return;
    const paused = resumeState.pendingBreak;
    if (paused) {
        sendBreak({ ...paused, resumedAt: Math.max(paused.startedAt, Date.now()) });
        resumeState.pendingBreak = null;
    }
    surveyCompletedAtActive = 0;
    sessionActive = true;
    markInteraction(true);
    resumeBanner.classList.add('hidden');
    loadScenarioEpoch(resumeState.scenarioKey, resumeState.epochIndex || 0, resumeState);
    switchView('study');
    if (resumeState.surveySubmitted) {
        advanceToNext();
    }
}

function discardResume() {
    if (!confirm('Devam kaydınız silinecek ve eski kodunuzla yeniden başlayamayacaksınız. Yeni bir kodla başlamak istiyor musunuz?')) return;
    document.getElementById('consent-card-main').classList.remove('hidden');
    clearCheckpoint();
    resumeState = null;
    document.getElementById('check-consent-agree').checked = false;
    participant.id = generateParticipantId();
    participant.level = 'Doktora';
    participant.experience = 'Tez';
    participant.department = 'Eğitim Bilimleri / Sosyal Bilimler';
    scenarioOrder = BASE_SCENARIO_KEYS.slice();
    sessionLogs = [];
    attemptId = '';
    tabSwitchCount = 0;
    hiddenTimeSec = 0;
    inputPartId.value = participant.id;
    inputEduLevel.value = participant.level;
    inputDepartment.value = participant.department;
    inputPriorExp.value = participant.experience;
    resumeBanner.classList.add('hidden');
}

// -----------------------------------------------------------------------------
// Veri tabanı (Supabase / PostgreSQL) — GitHub Pages yalnızca statik dosya sunduğu
// için kayıtlar tarayıcıdan doğrudan supabase/schema.sql içindeki fonksiyonlara gider.
// -----------------------------------------------------------------------------
const DB_CONFIG = window.GERIYAY_CONFIG || {};
const DB_URL = String(DB_CONFIG.supabaseUrl || '').trim().replace(/\/+$/, '');
const DB_KEY = String(DB_CONFIG.supabaseKey || '').trim();

async function callRpc(fn, args, timeoutMs = 30000, keepalive = false) {
    if (!DB_URL || !DB_KEY) {
        return { ok: false, status: 0, error: 'Veri tabanı bağlantısı yapılandırılmamış (config.js).' };
    }
    const headers = { 'Content-Type': 'application/json', apikey: DB_KEY };
    // Eski JWT biçimli "anon" anahtarı Authorization başlığı da ister; yeni sb_publishable_ anahtarı istemez.
    if (!DB_KEY.startsWith('sb_')) headers.Authorization = `Bearer ${DB_KEY}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(`${DB_URL}/rest/v1/rpc/${fn}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(args || {}),
            keepalive,
            signal: controller.signal
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
            return { ok: false, status: response.status, error: (data && data.message) || `HTTP ${response.status}` };
        }
        return { ok: true, status: response.status, data };
    } catch (err) {
        const error = err && err.name === 'AbortError'
            ? `Veri tabanı ${Math.round(timeoutMs / 1000)} sn içinde yanıt vermedi`
            : (err && err.message ? err.message : String(err));
        return { ok: false, status: 0, error };
    } finally {
        clearTimeout(timer);
    }
}

async function adminRpc(fn, password = researcherPassword) {
    const result = await callRpc(fn, { p_password: password });
    if (result.status === 401 || result.status === 403) {
        researcherPassword = '';
        try { sessionStorage.removeItem('researcher_pass'); } catch (err) {}
    }
    return result;
}

// Veri tabanı sütun sırası (CSV başlıkları ve panel eşlemesi bu sırayı izler).
const DB_COLUMNS = [
    'id', 'client_record_id', 'participant_id', 'education_level', 'prior_experience', 'department',
    'scenario_id', 'scenario_topic', 'epoch', 'time_phase1_sec', 'time_phase2_sec', 'time_phase3_sec',
    'time_phase4_sec', 'total_time_sec', 'pre_confidence', 'loss_score', 'mce_score', 'paas_effort',
    'epistemic_clarity', 'learner_output', 'root_layer', 'updated_schema_rule', 'qualitative_feedback',
    'timestamp', 'post_confidence', 'dissonance_time_sec', 'backprop_errors', 'backprop_log', 'rubric_version',
    'bp_time_l3_sec', 'bp_time_l2_sec', 'bp_time_l1_sec', 'bp_time_l0_sec', 'survey_duration_sec',
    'server_timestamp', 'tab_switches', 'hidden_time_sec', 'device_type', 'scenario_order',
    'away_time_sec', 'wall_time_sec', 'transition_time_sec'
];

function recordFromRow(row) {
    return {
        id: row.id,
        clientRecordId: row.client_record_id,
        participantId: row.participant_id,
        educationLevel: row.education_level,
        priorExperience: row.prior_experience,
        department: row.department,
        scenarioId: row.scenario_id,
        topic: row.scenario_topic,
        epoch: row.epoch,
        timePhase1: row.time_phase1_sec,
        timePhase2: row.time_phase2_sec,
        timePhase3: row.time_phase3_sec,
        timePhase4: row.time_phase4_sec,
        totalTimeSec: row.total_time_sec,
        preConfidence: row.pre_confidence,
        lossScore: row.loss_score,
        mceScore: row.mce_score,
        paasEffort: row.paas_effort,
        epistemicClarity: row.epistemic_clarity,
        learnerOutput: row.learner_output,
        rootLayer: row.root_layer,
        updatedRule: row.updated_schema_rule,
        qualitativeFeedback: row.qualitative_feedback,
        timestamp: row.timestamp,
        serverTimestamp: row.server_timestamp,
        postConfidence: row.post_confidence,
        dissonanceTimeSec: row.dissonance_time_sec,
        backpropErrors: row.backprop_errors,
        backpropLog: row.backprop_log,
        bpTimeL3: row.bp_time_l3_sec,
        bpTimeL2: row.bp_time_l2_sec,
        bpTimeL1: row.bp_time_l1_sec,
        bpTimeL0: row.bp_time_l0_sec,
        surveyDurationSec: row.survey_duration_sec,
        tabSwitches: row.tab_switches,
        hiddenTimeSec: row.hidden_time_sec,
        deviceType: row.device_type,
        scenarioOrder: row.scenario_order,
        awayTimeSec: row.away_time_sec,
        wallTimeSec: row.wall_time_sec,
        transitionTimeSec: row.transition_time_sec
    };
}

async function fetchDatabaseRows() {
    const result = await adminRpc('admin_get_sessions');
    if (!result.ok) throw new Error(result.error);
    return Array.isArray(result.data) ? result.data.map(row => ({
        ...row, rubric_version: String(row.backprop_log).includes('"RUBRIC_V2"') ? 2 : 1
    })) : [];
}

async function updateStorageStatus() {
    if (!storageStatusBanner) return;
    if (!researcherPassword) {
        storageStatusBanner.textContent = 'Araştırmacı oturumu doğrulanmadı; depolama durumu gösterilemiyor.';
        return;
    }
    const result = await adminRpc('admin_storage_status');
    if (result.ok && result.data) {
        storageStatusBanner.classList.add('status-persistent');
        storageStatusBanner.textContent = `✅ Supabase (PostgreSQL) bağlı — ${result.data.recordCount} döngü kaydı, ${result.data.participantCount} katılımcı. Veriler kalıcı olarak saklanır.`;
    } else {
        storageStatusBanner.classList.remove('status-persistent');
        storageStatusBanner.textContent = '⚠️ Veri tabanına ulaşılamadı: ' + result.error;
    }
}

function getPendingSessions() {
    try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch (err) { return []; }
}

// Eski sürümlerden kalan ve kimliği olmayan kayıtlar için kararlı bir kimlik üretir;
// aksi halde her gönderimde sunucuda yeni (mükerrer) satır oluşuyordu.
function ensureClientRecordId(entry) {
    if (!entry || typeof entry !== 'object') return '';
    if (entry.clientRecordId) return String(entry.clientRecordId);
    const participantId = entry.participantId || 'anonim';
    const scenarioId = entry.scenarioId || 'vaka';
    const epoch = entry.epoch != null ? entry.epoch : '0';
    const stamp = entry.timestamp || entry.serverTimestamp || 'zaman-yok';
    entry.clientRecordId = `${participantId}:${scenarioId}:${epoch}:${stamp}`;
    return entry.clientRecordId;
}

// Aynı seans kaydının (özellikle kimliksiz eski kayıtların) birden çok kez
// sayılmasını/gösterilmesini engeller. Katılımcı + vaka + döngü çalışmada tek kez
// görüleceği için asıl anahtar budur; deneme kimliği değişse bile kayıt tekilleşir.
function logicalRecordKey(entry) {
    const participantId = entry && (entry.participantId || entry.participant_id);
    const scenarioId = entry && (entry.scenarioId || entry.scenario_id);
    const epoch = entry && entry.epoch;
    if (participantId && scenarioId && epoch != null && epoch !== '') {
        return `logical:${participantId}|${scenarioId}|${epoch}`;
    }
    return ensureClientRecordId(entry);
}

function dedupeRecords(records) {
    const seen = new Set();
    return (Array.isArray(records) ? records : []).filter(item => {
        if (!item || typeof item !== 'object') return false;
        const key = logicalRecordKey(item);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

async function postSessionWithRetry(payload) {
    // Toplam 4 deneme (her biri en çok 30 sn). Başarısız kayıt istemci kuyruğunda bekler.
    // Aynı katılımcı + vaka + döngü veri tabanında tek kayıt olduğu için tekrar göndermek güvenlidir.
    const delaysMs = [0, 2000, 5000, 10000];
    let lastError = 'Bilinmeyen hata';
    for (let attempt = 0; attempt < delaysMs.length; attempt++) {
        if (delaysMs[attempt]) await new Promise(resolve => setTimeout(resolve, delaysMs[attempt]));
        const result = await callRpc('submit_session', { p: payload });
        if (result.ok) return { ok: true, data: result.data || {} };
        lastError = result.error;
        console.warn(`Veri tabanı kaydı başarısız (deneme ${attempt + 1}/4):`, lastError);
    }
    return { ok: false, error: lastError };
}

let pendingFlushRunning = false;

async function flushPendingQueue() {
    if (pendingFlushRunning) return;
    pendingFlushRunning = true;
    try {
        // Kuyruk eskiden yeniye sıralıdır; aynı vaka/döngünün en güncel yedeği korunur.
        const pending = dedupeRecords(getPendingSessions().slice().reverse()).reverse();
        if (!pending.length) {
            try { localStorage.setItem(PENDING_KEY, '[]'); } catch (err) {}
            return;
        }
        // Kimlikleri kalıcılaştır: aynı kayıt tekrar gönderilse bile sunucu tekilleştirir.
        try { localStorage.setItem(PENDING_KEY, JSON.stringify(pending)); } catch (err) {}
        const sentKeys = new Set();
        for (const entry of pending) {
            const result = await postSessionWithRetry(entry);
            if (result.ok) sentKeys.add(logicalRecordKey(entry));
        }
        // Gönderim sürerken kuyruğa yeni kayıt eklenmiş olabilir: yalnızca gönderilenler çıkarılır.
        try {
            const remaining = dedupeRecords(getPendingSessions().slice().reverse()).reverse()
                .filter(item => !sentKeys.has(logicalRecordKey(item)));
            localStorage.setItem(PENDING_KEY, JSON.stringify(remaining));
            if (!remaining.length) console.log('Bekleyen seans kayıtlarının tümü sunucuya iletildi.');
        } catch (err) {}
    } finally {
        pendingFlushRunning = false;
    }
}

function updateScenarioRibbonUI(activeKey) {
    const activeIdx = scenarioOrder.indexOf(activeKey);
    document.querySelectorAll('#scenario-progress-ribbon .ribbon-btn').forEach(btn => {
        const key = btn.getAttribute('data-scenario');
        const idx = scenarioOrder.indexOf(key);
        const iconEl = btn.querySelector('.ribbon-status-icon');
        btn.classList.remove('active', 'completed', 'locked-case');
        if (idx < activeIdx) {
            btn.classList.add('completed');
            if (iconEl) iconEl.textContent = '✓';
        } else if (idx === activeIdx) {
            btn.classList.add('active');
            if (iconEl) iconEl.textContent = '●';
        } else {
            btn.classList.add('locked-case');
            if (iconEl) iconEl.textContent = '🔒';
        }
    });
}

function resetSurveyModal() {
    surveyOpenedAt = 0;
    document.querySelectorAll('input[name="paas_effort"]').forEach(el => { el.checked = false; });
    document.querySelectorAll('input[name="clarity"]').forEach(el => { el.checked = false; });
    if (surveyQualitative) surveyQualitative.value = '';
    if (surveyQualitativeBox) surveyQualitativeBox.classList.toggle('hidden', !isFinalEpoch());
    if (surveyQualitative) surveyQualitative.required = isFinalEpoch();
}

function recordPhaseDuration(phaseNumber) {
    const duration = (activeNow() - phaseStartTime) / 1000;
    phaseDurations[phaseNumber] = (phaseDurations[phaseNumber] || 0) + duration;
    phaseStartTime = activeNow();
}

function loadScenarioEpoch(scenarioKey, epochIdx, resumeOpts = null) {
    draftId = resumeOpts?.draftId || window.crypto.randomUUID();
    revision = resumeOpts?.revision || 0;
    draftDirty = false;
    currentScenarioKey = scenarioKey;
    const scenObj = scenarios[scenarioKey];
    if (!scenObj) return;

    currentScenario = scenObj;
    currentEpochIndex = epochIdx;
    syncRibbonOrder();
    updateScenarioRibbonUI(scenarioKey);
    
    const availableEpochs = scenObj.epochs || [];
    const maxEpochs = availableEpochs.length || 3;
    const epochData = availableEpochs[epochIdx] || availableEpochs[0];
    
    currentEpoch = epochData.epoch || (epochIdx + 1);
    const scenIdx = scenarioOrder.indexOf(scenarioKey);
    globalEpochEl.textContent = `Vaka ${scenIdx + 1}/4 • Döngü ${currentEpoch}/${maxEpochs}`;

    currentPhase = 1;
    surveySubmitted = false;
    currentTransitionSec = 0;
    if (surveySaveStatus) surveySaveStatus.textContent = '';
    phaseDurations = { 1: 0, 2: 0, 3: 0, 4: 0 };
    phaseStartTime = activeNow();
    currentLearnerOutput = '';
    currentUpdatedRule = '';
    bpCurrentSolvedLayer = 4;
    tabSwitchCount = 0;
    hiddenTimeSec = 0;
    hiddenStartedAt = document.visibilityState === 'hidden' ? Date.now() : 0;
    epochAwaySec = 0;
    epochWallStartedAt = Date.now();
    backpropErrorCount = 0;
    backpropLog = [];
    dissonanceTimeSec = 0;
    bpLayerTimes = { 3: 0, 2: 0, 1: 0, 0: 0 };
    bpLayerStartTime = 0;
    
    updatePhaseUI(1);
    
    let subtitleBadge = epochData.subtitle ? `<div style="display:inline-block; font-size:0.75rem; font-weight:700; background:#e0e7ff; color:var(--academic-navy); padding:2px 8px; border-radius:4px; margin-bottom:10px;">VAKA ${scenIdx + 1} • DÖNGÜ ${currentEpoch} / ${maxEpochs}: ${epochData.subtitle}</div>` : '';
    scenarioPromptEl.innerHTML = subtitleBadge + epochData.promptHTML;
    
    studentForwardInput.value = '';
    currentPreConfidence = 1;
    confidenceRange.value = 1;
    confidenceValDisplay.textContent = '1 / 10 (Düşük Güven)';
    if (schemaNewInputEl) {
        schemaNewInputEl.value = '';
        schemaNewInputEl.disabled = false;
    }
    if (postConfidenceRange && postConfidenceValDisplay) {
        postConfidenceRange.value = 1;
        postConfidenceRange.disabled = false;
        postConfidenceValDisplay.textContent = '1 / 10 (Düşük Güven)';
    }
    resetSurveyModal();

    if (resumeOpts) {
        currentTransitionSec = resumeOpts.transitionSec || 0;
        pendingTransitionSec = resumeOpts.pendingTransitionSec || 0;
        const previousDurations = resumeOpts.phaseDurations || {};
        tabSwitchCount = resumeOpts.tabSwitchCount || 0;
        hiddenTimeSec = resumeOpts.hiddenTimeSec || 0;
        epochAwaySec = resumeOpts.epochAwaySec || 0;
        epochWallStartedAt = Date.now() - Math.max(0, resumeOpts.savedAt - (resumeOpts.epochWallStartedAt || resumeOpts.savedAt));
        currentPreConfidence = parseInt(resumeOpts.preConfidence) || 1;
        confidenceRange.value = currentPreConfidence;
        confidenceValDisplay.textContent = `${currentPreConfidence} / 10 (${getConfidenceDescription(currentPreConfidence)})`;
        // Faz 1 yanıtı gönderilmişse katılımcı doğru yanıtı görmüştür: Faz 1'e geri dönülmez,
        // gönderilen yanıt korunarak kalınan aşamadan devam edilir.
        const resumedPhase = resumeOpts.submittedAnswer ? (resumeOpts.phase || 1) : 1;
        if (resumedPhase === 1) {
            studentForwardInput.value = resumeOpts.learnerOutput || '';
            phaseDurations = { 1: previousDurations[1] || 0, 2: 0, 3: 0, 4: 0 };
        } else {
            phaseDurations = {
                1: previousDurations[1] || 0, 2: previousDurations[2] || 0,
                3: previousDurations[3] || 0, 4: previousDurations[4] || 0
            };
            currentLearnerOutput = resumeOpts.submittedAnswer;
            studentForwardInput.value = currentLearnerOutput;
            backpropErrorCount = resumeOpts.backpropErrorCount || 0;
            backpropLog = (Array.isArray(resumeOpts.backpropLog) ? resumeOpts.backpropLog.slice() : [])
                .concat(['RESUME_P' + resumedPhase]);
            dissonanceTimeSec = resumeOpts.dissonanceTimeSec || 0;
            showLossPhase();
            if (resumedPhase >= 3) {
                setupInteractiveBackprop(resumeOpts.solvedLayer);
                updatePhaseUI(3);
                bpLayerTimes = resumeOpts.bpLayerTimes || bpLayerTimes;
                bpLayerStartTime = activeNow() - (resumeOpts.layerElapsedMs || 0);
                const groups = [bpQ0Options, bpQ1Options, bpQ2Options, bpQ3Options];
                for (let n = 3; n >= 0 && n >= resumeOpts.solvedLayer; n--) {
                    groups[n].querySelectorAll('button').forEach(button => {
                        button.disabled = true;
                    });
                    onLayerSolved(n);
                }
            }
            if (resumedPhase >= 4) {
                showSchemaPhase();
                schemaNewInputEl.value = resumeOpts.updatedRule || '';
            }
        }
        surveySubmitted = !!resumeOpts.surveySubmitted;
        if (resumedPhase >= 4 && !surveySubmitted) {
            for (const input of formSurvey.querySelectorAll('input[type="radio"]')) {
                const value = input.name === 'paas_effort' ? resumeOpts.paasEffort : resumeOpts.epistemicClarity;
                input.checked = input.value === value;
            }
            surveyQualitative.value = resumeOpts.qualitativeFeedback || '';
            if (resumeOpts.postConfidence && postConfidenceRange) {
                postConfidenceRange.value = resumeOpts.postConfidence;
                postConfidenceRange.dispatchEvent(new Event('input'));
            }
        }
        if (resumedPhase === 4 && resumeOpts.ruleSaved && !surveySubmitted) {
            currentUpdatedRule = schemaNewInputEl.value.trim();
            schemaNewInputEl.disabled = true;
            if (postConfidenceRange) postConfidenceRange.disabled = true;
            btnUpdateWeight.classList.add('hidden');
            btnOpenSurvey.classList.remove('hidden');
            modalSurvey.classList.remove('hidden');
            surveyOpenedAt = activeNow() - (resumeOpts.surveyElapsedMs || 0);
        }
        phaseStartTime = activeNow() - ((resumeOpts.phaseElapsedSec || 0) * 1000);
        if (resumedPhase === 2) phase2StartTime = phaseStartTime;
    } else {
        // Yeni döngü: onam ekranı veya önceki döngünün bitişinden bu yana geçen etkin süre.
        currentTransitionSec = pendingTransitionSec;
        pendingTransitionSec = 0;
    }
    saveCheckpoint();
}

// V2: Her satır bir döngü, sütunlar c1, c2, c3. Noktalama sınırlarını aşma.
function rubricClauses(answer) {
    return String(answer).normalize('NFC').toLocaleLowerCase('tr-TR')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i')
        .split(/[.!?;\n]+|\b(?:ama|ancak|fakat|oysa)\b/)
        .map(part => part.replace(/[^a-z0-9%]+/g, ' ').trim()).filter(Boolean);
}

const generalization = /\b(?:(?:gereginden fazla|asiri|fazla|haksiz|yanlis|hatali|gereksiz|yersiz|temelsiz|uygunsuz) genelleme|genellen(?:eme|memeli|mesi (?:yanlis|hatali|dogru degil))|genelle(?:me\w* |mek |yebil\w* )?(?:yapilama|yapmama|yanlis|hatali|dogru degil|mumkun degil|sakincali|olmaz)|genelleyeme|genelleme (?:hatasi|yapmak (?:dogru degil|yanlis)|yapilmasi (?:hatali|yanlis)|yapmamak gerek|yapilmamali)|(?:herkes|tum|butun|evren)\w*.{0,38}(?:temsil\w* (?:etme|edeme|degil)|icin gecerli degil|uygulanama|mal edileme)|temsil (?:etme[zdy]|edeme)|genel bir (?:kural|formul) (?:cikarilama|olama))/;
const noCause = /\b(?:nedensel\w*|neden sonuc\w*|sebep sonuc\w*|(?:tek |asil )?(?:neden|sebep)\w*|tek basina|korelasyon\w*|iliski\w*).{0,48}\b(?:degil|olma(?:z|yabilir|digi|masi|mak)|anlamina gelme|kanitlama|gosterme|kurulama|aciklama|cikarilama|soyleneme|diyeme|yetersiz|garanti etme|gelme[zdy]|ifade etme|ispatlama|kesinlesme|yok|yanlis|hatali)|\b(?:nedensellik|neden sonuc) (?:kurmak|cikarmak) (?:dogru degil|hatali)/;
const confound = /\b(?:(?:ucuncu|baska|diger|gizli|karistirici|dis) (?:bir )?(?:degisken|faktor|etken|neden|unsur)|karistirici etki)/;
const alternative = /\b(?:motivasyon|motive|caliskan|azim|deneyim|tecrube|hirs|yetenek|stres|kaygi|uyku|calisma suresi)\w*.{0,45}\b(?:etkile|olabilir|etken|faktor|aciklayabilir|rol oyn|belirleyebilir|kaynaklanabilir|farkli)/;
const compulsory = /\b(?:zorunlu\w*|herkes\w*|mecbur\w*|zorla\w*).{0,64}\b(?:vermeye|cikma|olmaya|olmaz|garanti etme|garanti degil|saglama|saglamaya|artirma|farkli|bekleneme|degisebilir|yaramaya|elde edileme)/;
const bias = /\b(?:(?:ornekle[mn]\w*|secilim|secim|katilim|gonulluluk) (?:yanlili|tarafli|yanli\b)|(?:yanli|tarafli|temsili olmayan) (?:bir )?ornekle[mn]|ozel (?:bir )?grup)/;
const leading = /\b(?:yonlendirici|yonlendir(?:ir|iyor|en|di|me var)|tarafli soru|soru\w* (?:yanli\b|tarafli|notr degil)|ovucu ifadel|(?:cevab|yanit)\w* etkile|telkin edici)/;
const objective = /\b(?:gozlem|performans|sinav|nesnel|objektif|on son|on test|test|olcum)\w*.{0,45}(?:gerek|yapilmali|olculmeli|kullanilmali|degerlendirilmeli|ihtiyac|yok|eksik)/;
const difference = /\b(?:memnuniyet|begeni|begenmek|begenme|algi|hoslanma|tatmin)\w*.{0,52}(?:ogren|basari|beceri|performans|liderlik|yeterlik)\w*.{0,40}(?:degil|gelme|olcme|kanitlama|gosterme|farkli|ayri|esitlene|yansitma)|\b(?:ogrenme|beceri)\w*.{0,32}(?:memnuniyet|begeni)\w*.{0,24}(?:olculeme|farkli|degil)/;
const survivors = /\b(?:(?:hayatta kalma|sag kalma|sagkalim|hayatta kalan|secilim|secim|orneklem)\w* (?:yanlili|yanilgi|hatasi|sapma)|survivorship bias|survivor bias|yanli (?:bir )?orneklem sec)/;
const successful = /\b(?:sadece|yalnizca|yalniz|sirf|tek basina) (?:\w+ ){0,3}(?:basarili|basaran|mezun|bitiren|tamamlayan|kazanan)\w*/;
const missingGroup = /\b(?:basarisiz|tukenen|hastalanan|birakan|terk eden|iflas eden|batan|elenen|ayrilan|istifa eden|giden)\w*.{0,52}(?:gorulm|gorem|goruleme|gorunm|yok say|yok\b|dahil edilme|disari|dislan|eksik|unut|alinma|goz ardi|gozardi|incelenme|katilma|hesaba katilma|sorulma|ihmal|atlan|bilinm|bakilma|dikkate alinma)|\b(?:goz ardi edilen|dislanan|gorunmeyen|unutulan) (?:grup|basarisiz|birakan|ayrilan)/;
const formula = /\b(?:formul|kural|recete|garanti)\w*.{0,25}(?:degil|olama|sayilama|cikarilama|verme|edileme|yok)|\b(?:basariyi|basari) garanti etme/;

const misleadingZero = /(?:\b(?:sonuc|oran|sifir|tukenmislik)\w*|% ?0|yuzde 0).{0,45}(?:yaniltici|gercegi yansitma|guvenilir degil|gecersiz|dogru degil|soyleneme|anlamina gelme|olama|deneme|gercek degil|hatali)/;
const rubricV2 = {
    correlation: [
        [[noCause], [confound, alternative], [/\b(?:ters (?:yon|nedensel|iliski)|tam tersi|not\w* dusuk\w*.{0,42}(?:yonel|kullan)|kisitla\w*.{0,40}(?:dayanama|yetme|dogru degil|yetersiz|cozum degil|gecersiz|yanlis|alinama))/]],
        [[noCause], [confound, alternative], [/\b(?:uykusuzluk|sabahlat|sabahla|zorunlu|yorgunluk)\w*.{0,55}(?:zarar|olumsuz|dusur|azalt|yorabilir|ters tep|kotulestir)/]],
        [[confound, alternative], [noCause], [compulsory]]
    ],
    sampling: [
        [[bias, /\b(?:sadece|yalnizca) linkedin|linkedin\w*.{0,48}(?:temsil\w* degil|temsil etme|disla|tarafli|yanli\b)|kullanmayan\w*.{0,25}disar/], [generalization], [/\b(?:buyuk|buyukluk|sayi|fazla|1000|bin kisi|cok kisi|artir)\w*.{0,60}(?:duzeltme|giderme|kaldirma|yetme|yeterli degil|genelleme yapilama|genelleneme|engelleme|cozme|azaltma)/]],
        [[bias, /\b(?:sadece|yalnizca) (?:hasta|klinig|sikayet)|(?:hasta|sikayet|klinig)\w*.{0,40}(?:secil|ozel|sinirli|yanli\b)/], [generalization], [/\b(?:kontrol|karsilastirma|plasebo)\w*.{0,35}(?:yok|eksik|olm|bulunma|gerek|yapilma|kurulma)/]],
        [[bias, /\b(?:gonullu|istekli|hevesli|ilgili|aile destegi)\w*.{0,32}(?:olabilir|yuksek|secil|katil|farkli)|(?:sadece|yalnizca) gonullu/], [generalization], [compulsory]]
    ],
    question_bias: [
        [[leading], [difference], [objective, /\b(?:kanit\w* (?:yetersiz|yeterli degil|yok)|kanitlama|ogrenme\w* olcme|sonuc cikarilama)/]],
        [[leading], [difference], [objective]],
        [[leading, /\b(?:sahte|yanlis|yapay) ikilem|korkut|iki secenege zorla/], [generalization, /\b(?:saatlerce|onay|izin)\w*.{0,48}(?:anlamina gelme|cikarilama|gosterme|sayilama|degil|deneme)/], [/\b(?:soru|anket|olcum|tasarim|secenek)\w*.{0,38}(?:gecersiz|hatali|bilimsel degil|tarafli|yanli\b|notr degil|yaniltici|guvenilir degil|eksik)|tek iyi secenek/]]
    ],
    survivorship: [
        [[successful, missingGroup], [survivors], [generalization, formula]],
        [[missingGroup, /\b(?:iflas eden|basarisiz olan|batan)\w*.{0,28}(?:daha fazla|daha cok|olabilir)/], [successful, survivors], [generalization, formula, noCause]],
        [[missingGroup, /\b(?:ayrilmis|istifa etmis|birakmis) olabilir/], [survivors, /\b(?:sadece|yalnizca) (?:\w+ ){0,3}(?:kalan|calisan|devam eden)/], [misleadingZero]]
    ]
};

function matchesCriterion(clauses, patterns) {
    return clauses.some(clause => patterns.some(pattern => {
        const match = pattern.exec(clause);
        if (!match) return false;
        const tail = clause.slice(match.index + match[0].length);
        return !/^\w* (?:degil|yok|bulunma|soz konusu degil|yapilmamis|yapilmadi|olmadig|olamaz|olmam|mevcut degil)/.test(tail)
            && !/^(?:yonlendirici|asiri genelleme|hayatta kalma yanliligi|secilim yanliligi|sahte ikilem)\w* (?:bir \w+ )?(?:yok|degil|soz konusu degil)/.test(match[0] + tail);
    }));
}

function normalizeTurkishForMatch(text) {
    return String(text || '')
        .toLocaleLowerCase('tr-TR')
        .replace(/[’‘'""“”.,;:()!?/\\-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function evaluateRubricLoss(userText, criteriaList, rules = null) {
    if (!criteriaList || criteriaList.length === 0) {
        return { loss: 8.5, accuracy: 0.15, details: [] };
    }

    const clauses = rules ? rubricClauses(userText) : null;
    const lowerText = normalizeTurkishForMatch(userText);
    let totalScore = 0;
    let details = [];

    criteriaList.forEach((crit, i) => {
        let matched = false;
        if (rules) matched = matchesCriterion(clauses, rules[i]);
        else if (crit.keywords && crit.keywords.length > 0) {
            matched = crit.keywords.some(kw => lowerText.includes(normalizeTurkishForMatch(kw)));
        }
        
        const earnedScore = matched ? crit.weight : 0;
        totalScore += earnedScore;

        details.push({
            id: crit.id,
            name: crit.name,
            weight: crit.weight,
            matched: matched,
            earned: earnedScore
        });
    });

    const accuracy = Math.min(1, totalScore);
    let calculatedLoss = 10 * (1 - accuracy);
    calculatedLoss = Math.max(0.5, Math.min(9.5, calculatedLoss)).toFixed(1);

    return {
        loss: parseFloat(calculatedLoss),
        accuracy: accuracy,
        details: details
    };
}

// -----------------------------------------------------------------------------
// Interactive Backpropagation Setup & Diagnostic Logic
// -----------------------------------------------------------------------------
function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function setupInteractiveBackprop(solvedLayer = 4) {
    const epochData = currentScenario.epochs[currentEpochIndex] || currentScenario.epochs[0];
    const steps = epochData.backpropSteps;
    if (!steps) return;

    bpCurrentSolvedLayer = solvedLayer;
    bpLayerTimes = { 3: 0, 2: 0, 1: 0, 0: 0 };
    bpLayerStartTime = activeNow();
    bpSuccessBanner.classList.add('hidden');
    btnBackpropProceed.disabled = true;
    btnBackpropProceed.classList.add('disabled-btn');
    btnBackpropProceed.textContent = "Tüm Katmanları Teşhis Ediniz ➔";

    const shuffledSteps = {
        q3: steps.q3 ? { ...steps.q3, options: shuffleArray(steps.q3.options) } : null,
        q2: steps.q2 ? { ...steps.q2, options: shuffleArray(steps.q2.options) } : null,
        q1: steps.q1 ? { ...steps.q1, options: shuffleArray(steps.q1.options) } : null,
        q0: steps.q0 ? { ...steps.q0, options: shuffleArray(steps.q0.options) } : null
    };

    // Prevent all 4 layers from landing on option A (index 0) simultaneously
    const keys = ['q3', 'q2', 'q1', 'q0'];
    const allZero = keys.every(k => shuffledSteps[k] && shuffledSteps[k].options[0]?.correct === true);
    if (allZero) {
        const flipKey = keys[Math.floor(Math.random() * keys.length)];
        const opts = shuffledSteps[flipKey].options;
        if (opts.length > 1) {
            [opts[0], opts[1]] = [opts[1], opts[0]];
        }
    }

    // Setup Layer 3
    setupLayerStep(3, bpStep3, bpQ3Text, bpQ3Options, shuffledSteps.q3);
    // Setup Layer 2 (locked)
    setupLayerStep(2, bpStep2, bpQ2Text, bpQ2Options, shuffledSteps.q2);
    // Setup Layer 1 (locked)
    setupLayerStep(1, bpStep1, bpQ1Text, bpQ1Options, shuffledSteps.q1);
    // Setup Layer 0 (locked)
    setupLayerStep(0, bpStep0, bpQ0Text, bpQ0Options, shuffledSteps.q0);

    // Initial state: Layer 3 is active, others locked
    setStepState(bpStep3, 'active');
    setStepState(bpStep2, 'locked');
    setStepState(bpStep1, 'locked');
    setStepState(bpStep0, 'locked');
}

function setupLayerStep(layerNum, stepCardEl, qTextEl, qOptionsEl, stepData) {
    if (!stepData) return;
    qTextEl.textContent = stepData.question;
    qOptionsEl.innerHTML = '';

    stepData.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bp-option-btn';
        if (opt.correct && layerNum >= bpCurrentSolvedLayer) btn.classList.add('opt-correct');
        btn.innerHTML = `<span style="font-family:'JetBrains Mono',monospace; font-weight:700;">[${String.fromCharCode(65 + idx)}]</span> ${opt.text}`;
        
        btn.addEventListener('click', () => {
            if (opt.correct) {
                bpLayerTimes[layerNum] = parseFloat(((activeNow() - bpLayerStartTime) / 1000).toFixed(1));
                bpLayerStartTime = activeNow();
                backpropLog.push('L' + layerNum + '_correct');
                btn.classList.remove('opt-wrong');
                btn.classList.add('opt-correct');
                // Disable all buttons in this layer
                qOptionsEl.querySelectorAll('.bp-option-btn').forEach(b => b.disabled = true);
                onLayerSolved(layerNum);
            } else {
                backpropLog.push('L' + layerNum + '_wrong');
                backpropErrorCount++;
                btn.classList.add('opt-wrong');
                alert(`⚠️ Metodolojik İtiraz:\n\n${opt.feedback}\n\nLütfen tekrar düşününüz.`);
            }
        });
        btn.addEventListener('click', () => saveCheckpoint());
        qOptionsEl.appendChild(btn);
    });
}

function setStepState(cardEl, state) {
    cardEl.classList.remove('active-step', 'completed-step', 'locked');
    if (state === 'active') {
        cardEl.classList.add('active-step');
    } else if (state === 'completed') {
        cardEl.classList.add('completed-step');
    } else if (state === 'locked') {
        cardEl.classList.add('locked');
    }
}

function onLayerSolved(layerNum) {
    bpCurrentSolvedLayer = layerNum;
    if (layerNum === 3) {
        setStepState(bpStep3, 'completed');
        setStepState(bpStep2, 'active');
        bpStep2.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (layerNum === 2) {
        setStepState(bpStep2, 'completed');
        setStepState(bpStep1, 'active');
        bpStep1.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (layerNum === 1) {
        setStepState(bpStep1, 'completed');
        setStepState(bpStep0, 'active');
        bpStep0.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (layerNum === 0) {
        setStepState(bpStep0, 'completed');
        bpSuccessBanner.classList.remove('hidden');
        btnBackpropProceed.disabled = false;
        btnBackpropProceed.classList.remove('disabled-btn');
        btnBackpropProceed.textContent = "Kök Yanılgıyı Teşhis Ettim ➔ İlkeyi Güncelle";
        bpSuccessBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// Faz 2 ekranı: Faz 1 yanıtının rubrik puanlaması ve kayıp/MCE gösterimi.
function showLossPhase() {
    const epochData = currentScenario.epochs[currentEpochIndex] || currentScenario.epochs[0];
    lossUserOutputEl.textContent = currentLearnerOutput;
    lossGroundTruthEl.textContent = epochData.groundTruth;
    
    const rules = rubricVersion === 2 ? rubricV2[currentScenarioKey][currentEpochIndex] : null;
    const evalResult = evaluateRubricLoss(currentLearnerOutput, epochData.rubricCriteria, rules);
    currentDynamicLoss = evalResult.loss;
    
    rubricTableBody.innerHTML = '';
    evalResult.details.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${item.id}</code></td>
            <td><strong>${item.name}</strong></td>
            <td>${(item.weight * 100).toFixed(0)}%</td>
            <td>
                <span class="rubric-status-badge ${item.matched ? 'rubric-matched' : 'rubric-missing'}">
                    ${item.matched ? '✓ Eşleşti' : 'Eşleşmedi'}
                </span>
            </td>
            <td><strong>${(item.earned * 10).toFixed(1)} / ${(item.weight * 10).toFixed(1)}</strong></td>
        `;
        rubricTableBody.appendChild(tr);
    });

    rubricTotalAcc.textContent = `Rubrik uyumu: %${(evalResult.accuracy * 100).toFixed(0)} | Kayıp: ${currentDynamicLoss}/10`;

    const accuracyEquivalent = (evalResult.accuracy * 10).toFixed(1);
    currentMCE = Math.abs(currentPreConfidence - accuracyEquivalent).toFixed(1);
    
    dispPreConfidence.textContent = `${currentPreConfidence} / 10`;
    dispActualLoss.textContent = `${currentDynamicLoss} / 10`;
    
    let mceTag = 'Dengeli';
    if (currentPreConfidence > parseFloat(accuracyEquivalent) + 2) mceTag = 'Aşırı Özgüven Sapması';
    else if (currentPreConfidence < parseFloat(accuracyEquivalent) - 2) mceTag = 'Aşırı Çekingenlik';
    dispMceScore.textContent = `${currentMCE} (${mceTag})`;
    
    phase2StartTime = activeNow();
    updatePhaseUI(2);
}

// Faz 4 ekranı: eski yanılgının gösterilmesi ve yeni ilke alanının hazırlanması.
function showSchemaPhase() {
    const epochData = currentScenario.epochs[currentEpochIndex] || currentScenario.epochs[0];
    schemaOldTextEl.textContent = epochData.oldSchema;
    schemaNewInputEl.value = '';
    schemaNewInputEl.disabled = false;
    if (postConfidenceRange && postConfidenceValDisplay) {
        postConfidenceRange.value = 1;
        postConfidenceRange.disabled = false;
        postConfidenceValDisplay.textContent = '1 / 10 (Düşük Güven)';
    }
    epochSuccessCard.classList.add('hidden');
    btnNextEpoch.classList.add('hidden');
    btnOpenSurvey.classList.add('hidden');
    btnUpdateWeight.classList.remove('hidden');
    if (surveySaveStatus) surveySaveStatus.textContent = '';
    updatePhaseUI(4);
}

function bindAllEvents() {
    for (const format of ['refresh','csv','json']) {
        document.getElementById('break-' + format).addEventListener('click', () => showBreakReport(format));
    }
    document.querySelectorAll('[data-pause-study]').forEach(btn => btn.addEventListener('click', pauseStudy));
    for (const field of [studentForwardInput, schemaNewInputEl, confidenceRange, postConfidenceRange, formSurvey]) {
        field?.addEventListener('input', scheduleDraft);
    }
    formSurvey.addEventListener('change', () => saveCheckpoint());
    window.addEventListener('pagehide', () => saveCheckpoint(true));
    setInterval(() => { if (draftDirty && !surveySubmitted) saveCheckpoint(); }, 30000);
    // 1. Consent Form Submission & Decline
    const startButton = formConsent.querySelector('[type="submit"]');
    const codeMessage = document.getElementById('participant-code-message');
    let pendingStart = null;
    inputPartId.addEventListener('input', () => { codeMessage.textContent = ''; });
    formConsent.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (resumeState || sessionActive || startButton.disabled) return;
        const code = inputPartId.value.trim().toUpperCase();
        inputPartId.value = code;
        if (!code || code.length > 128) {
            codeMessage.textContent = 'Lütfen geçerli bir katılımcı kodu girin.';
            inputPartId.focus();
            return;
        }
        const order = buildBalancedOrder(code);
        const first = scenarios[order[0]];
        // Yanıt kaybolduğunda aynı isteği tekrar göndermek ikinci oturum oluşturmaz.
        if (pendingStart?.participantId !== code) {
            pendingStart = { id: crypto.randomUUID(), participantId: code, attemptId: generateAttemptId(),
                scenarioId: first.id, epoch: first.epochs[0].epoch || 1, phase: 1, startedAt: Date.now() };
        }
        const startedAtActive = activeNow();
        const controls = Array.from(formConsent.elements).filter(el => !el.disabled);
        controls.forEach(el => { el.disabled = true; });
        codeMessage.textContent = 'Katılımcı kodu kontrol ediliyor…';
        const result = await callRpc('start_study', { p: pendingStart }, 15000);
        controls.forEach(el => { el.disabled = false; });
        if (!result.ok || result.data?.status !== 'started') {
            codeMessage.textContent = result.data?.status === 'used'
                ? 'Bu kod daha önce kullanıldı. Kayıtlı oturumunuza aynı tarayıcıda “Kaldığım Yerden Devam Et” ile dönebilirsiniz. Yeni çalışma için kullanılmamış bir kod gerekir.'
                : 'Kod doğrulanamadı. Bağlantınızı kontrol edip tekrar deneyin. Sorun sürerse araştırmacıya ulaşın.';
            inputPartId.focus();
            inputPartId.select();
            return;
        }
        codeMessage.textContent = '';
        participant.id = code;
        participant.level = inputEduLevel.value;
        participant.department = inputDepartment.value.trim();
        participant.experience = inputPriorExp.value;
        scenarioOrder = order;
        rubricVersion = 2;
        attemptId = pendingStart.attemptId;
        pendingStart = null;
        sessionActive = true;
        markInteraction(true);
        resumeBanner.classList.add('hidden');
        pendingTransitionSec = Math.max(0, (startedAtActive - transitionStartedAtActive) / 1000);
        loadScenarioEpoch(scenarioOrder[0], 0);
        switchView('study');
    });

    const consentCardMain = document.getElementById('consent-card-main');
    const consentCardDeclined = document.getElementById('consent-card-declined');
    const btnDeclineConsent = document.getElementById('btn-decline-consent');
    const btnReturnConsent = document.getElementById('btn-return-consent');

    if (btnDeclineConsent) {
        btnDeclineConsent.addEventListener('click', () => {
            if (consentCardMain && consentCardDeclined) {
                consentCardMain.classList.add('hidden');
                consentCardDeclined.classList.remove('hidden');
            }
            try { window.close(); } catch (err) {}
        });
    }

    if (btnReturnConsent) {
        btnReturnConsent.addEventListener('click', () => {
            if (consentCardMain && consentCardDeclined) {
                consentCardDeclined.classList.add('hidden');
                consentCardMain.classList.remove('hidden');
            }
        });
    }

    // 2. Araştırmacı girişi: onam ekranındaki görünür düğme, Alt+Shift+A veya ?researcher=1
    // ile açılır; şifre yine sunucudaki RESEARCHER_PASSWORD ile zorunlu olarak doğrulanır.
    const openLoginFrom = (sourceView) => {
        returnViewAfterResearcher = sourceView;
        modalLogin.classList.remove('hidden');
        inputAdminPass.value = '';
        inputAdminPass.focus();
    };
    const openResearcherAccess = () => {
        const source = !viewStudy.classList.contains('hidden') ? 'study'
            : (viewCompleted && !viewCompleted.classList.contains('hidden')) ? 'completed'
            : 'consent';
        openLoginFrom(source);
    };
    document.addEventListener('keydown', (e) => {
        if (e.altKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
            e.preventDefault();
            openResearcherAccess();
        }
    });
    document.querySelectorAll('.js-open-researcher').forEach((btn) => {
        btn.addEventListener('click', openResearcherAccess);
    });
    if (new URLSearchParams(window.location.search).get('researcher') === '1') {
        openResearcherAccess();
    }

    document.getElementById('btn-cancel-login').addEventListener('click', () => {
        modalLogin.classList.add('hidden');
    });

    // 3. Authenticate Researcher Login (şifre veri tabanındaki bcrypt özetiyle doğrulanır)
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pass = inputAdminPass.value.trim();
        try {
            const result = await adminRpc('admin_login', pass);
            if (!result.ok) throw new Error(result.error || 'Giriş başarısız.');
            researcherPassword = pass;
            sessionStorage.setItem('researcher_pass', researcherPassword);
            inputAdminPass.value = '';
            modalLogin.classList.add('hidden');
            try {
                const url = new URL(window.location.href);
                if (url.searchParams.has('researcher')) {
                    url.searchParams.delete('researcher');
                    history.replaceState({}, '', url);
                }
            } catch (err) {}
            switchView('researcher');
        } catch (err) {
            alert('❌ ' + err.message);
            inputAdminPass.value = '';
            inputAdminPass.focus();
        }
    });

    document.getElementById('btn-close-researcher-panel').addEventListener('click', () => {
        switchView(returnViewAfterResearcher || 'consent');
    });

    // 4. Confidence Sliders
    confidenceRange.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        currentPreConfidence = val;
        confidenceValDisplay.textContent = `${val} / 10 (${getConfidenceDescription(val)})`;
    });

    if (postConfidenceRange && postConfidenceValDisplay) {
        postConfidenceRange.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            postConfidenceValDisplay.textContent = `${val} / 10 (${getConfidenceDescription(val)})`;
        });
    }

    // 5. Sequential Case Progression (No manual jumping between scenarios)
    // Ribbon items act purely as progress indicators.

    // 6. Phase 1 -> Phase 2 (Forward Submission)
    document.getElementById('btn-forward-submit').addEventListener('click', () => {
        const rawAnswer = studentForwardInput.value.trim();
        if (!validateAcademicText(rawAnswer, 'İlk yanıtınız', getCopySources(false))) {
            studentForwardInput.focus();
            return;
        }

        recordPhaseDuration(1);
        currentLearnerOutput = rawAnswer;
        currentPreConfidence = parseInt(confidenceRange.value) || 1;
        showLossPhase();
        saveCheckpoint();
    });

    // 7. Phase 2 -> Phase 3 (Initiates Interactive Backprop)
    document.getElementById('btn-loss-proceed').addEventListener('click', () => {
        recordPhaseDuration(2);
        setupInteractiveBackprop();
        dissonanceTimeSec = (activeNow() - phase2StartTime) / 1000;
        updatePhaseUI(3);
        saveCheckpoint();
    });

    // 8. Phase 3 -> Phase 4
    btnBackpropProceed.addEventListener('click', () => {
        recordPhaseDuration(3);
        showSchemaPhase();
        saveCheckpoint();
    });
    // 9. Phase 4: Save Weight Update
    btnUpdateWeight.addEventListener('click', () => {
        const typedRule = schemaNewInputEl.value.trim();
        if (!validateAcademicText(typedRule, 'Güncellediğiniz metodolojik ilke', getCopySources(true), true)) {
            schemaNewInputEl.focus();
            return;
        }

        recordPhaseDuration(4);
        currentUpdatedRule = typedRule;
        saveCheckpoint();

        // Lock Phase 4 inputs so participant cannot alter them after saving
        schemaNewInputEl.disabled = true;
        if (postConfidenceRange) postConfidenceRange.disabled = true;
        
        epochSuccessCard.classList.remove('hidden');
        btnUpdateWeight.classList.add('hidden');
        btnOpenSurvey.classList.remove('hidden');
        /* btnNextEpoch shown after survey */

        const maxEpochs = currentScenario.epochs.length;
        const currentScenIdx = scenarioOrder.indexOf(currentScenarioKey);
        const hasNextScenario = currentScenIdx + 1 < scenarioOrder.length;

        if (currentEpochIndex + 1 < maxEpochs) {
            epochSuccessTitle.textContent = `✓ Döngü ${currentEpoch} Başarıyla Tamamlandı!`;
            epochSuccessDesc.textContent = `Zihninizdeki epistemik kural başarıyla güncellendi. Şimdi anketi doldurarak bir sonraki derinleştirme döngüsüne (Vaka ${currentScenIdx + 1} – Döngü ${currentEpoch + 1}/${maxEpochs}) geçebilirsiniz.`;
            btnNextEpoch.textContent = `Sonraki Derinleştirme Döngüsüne Geç (Vaka ${currentScenIdx + 1} – Döngü ${currentEpoch + 1}/${maxEpochs}) ➔`;
        } else if (hasNextScenario) {
            epochSuccessTitle.textContent = `✓ Vaka ${currentScenIdx + 1} (${maxEpochs}/${maxEpochs} Döngü) Tamamlandı!`;
            epochSuccessDesc.textContent = `"${currentScenario.topic}" konusundaki tüm döngüleri başarıyla tamamladınız. Anketi doldurduktan sonra otomatik olarak Vaka ${currentScenIdx + 2}'ye geçeceksiniz.`;
            btnNextEpoch.textContent = `Sonraki Vakaya Geç (Vaka ${currentScenIdx + 2} / ${scenarioOrder.length}) ➔`;
        } else {
            epochSuccessTitle.textContent = `🏆 Tebrikler! Tüm Vakalar ve Döngüler Tamamlandı!`;
            epochSuccessDesc.textContent = `Araştırmadaki 4 vakanın tamamını başarıyla bitirdiniz. Anketi doldurduktan sonra çalışma özetinizi görüntüleyebilirsiniz.`;
            btnNextEpoch.textContent = `Araştırmayı Tamamla ve Özeti Görüntüle ➔`;
        }
        
        setTimeout(() => {
            if (!sessionActive || surveySubmitted || !currentUpdatedRule) return;
            modalSurvey.classList.remove('hidden');
            if (!surveyOpenedAt) surveyOpenedAt = activeNow();
        }, 400);
    });

    btnOpenSurvey.addEventListener('click', () => {
        modalSurvey.classList.remove('hidden');
        if (!surveyOpenedAt) surveyOpenedAt = activeNow();
    });

    // 10. Paas Survey Form Submit (4 denemeli sunucu kaydı + yerel yedek kuyruğu)
    formSurvey.addEventListener('submit', async (e) => {
        e.preventDefault();
        // Sunucu yanıtı beklenirken yapılan tekrar tıklamalar yeni kayıt oluşturmaz.
        if (surveySubmitting || surveySubmitted) return;
        const paasChecked = document.querySelector('input[name="paas_effort"]:checked');
        const clarityChecked = document.querySelector('input[name="clarity"]:checked');
        const needsQualitative = isFinalEpoch();
        const qualText = surveyQualitative.value.trim();

        if (!paasChecked) {
            alert('Lütfen 1. soruda harcadığınız zihinsel çaba düzeyini seçiniz.');
            return;
        }
        if (!clarityChecked) {
            alert('Lütfen 2. soruda epistemik kök neden farkındalığı düzeyini seçiniz.');
            return;
        }
        if (needsQualitative && !validateAcademicText(qualText, '3. sorudaki görüşünüz', getCopySources(true), true)) {
            surveyQualitative.focus();
            return;
        }

        saveCheckpoint(true);
        surveySubmitting = true;
        const surveySubmitBtn = formSurvey.querySelector('button[type="submit"]');
        const surveySubmitLabel = surveySubmitBtn ? surveySubmitBtn.textContent : '';
        if (surveySubmitBtn) {
            surveySubmitBtn.disabled = true;
            surveySubmitBtn.textContent = 'Kaydediliyor, lütfen bekleyiniz...';
        }
        try {

            const paasEffort = parseInt(paasChecked.value);
            const epistemicClarity = parseInt(clarityChecked.value);

            const totalDurationSec = parseFloat((
                phaseDurations[1] + phaseDurations[2] + phaseDurations[3] + phaseDurations[4]
            ).toFixed(1));

            // Katılımcı + deneme + vaka + döngü başına tek kimlik: yeniden gönderimler sunucuda tekilleştirilir.
            const clientRecordId = `${participant.id}:${attemptId}:${currentScenarioKey}:${currentEpoch}`;
            const logEntry = {
                clientRecordId,
                participantId: participant.id,
                educationLevel: participant.level,
                priorExperience: participant.experience,
                department: participant.department,
                scenarioId: currentScenario.id,
                topic: `Vaka ${scenarioOrder.indexOf(currentScenarioKey) + 1} – Döngü ${currentEpoch}/${currentScenario.epochs.length}: ${currentScenario.topic}`,
                epoch: currentEpoch,
                timePhase1: parseFloat(phaseDurations[1].toFixed(1)),
                timePhase2: parseFloat(phaseDurations[2].toFixed(1)),
                timePhase3: parseFloat(phaseDurations[3].toFixed(1)),
                timePhase4: parseFloat(phaseDurations[4].toFixed(1)),
                totalTimeSec: totalDurationSec,
                transitionTimeSec: parseFloat((currentTransitionSec || 0).toFixed(1)),
                preConfidence: parseFloat(currentPreConfidence),
                lossScore: parseFloat(currentDynamicLoss),
                mceScore: parseFloat(currentMCE),
                paasEffort: paasEffort,
                epistemicClarity: epistemicClarity,
                learnerOutput: currentLearnerOutput,
                rootLayer: "Katman 0: Kök Epistemik Ön Kabul (w₀)",
                updatedRule: currentUpdatedRule,
                qualitativeFeedback: needsQualitative ? qualText : '',
                timestamp: new Date().toISOString(),
                postConfidence: parseFloat(postConfidenceRange.value || 1),
                dissonanceTimeSec: dissonanceTimeSec,
                backpropErrors: backpropErrorCount,
                backpropLog: JSON.stringify(['RUBRIC_V' + rubricVersion, ...backpropLog]),
                bpTimeL3: bpLayerTimes[3],
                bpTimeL2: bpLayerTimes[2],
                bpTimeL1: bpLayerTimes[1],
                bpTimeL0: bpLayerTimes[0],
                surveyDurationSec: surveyOpenedAt ? parseFloat(((activeNow() - surveyOpenedAt) / 1000).toFixed(1)) : 0,
                tabSwitches: tabSwitchCount,
                hiddenTimeSec: parseFloat(hiddenTimeSec.toFixed(1)),
                awayTimeSec: parseFloat(currentEpochAwaySec().toFixed(1)),
                wallTimeSec: parseFloat(((Date.now() - epochWallStartedAt) / 1000).toFixed(1)),
                deviceType: deviceType,
                scenarioOrder: scenarioOrder.join(',')
            };

            // 1. Yerel önbellek (her koşulda; aynı vaka/döngü kaydı iki kez eklenmez)
            const currentKey = logicalRecordKey(logEntry);
            sessionLogs = dedupeRecords(
                [logEntry].concat(sessionLogs.filter(item => logicalRecordKey(item) !== currentKey))
            );
            try {
                const existing = JSON.parse(localStorage.getItem('research_local_sessions') || '[]')
                    .filter(item => item && logicalRecordKey(item) !== currentKey);
                existing.unshift(logEntry);
                localStorage.setItem('research_local_sessions', JSON.stringify(dedupeRecords(existing)));
            } catch(err) {}

            // 2. Veri tabanı kaydı — 4 deneme; başarısızsa yerel yedek kuyruğuna alınır.
            surveyCompletedAtActive = activeNow();
            const result = await postSessionWithRetry(logEntry);
            if (!result.ok) {
                try {
                    const queued = dedupeRecords(getPendingSessions());
                    const exists = queued.some(item => logicalRecordKey(item) === logicalRecordKey(logEntry));
                    if (!exists) {
                        queued.push(logEntry);
                        localStorage.setItem(PENDING_KEY, JSON.stringify(queued));
                    }
                } catch (err) {
                    console.error('Yedek kuyruğa yazılamadı:', err);
                }
            }
            surveySubmitted = true;
            saveCheckpoint();

            resetSurveyModal();
            modalSurvey.classList.add('hidden');
            btnOpenSurvey.classList.add('hidden');
            btnNextEpoch.classList.remove('hidden');

            if (result.ok) {
                if (result.data && result.data.deduplicated) {
                    if (surveySaveStatus) {
                        surveySaveStatus.textContent = '✓ Bu döngü kaydı veri tabanında zaten mevcut; mükerrer kayıt oluşturulmadı.';
                    }
                } else {
                    if (surveySaveStatus) {
                        surveySaveStatus.textContent = '✓ Bu döngü veri tabanına kalıcı olarak kaydedildi.';
                    }
                }
            } else {
                if (surveySaveStatus) {
                    surveySaveStatus.textContent = '⚠ Bu döngü şu anda sunucuya iletilemedi; kayıt bu tarayıcıda yedeklendi ve otomatik gönderilecek.';
                }
                alert(`⚠ Kayıt şu anda sunucuya iletilemedi (${result.error || 'bağlantı hatası'}). Veriniz bu tarayıcıda yedeklendi; bağlantı geldiğinde otomatik gönderilecek. Lütfen sayfayı kapatmayınız.`);
            }
        } finally {
            surveySubmitting = false;
            if (surveySubmitBtn) {
                surveySubmitBtn.disabled = false;
                surveySubmitBtn.textContent = surveySubmitLabel;
            }
        }
    });

    // 11. Next Epoch / Next Scenario / Completion Flow
    btnNextEpoch.addEventListener('click', advanceToNext);

    // 12. Export and Reset Actions
    document.getElementById('btn-export-csv-top').addEventListener('click', exportToCSV);
    document.getElementById('btn-export-json-top').addEventListener('click', exportToJSON);
    document.getElementById('btn-clear-all-data').addEventListener('click', async () => {
        if (confirm("UYARI: Buluttaki ve yereldeki TÜM veriler silinecek! İşleme devam edilsin mi?")) {
            const pass = prompt("Tüm veritabanını KALICI OLARAK silmek için araştırmacı şifrenizi giriniz:");
            if (!pass) return;
            try {
                // Girilen şifre veri tabanında ayrıca doğrulanır.
                const result = await callRpc('admin_clear_data', { p_password: pass });
                if (result.ok) {
                    sessionLogs = [];
                    localStorage.removeItem('research_local_sessions');
                    localStorage.removeItem(PENDING_KEY);
                    retryBreaks(true);
                    await updateResearcherDashboard();
                    alert(`Tüm veriler başarıyla silindi (${result.data && result.data.deleted != null ? result.data.deleted : 0} kayıt).`);
                } else {
                    alert("Hata: " + (result.error || "Yetki veya bağlantı hatası!"));
                }
            } catch(e) {
                console.error('Silme hatası:', e);
                alert("Sunucuya bağlanılamadı.");
            }
        }
    });

    // 13. Oturum kurtarma ve sayfa koruma
    const btnResume = document.getElementById('btn-resume-session');
    if (btnResume) btnResume.addEventListener('click', applyResume);
    const btnDiscard = document.getElementById('btn-discard-session');
    if (btnDiscard) btnDiscard.addEventListener('click', discardResume);

    // Etkin süre saati için varlık sinyalleri (bkz. activeNow).
    document.addEventListener('visibilitychange', () => {
        awayFlags.hidden = document.visibilityState === 'hidden';
        if (awayFlags.hidden) refreshAwayState();
        else markInteraction(false);
    });
    window.addEventListener('blur', () => { awayFlags.blurred = true; refreshAwayState(); });
    window.addEventListener('focus', () => markInteraction(true));
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(type => {
        document.addEventListener(type, () => markInteraction(true), { capture: true, passive: true });
    });
    ['mousemove', 'scroll', 'input'].forEach(type => {
        document.addEventListener(type, () => markInteraction(false), { capture: true, passive: true });
    });
    setInterval(() => {
        const now = Date.now();
        // blur olayı kaçırılsa bile pencere/sekme odakta değilse "uzakta" say.
        if (!document.hasFocus() && !awayFlags.blurred) {
            awayFlags.blurred = true;
            if (!awayStartedAt && sessionActive) awayStartedAt = now;
        }
        if (document.visibilityState === 'hidden' && !awayFlags.hidden) {
            awayFlags.hidden = true;
            if (!awayStartedAt && sessionActive) awayStartedAt = now;
        }

        if (!awayStartedAt && now - lastInteractionAt > IDLE_LIMIT_MS) {
            awayFlags.idle = true;
            // Etkileşimsiz geçen süreyi de dışarıda bırakmak için "uzakta" başlangıcını
            // son etkileşim + kısa düşünme payına geriye al (uyku/askıya alma sıçramaları dahil).
            awayStartedAt = lastInteractionAt + IDLE_GRACE_MS;
            return;
        }
        if (awayStartedAt && !awayFlags.hidden && !awayFlags.blurred && now - lastInteractionAt <= IDLE_LIMIT_MS) {
            awayFlags.idle = false;
            refreshAwayState();
        }
    }, 5000);

    document.addEventListener('visibilitychange', () => {
        if (!sessionActive) return;
        if (document.visibilityState === 'hidden') {
            hiddenStartedAt = Date.now();
            tabSwitchCount += 1;
        } else if (hiddenStartedAt) {
            hiddenTimeSec += (Date.now() - hiddenStartedAt) / 1000;
            hiddenStartedAt = 0;
        }
        saveCheckpoint(document.hidden);
    });

    window.addEventListener('beforeunload', (event) => {
        if (!sessionActive) return;
        saveCheckpoint(true);
        event.preventDefault();
        event.returnValue = '';
    });

    window.addEventListener('online', () => { retryBreaks(); flushPendingQueue(); if (draftDirty) saveCheckpoint(); });
    // Bağlantı düzelmişse yedek kuyruğu düzenli olarak sınırlı biçimde yeniden dene.
    setInterval(() => {
        if (document.visibilityState === 'visible') retryBreaks();
        if (document.visibilityState === 'visible' && getPendingSessions().length) {
            flushPendingQueue();
        }
    }, 120000);
}

function advanceToNext() {
    // Anket gönderimi ile "sonraki döngü" tıklaması arasındaki etkin süre yeni döngüye yazılır.
    pendingTransitionSec = surveyCompletedAtActive
        ? Math.max(0, (activeNow() - surveyCompletedAtActive) / 1000)
        : 0;
    surveyCompletedAtActive = 0;
    const nextIndex = currentEpochIndex + 1;
    if (nextIndex < currentScenario.epochs.length) {
        loadScenarioEpoch(currentScenarioKey, nextIndex);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
    }

    const currentScenIdx = scenarioOrder.indexOf(currentScenarioKey);
    if (currentScenIdx + 1 < scenarioOrder.length) {
        loadScenarioEpoch(scenarioOrder[currentScenIdx + 1], 0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
    }

    clearCheckpoint();
    sessionActive = false;
    renderCompletedSummary();
    switchView('completed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    flushPendingQueue().then(renderCompletedSummary);
}

function formatDuration(totalSec) {
    const rounded = Math.max(0, Math.round(totalSec));
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    const seconds = rounded % 60;
    if (hours > 0) return `${hours} sa ${minutes} dk`;
    return minutes > 0 ? `${minutes} dk ${seconds} sn` : `${seconds} sn`;
}

// Özet başlığı: "Vaka 1 – Döngü 1/3: Konu"
function describeRecordPosition(item) {
    const scen = scenarios[item.scenarioId];
    // Sunucudan gelen kayıtlarda katılımcının kendi vaka sırası saklıdır; panelde
    // başka katılımcıların kayıtları gösterilirken bu sıra kullanılmalıdır.
    const order = (typeof item.scenarioOrder === 'string' && item.scenarioOrder.trim())
        ? item.scenarioOrder.split(',').map(s => s.trim()).filter(Boolean)
        : scenarioOrder;
    const caseNo = order.indexOf(item.scenarioId) + 1;
    const epochCount = scen ? scen.epochs.length : 3;
    if (caseNo > 0 && scen) {
        return `Vaka ${caseNo} – Döngü ${item.epoch}/${epochCount}: ${scen.topic}`;
    }
    // Sunucudan gelen eski kayıtlarda konu artık "Vaka X – Döngü Y/Z: ..." biçiminde olabilir.
    if (item.topic && /Vaka\s+\d+/i.test(item.topic)) return item.topic;
    const topic = scen ? scen.topic : item.topic;
    return caseNo > 0
        ? `Vaka ${caseNo} – Döngü ${item.epoch}/${epochCount}: ${topic}`
        : `${topic} (Döngü ${item.epoch}/${epochCount})`;
}

function renderCompletedSummary() {
    const partEl = document.getElementById('completed-part-id');
    const countEl = document.getElementById('completed-count');
    const timeEl = document.getElementById('completed-total-time');
    const listEl = document.getElementById('completed-responses-list');

    if (partEl) partEl.textContent = participant.id;
    if (completedPrivacyCode) completedPrivacyCode.textContent = participant.id;
    // Mükerrer kayıtlar (özellikle kimliksiz eski yedekler) bir kez sayılır.
    const chronological = dedupeRecords([...sessionLogs]).reverse();
    if (countEl) countEl.textContent = `${chronological.length} / 12`;

    // Etkin süre: onam/geçiş + 4 aşama + anket (sekme gizli/odak dışı/15 dk+ etkileşimsiz süreler hariç).
    const totalSec = chronological.reduce((sum, item) =>
        sum + (parseFloat(item.totalTimeSec) || 0)
            + (parseFloat(item.surveyDurationSec) || 0)
            + (parseFloat(item.transitionTimeSec) || 0), 0);
    if (timeEl) timeEl.textContent = formatDuration(totalSec);

    const pendingCount = dedupeRecords(getPendingSessions()).length;
    if (completedSyncNote) {
        completedSyncNote.classList.toggle('hidden', pendingCount === 0);
        if (pendingCount > 0) {
            completedSyncNote.textContent = `Bilgi: ${pendingCount} seans kaydı bu tarayıcıda yedekte ve henüz sunucuya iletilemedi. Bu hata değil; bağlantı geldiğinde otomatik gönderilecek. Sayfayı kapatmayın.`;
        }
    }

    if (!listEl) return;
    listEl.innerHTML = '';

    if (chronological.length === 0) {
        listEl.innerHTML = '<p>Kayıtlı yanıt bulunamadı.</p>';
        return;
    }

    chronological.forEach((item, idx) => {
        const div = document.createElement('div');
        div.className = 'completed-response-item';
        div.innerHTML = `
            <div class="completed-response-head">
                <strong>${idx + 1}. ${escapeHtml(describeRecordPosition(item))}</strong>
                <span class="completed-response-metrics">
                    Ön-Güven: ${escapeHtml(item.preConfidence)}/10 | Son-Güven: ${escapeHtml(item.postConfidence)}/10 | Kayıp: ${escapeHtml(item.lossScore)}/10 | Zihinsel Çaba: ${escapeHtml(item.paasEffort)}/9 | Süre: ${escapeHtml(formatDuration((parseFloat(item.totalTimeSec) || 0) + (parseFloat(item.surveyDurationSec) || 0) + (parseFloat(item.transitionTimeSec) || 0)))}
                </span>
            </div>
            <div class="completed-response-body">
                <p><strong>İlk Yanıtınız:</strong> ${escapeHtml(item.learnerOutput)}</p>
                <p><strong>Güncellediğiniz Metodolojik İlke:</strong> ${escapeHtml(item.updatedRule)}</p>
                ${item.qualitativeFeedback ? `<p><strong>Nitel Değerlendirmeniz:</strong> ${escapeHtml(item.qualitativeFeedback)}</p>` : ''}
            </div>
        `;
        listEl.appendChild(div);
    });
}

function updatePhaseUI(phase) {
    currentPhase = phase;
    
    phase1Card.classList.add('hidden');
    phase2Card.classList.add('hidden');
    phase3Card.classList.add('hidden');
    phase4Card.classList.add('hidden');
    
    [stepTab1, stepTab2, stepTab3, stepTab4].forEach((tab, index) => {
        tab.classList.remove('active');
        if (index + 1 < phase) {
            tab.classList.add('completed');
        } else {
            tab.classList.remove('completed');
        }
    });

    if (phase === 1) {
        phase1Card.classList.remove('hidden');
        stepTab1.classList.add('active');
    } else if (phase === 2) {
        phase2Card.classList.remove('hidden');
        stepTab2.classList.add('active');
    } else if (phase === 3) {
        phase3Card.classList.remove('hidden');
        stepTab3.classList.add('active');
    } else if (phase === 4) {
        phase4Card.classList.remove('hidden');
        stepTab4.classList.add('active');
    }
}

const CHART_NS = 'http://www.w3.org/2000/svg';
const CHART_W = 320;
const CHART_H = 170;
const CHART_PAD = { left: 34, right: 8, top: 10, bottom: 26 };

function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS(CHART_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text != null) node.textContent = text;
    return node;
}

function mountChart(hostId, points, draw) {
    const host = document.getElementById(hostId);
    if (!host) return;
    host.innerHTML = '';
    if (!points.length) {
        const empty = document.createElement('div');
        empty.className = 'chart-empty';
        empty.textContent = 'Henüz veri yok.';
        host.appendChild(empty);
        return;
    }
    const svg = svgEl('svg', { viewBox: `0 0 ${CHART_W} ${CHART_H}`, preserveAspectRatio: 'xMidYMid meet' });
    draw(svg);
    host.appendChild(svg);
}

function chartAxes(svg, xTicks, yTicks) {
    const x0 = CHART_PAD.left;
    const x1 = CHART_W - CHART_PAD.right;
    const y0 = CHART_PAD.top;
    const y1 = CHART_H - CHART_PAD.bottom;
    svg.appendChild(svgEl('line', { x1: x0, y1: y1, x2: x1, y2: y1, stroke: '#cbd5e1' }));
    svg.appendChild(svgEl('line', { x1: x0, y1: y0, x2: x0, y2: y1, stroke: '#cbd5e1' }));
    xTicks.forEach(tick => {
        const x = x0 + tick.pos * (x1 - x0);
        svg.appendChild(svgEl('line', { x1: x, y1: y1, x2: x, y2: y1 + 3, stroke: '#94a3b8' }));
        svg.appendChild(svgEl('text', { x: x, y: y1 + 15, 'font-size': 9, 'text-anchor': 'middle', fill: '#64748b' }, tick.label));
    });
    yTicks.forEach(tick => {
        const y = y1 - tick.pos * (y1 - y0);
        svg.appendChild(svgEl('line', { x1: x0 - 3, y1: y, x2: x0, y2: y, stroke: '#94a3b8' }));
        svg.appendChild(svgEl('text', { x: x0 - 5, y: y + 3, 'font-size': 9, 'text-anchor': 'end', fill: '#64748b' }, tick.label));
    });
    return { x0, x1, y0, y1 };
}

function renderAnalytics(records) {
    // 1. PAAS dağılımı
    const bins = Array(9).fill(0);
    records.forEach(r => {
        const value = parseInt(r.paasEffort);
        if (value >= 1 && value <= 9) bins[value - 1]++;
    });
    mountChart('chart-paas', records, svg => {
        const max = Math.max(1, ...bins);
        const p = chartAxes(svg,
            bins.map((_, i) => ({ pos: (i + 0.5) / 9, label: String(i + 1) })),
            [{ pos: 0, label: '0' }, { pos: 1, label: String(max) }]);
        const barWidth = (p.x1 - p.x0) / 9 * 0.65;
        bins.forEach((count, i) => {
            const x = p.x0 + (i + 0.5) / 9 * (p.x1 - p.x0) - barWidth / 2;
            const height = count / max * (p.y1 - p.y0);
            svg.appendChild(svgEl('rect', { x: x, y: p.y1 - height, width: barWidth, height: height, fill: '#3b82f6', rx: 2 }));
            if (count) svg.appendChild(svgEl('text', { x: x + barWidth / 2, y: p.y1 - height - 2, 'font-size': 9, 'text-anchor': 'middle', fill: '#1e40af' }, String(count)));
        });
    });

    // 2. Ön güven ↔ rubrik doğruluğu (kesikli çizgi = ideal kalibrasyon)
    const calibration = records
        .filter(r => r.preConfidence != null && r.lossScore != null)
        .map(r => ({
            x: Math.max(1, Math.min(10, parseFloat(r.preConfidence) || 1)),
            y: Math.max(0, Math.min(1, 1 - (parseFloat(r.lossScore) || 0) / 10))
        }));
    mountChart('chart-calibration', calibration, svg => {
        const p = chartAxes(svg,
            [1, 4, 7, 10].map(v => ({ pos: (v - 1) / 9, label: String(v) })),
            [0, 0.5, 1].map(v => ({ pos: v, label: v.toFixed(1) })));
        svg.appendChild(svgEl('line', { x1: p.x0, y1: p.y1, x2: p.x1, y2: p.y0, stroke: '#94a3b8', 'stroke-dasharray': '4 3' }));
        calibration.forEach(point => {
            const x = p.x0 + (point.x - 1) / 9 * (p.x1 - p.x0);
            const y = p.y1 - point.y * (p.y1 - p.y0);
            svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 3, fill: '#6366f1', opacity: 0.75 }));
        });
    });

    // 3. Döngü bazında ortalama kayıp
    const byEpoch = {};
    records.forEach(r => {
        const epoch = parseInt(r.epoch);
        if (!epoch || r.lossScore == null) return;
        (byEpoch[epoch] = byEpoch[epoch] || []).push(parseFloat(r.lossScore));
    });
    const epochs = Object.keys(byEpoch).map(Number).sort((a, b) => a - b);
    mountChart('chart-loss', epochs, svg => {
        const positions = epochs.map((_, i) => epochs.length === 1 ? 0.5 : i / (epochs.length - 1));
        const p = chartAxes(svg,
            epochs.map((e, i) => ({ pos: positions[i], label: 'D' + e })),
            [0, 5, 10].map(v => ({ pos: v / 10, label: String(v) })));
        const points = epochs.map((e, i) => ({
            x: p.x0 + positions[i] * (p.x1 - p.x0),
            y: p.y1 - Math.max(0, Math.min(10, byEpoch[e].reduce((a, b) => a + b, 0) / byEpoch[e].length)) / 10 * (p.y1 - p.y0),
            label: (byEpoch[e].reduce((a, b) => a + b, 0) / byEpoch[e].length).toFixed(1)
        }));
        svg.appendChild(svgEl('polyline', { points: points.map(pt => `${pt.x},${pt.y}`).join(' '), fill: 'none', stroke: '#0ea5e9', 'stroke-width': 2 }));
        points.forEach(pt => {
            svg.appendChild(svgEl('circle', { cx: pt.x, cy: pt.y, r: 3, fill: '#0ea5e9' }));
            svg.appendChild(svgEl('text', { x: pt.x, y: pt.y - 6, 'font-size': 9, 'text-anchor': 'middle', fill: '#0369a1' }, pt.label));
        });
    });

    // 4. Vaka bazında ortalama doğruluk (1 - kayıp/10)
    const scenarioKeyOrder = ['correlation', 'sampling', 'question_bias', 'survivorship'];
    const byScenario = {};
    records.forEach(r => {
        const key = r.scenarioId || 'diger';
        if (r.lossScore == null) return;
        (byScenario[key] = byScenario[key] || []).push(Math.max(0, Math.min(1, 1 - parseFloat(r.lossScore) / 10)));
    });
    const scenarioKeys = Object.keys(byScenario).sort((a, b) => {
        const ai = scenarioKeyOrder.indexOf(a);
        const bi = scenarioKeyOrder.indexOf(b);
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
    });
    mountChart('chart-scenario', scenarioKeys, svg => {
        const p = chartAxes(svg,
            scenarioKeys.map((_, i) => ({ pos: (i + 0.5) / scenarioKeys.length, label: 'V' + (i + 1) })),
            [0, 0.5, 1].map(v => ({ pos: v, label: v.toFixed(1) })));
        const barWidth = (p.x1 - p.x0) / scenarioKeys.length * 0.6;
        scenarioKeys.forEach((key, i) => {
            const values = byScenario[key];
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const x = p.x0 + (i + 0.5) / scenarioKeys.length * (p.x1 - p.x0) - barWidth / 2;
            const height = mean * (p.y1 - p.y0);
            svg.appendChild(svgEl('rect', { x: x, y: p.y1 - height, width: barWidth, height: height, fill: '#10b981', rx: 2 }));
            svg.appendChild(svgEl('text', { x: x + barWidth / 2, y: p.y1 - height - 2, 'font-size': 9, 'text-anchor': 'middle', fill: '#047857' }, mean.toFixed(2)));
        });
    });
}

async function showBreakReport(format) {
    const output = document.getElementById('break-report');
    output.textContent = 'Mola kayıtları yükleniyor…';
    const result = await adminRpc('admin_get_breaks');
    if (!result.ok || !Array.isArray(result.data)) {
        output.textContent = 'Mola verileri alınamadı. Bağlantıyı ve Supabase şema güncellemesini kontrol edin.';
        return;
    }
    const rows = result.data;
    if (!rows.length) {
        output.textContent = 'Henüz izlenen oturum yok.';
        return;
    }
    const duration = sec => {
        const n = Math.floor(sec);
        return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
            .map(v => String(v).padStart(2, '0')).join(':');
    };
    output.innerHTML = '<table style="width:100%;text-align:left"><thead><tr>' +
        '<th>Katılımcı</th><th>Ara verdi</th><th>Mola</th><th>Dönüş</th><th>Dönüş kaydı yok</th><th>Toplam (sa:dk:sn)</th><th>Molalar</th>' +
        '</tr></thead><tbody>' + rows.map(row => {
            const details = row.breaks.map(b => {
                const start = new Date(b.started_at).toLocaleString('tr-TR');
                return start + ' · ' + (b.resumed_at ? duration(b.duration_sec) : 'Dönüş kaydı yok');
            }).join('<br>');
            return '<tr><td>' + escapeHtml(row.participant_id) + '</td><td>' + (row.took_break ? 'Evet' : 'Hayır') +
                '</td><td>' + row.break_count + '</td><td>' + row.resume_count + '</td><td>' + row.open_count +
                '</td><td>' + duration(row.total_break_sec) + '</td><td>' + (details || '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
    if (format === 'json') {
        downloadFile(JSON.stringify(rows, null, 2), 'GeriYay_Molalar.json', 'application/json');
    } else if (format === 'csv') {
        const lines = ['participant_id,took_break,break_count,resume_count,open_count,total_break_sec'];
        for (const row of rows) {
            const id = row.participant_id.replace(/^([=+@-])/, "'$1").replace(/"/g, '""');
            lines.push(['"' + id + '"', Number(row.took_break), row.break_count, row.resume_count,
                row.open_count, row.total_break_sec].join(','));
        }
        downloadFile('\uFEFF' + lines.join('\r\n'), 'GeriYay_Molalar.csv', 'text/csv;charset=utf-8');
    }
}

async function updateResearcherDashboard() {
    showBreakReport();
    let allRecords = dedupeRecords([...sessionLogs]);

    // Try to fetch all central server records if available
    try {
        allRecords = dedupeRecords((await fetchDatabaseRows()).map(recordFromRow));
    } catch(err) {
        // Fallback to local storage if API is not running
        try {
            const cached = dedupeRecords(JSON.parse(localStorage.getItem('research_local_sessions') || '[]'));
            if (cached.length > allRecords.length) allRecords = cached;
        } catch(e) {}
    }

    renderAnalytics(allRecords);

    const totalSessions = allRecords.length;
    const uniqueParticipants = new Set(allRecords.map(l => l.participantId));
    if (participant.id && totalSessions > 0) uniqueParticipants.add(participant.id);

    statTotalParticipants.textContent = uniqueParticipants.size;
    statTotalSessions.textContent = totalSessions;

    if (totalSessions > 0) {
        const avgLoss = (allRecords.reduce((a, b) => a + (parseFloat(b.lossScore) || 0), 0) / totalSessions).toFixed(1);
        const avgPaas = (allRecords.reduce((a, b) => a + (parseFloat(b.paasEffort) || 0), 0) / totalSessions).toFixed(1);
        const avgMce = (allRecords.reduce((a, b) => a + (parseFloat(b.mceScore) || 0), 0) / totalSessions).toFixed(1);

        statMeanLoss.textContent = `${avgLoss} / 10`;
        statMeanPaas.textContent = `${avgPaas} / 9`;
        statMeanMce.textContent = `${avgMce}`;
    } else {
        statMeanLoss.textContent = '-';
        statMeanPaas.textContent = '-';
        statMeanMce.textContent = '-';
    }

    adminLogBody.innerHTML = '';
    if (allRecords.length === 0) {
        adminLogBody.innerHTML = `<tr><td colspan="23" style="text-align:center; padding:24px; color:var(--text-muted);">Henüz kayıtlı bir seans bulunmuyor.</td></tr>`;
        return;
    }

    allRecords.forEach(log => {
        const tr = document.createElement('tr');
        const dtStr = log.timestamp ? new Date(log.timestamp).toLocaleString('tr-TR') : '-';
        tr.innerHTML = `
            <td><small>${escapeHtml(dtStr)}</small></td>
            <td><small>${escapeHtml(log.serverTimestamp ? new Date(log.serverTimestamp).toLocaleString('tr-TR') : '-')}</small></td>
            <td><code>${escapeHtml(log.participantId)}</code></td>
            <td>${escapeHtml(log.educationLevel)}</td>
            <td>${escapeHtml(log.department || '-')}</td>
            <td>${escapeHtml(log.priorExperience || '-')}</td>
            <td><strong>${escapeHtml(describeRecordPosition(log))}</strong></td>
            <td>#${escapeHtml(log.epoch)}</td>
            <td>${escapeHtml(log.preConfidence)}/10</td>
            <td>${log.postConfidence != null ? escapeHtml(log.postConfidence) + '/10' : '-'}</td>
            <td><strong style="color:var(--error-red);">${escapeHtml(log.lossScore)}/10</strong></td>
            <td>${escapeHtml(log.mceScore)}</td>
            <td>${log.backpropErrors != null ? escapeHtml(log.backpropErrors) : '-'}</td>
            <td><small>${log.bpTimeL0 != null ? escapeHtml([log.bpTimeL3, log.bpTimeL2, log.bpTimeL1, log.bpTimeL0].map(v => v ?? '-').join('/')) + ' | ' + escapeHtml(log.surveyDurationSec ?? '-') : '-'}</small></td>
            <td title="Çalışma: ${escapeHtml(log.totalTimeSec)} sn | Anket: ${escapeHtml(log.surveyDurationSec ?? 0)} sn | Geçiş: ${escapeHtml(log.transitionTimeSec ?? 0)} sn">${escapeHtml(formatDuration((parseFloat(log.totalTimeSec) || 0) + (parseFloat(log.surveyDurationSec) || 0) + (parseFloat(log.transitionTimeSec) || 0)))}</td>
            <td>${escapeHtml(log.deviceType || '-')}</td>
            <td>${escapeHtml(log.tabSwitches ?? '-')}</td>
            <td>${log.hiddenTimeSec != null ? escapeHtml(parseFloat(log.hiddenTimeSec).toFixed(1)) + 's' : '-'}</td>
            <td><span class="rubric-status-badge rubric-matched">${escapeHtml(log.paasEffort)}/9</span></td>
            <td>${escapeHtml(log.epistemicClarity)}/5</td>
            <td style="font-size:0.75rem; max-width:220px;">${escapeHtml(log.learnerOutput || '-')}</td>
            <td style="font-family:'JetBrains Mono',monospace; font-size:0.75rem; max-width:220px;">${escapeHtml(log.updatedRule || '-')}</td>
            <td style="font-size:0.75rem; max-width:200px;">${escapeHtml(log.qualitativeFeedback || '-')}</td>
        `;
        adminLogBody.appendChild(tr);
    });
}

async function exportToCSV() {
    try {
        const rows = await fetchDatabaseRows();
        if (!rows.length) throw new Error('Henüz kaydedilmiş veri bulunmuyor.');
        const cell = value => {
            if (value == null) return '';
            const text = String(value);
            return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        };
        const lines = [DB_COLUMNS.join(',')].concat(
            rows.slice().reverse().map(row => DB_COLUMNS.map(col => cell(row[col])).join(','))
        );
        downloadFile('﻿' + lines.join('\r\n') + '\r\n', `GeriYayilim_Master_Data_${Date.now()}.csv`, 'text/csv;charset=utf-8');
        return;
    } catch (err) {
        alert('CSV indirilemedi: ' + err.message);
    }
}

async function exportToJSON() {
    try {
        const rows = await fetchDatabaseRows();
        const data = {
            studyMetadata: {
                title: "Geri Yayılımlı Öğrenme Modeli",
                exportDate: new Date().toISOString(),
                storage: { backend: 'supabase' }
            },
            records: rows.slice().reverse()
        };
        downloadFile(JSON.stringify(data, null, 2), `Geri_Yayilim_Telemetri_Master_${Date.now()}.json`, 'application/json');
        return;
    } catch(err) {}

    let allRecords = [...sessionLogs];
    try {
        const cached = JSON.parse(localStorage.getItem('research_local_sessions') || '[]');
        if (cached.length > allRecords.length) allRecords = cached;
    } catch(e) {}

    if (allRecords.length === 0) {
        alert("Dışa aktarılacak seans verisi bulunmuyor.");
        return;
    }

    const data = {
        studyMetadata: {
            title: "Geri Yayılımlı Öğrenme Modeli Lisansüstü Araştırma Projesi",
            version: "4.2",
            exportDate: new Date().toISOString()
        },
        records: allRecords
    };

    downloadFile(JSON.stringify(data, null, 2), `Geri_Yayilim_Telemetri_Master_${Date.now()}.json`, 'application/json');
}

function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
