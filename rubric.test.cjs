const assert = require('node:assert/strict');
const src = require('node:fs').readFileSync(__dirname + '/app.js', 'utf8');
const { scenarios, rubricV2, evaluateRubricLoss } = require('node:vm').runInNewContext(
    src.slice(src.indexOf('const scenarios ='), src.indexOf('// Global App State')) +
    src.slice(src.indexOf('function rubricClauses'), src.indexOf('function shuffleArray')) +
    ';({scenarios,rubricV2,evaluateRubricLoss})'
);
function check(key, i, answer, expected) {
    const criteria = scenarios[key].epochs[i].rubricCriteria;
    const result = evaluateRubricLoss(answer, criteria, rubricV2[key][i]);
    const flags = result.details.map(d => Number(d.matched)).join('');
    if (flags !== expected) { console.error(key,i,flags,expected,answer); process.exitCode = 1; }
}
for (const [key,scenario] of Object.entries(scenarios)) {
    scenario.epochs.forEach((epoch,i) => {
        assert.equal(epoch.rubricCriteria.length,3);
        check(key,i,epoch.groundTruth,'111');
        check(key,i,'Sadece örneklem, herkes, aynı, kesin, grup, çalışma, yanlıştır.','000');
    });
}
check('survivorship',0,'Aşırı genelleme yapılıyor. İlgili örneklemde sosyal hayatı bırakmak ortak temadır.','001');
check('survivorship',0,'Sonuçların genellenemeyeceğini düşünüyorum.','001');
check('survivorship',0,'Bu formül herkese genellenebilir. Seçilim yanlılığı yoktur.','000');
check('survivorship',0,'ASIRI GENELLEME','001');
check('survivorship',0,'Aşırı genelleme yoktur.','000');
check('correlation',0,'Korelasyon nedenselliği kanıtlar.','000');
check('sampling',0,'Bu örneklem herkesi temsil eder.','000');
check('question_bias',0,'Soru yönlendirici değildir.','000');
check('survivorship',0,'Başarısız olanlar dışarıda bırakılmış. Seçilim yanlılığı var. Bu bulguları genelleyemeyiz.','111');
check('survivorship',0,'Bu genel bir formül çıkarılabileceğini gösterir.','000');
check('survivorship',1,'Okulu bırakmak başarı formülü değildir.','001');
check('survivorship',2,'Tükenmişlik oranı %0 denemez.','001');
check('correlation',0,'KORELASYON NEDENSELLİK DEĞİLDİR.','100');
check('correlation',0,'Aralarında neden sonuç ilişkisi olduğu söylenebilir.','000');
check('sampling',1,'Kontrol grubu yok.','001');
check('question_bias',1,'Semineri beğenmek liderlik becerisini kanıtlamaz.','010');
check('question_bias',2,'Bu bir sahte ikilem değildir.','000');
assert.equal(Object.keys(scenarios).length,4);
assert.equal(evaluateRubricLoss('İlgili örneklemde sosyal hayatı bırakmak ve aşırı genelleme', scenarios.survivorship.epochs[0].rubricCriteria).accuracy,0.75);
