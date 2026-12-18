export default {
  openHint: 'Megnyitja a gyakorlat részletes útmutatóját',
  close: 'Útmutató bezárása',
  back: 'Vissza az edzéshez',
  eyebrow: 'Gyakorlat útmutató',
  muscles: 'Fő izmok',
  equipment: 'Eszközök',
  phases: {
    start: 'Kiinduló helyzet',
    movement: 'Mozgás közben',
    finish: 'Végpont',
  },
  photoA11y: 'Fotó: {{exercise}}, {{phase}}',
  noGuide: 'Ehhez a gyakorlathoz még nincs részletes útmutató.',
  sections: {
    steps: 'Lépésről lépésre',
    posture: 'Testtartás',
    breathing: 'Légzés',
    mistakes: 'Gyakori hibák',
    fix: 'Így kerüld el:',
    safety: 'Biztonság',
    easier: 'Könnyebb változatok kezdőknek',
  },
  equipmentItems: {
    barbell: 'Rúd és tárcsák',
    dumbbells: 'Kézisúlyzók',
    bench: 'Fekvenyomó pad',
    rack: 'Guggolóállvány (rack) biztonsági rudakkal',
  },
  exercises: {
    squat: {
      steps: [
        'Állítsd a rudat a rackben vállmagasság alá, lépj alá, és helyezd a felső hátizmaidra, ne a nyakadra.',
        'Fogd meg a rudat vállszélességnél kicsit szélesebben, emeld ki, és lépj hátra két-három kis lépést.',
        'Állj csípő- vagy vállszélességű terpeszbe, a lábujjaid kissé kifelé néznek.',
        'Indítsd a mozgást egyszerre csípőből és térdből: ülj hátra-le, a térded a lábujjaid irányába mozdul.',
        'Ereszkedj addig, amíg a combod körülbelül párhuzamos a talajjal, vagy amíg a hátad egyenes marad.',
        'Teljes talppal nyomd el a talajt, és egyenes háttal állj fel a kiinduló helyzetbe.',
      ],
      posture: 'Mellkas fent, hát semleges (nem görbül), tekintet előre. A térd a lábfej irányát követi, a sarok végig a talajon marad.',
      breathing: 'Ereszkedés előtt vegyél mély levegőt a hasadba, és feszítsd meg a törzsed. Felfelé, a legnehezebb szakasz után fújd ki.',
      mistakes: [
        { mistake: 'A térd befelé dől.', fix: 'Told a térded kifelé, a lábujjak irányába, és csökkentsd a súlyt.' },
        { mistake: 'A sarok felemelkedik.', fix: 'Tartsd a súlyt a teljes talpon; ha kell, guggolj kevésbé mélyre.' },
        { mistake: 'A hát alul begörbül.', fix: 'Csak addig ereszkedj, amíg a hátad semleges marad, és feszítsd a hasad.' },
      ],
      safety: [
        'A rackben állítsd a biztonsági rudakat a legalsó pont alá.',
        'Kezdd üres rúddal, és csak jó technikával emelj súlyt.',
        'Térd- vagy derékfájdalom esetén hagyd abba a gyakorlatot.',
      ],
      easier: [
        'Guggolás saját testsúllyal, padra vagy székre visszaülve.',
        'Goblet guggolás egy kézisúlyzóval a mellkasod előtt.',
      ],
    },
    bench_press: {
      steps: [
        'Feküdj a padra úgy, hogy a szemed a rúd alatt legyen, és a talpad stabilan a talajon álljon.',
        'Húzd hátra és le a lapockáidat; a fejed, a vállad és a feneked a padon marad.',
        'Fogd meg a rudat vállszélességnél kicsit szélesebben, és nyújtott karral emeld ki a vállad fölé.',
        'Lassan engedd le a rudat a mellkasod alsó részéig; a könyököd kb. 45–70°-ban áll a törzsedhez képest.',
        'Nyomd fel a rudat a vállad fölé, amíg a karod kinyúlik, majd tedd vissza a tartóba.',
      ],
      posture: 'A lapockák végig hátra- és lehúzva, a csukló egyenesen a könyök fölött, a far nem emelkedik el a padról.',
      breathing: 'Leengedés előtt vegyél levegőt, és tartsd bent; a nyomás nehezebb része után fújd ki.',
      mistakes: [
        { mistake: 'A rúd lepattan a mellkasról.', fix: 'Engedd le lassan, és egy pillanatra állj meg érintéskor.' },
        { mistake: 'A könyök derékszögben kifelé áll.', fix: 'Hozd közelebb a törzsedhez, kb. 45–70°-ra.' },
        { mistake: 'A far felemelkedik a padról.', fix: 'Tartsd lent a talpad és a farod, és csökkentsd a súlyt.' },
      ],
      safety: [
        'Nehéz súlynál kérj segítőt, vagy használj biztonsági rudakat.',
        'Mindig tedd vissza a rudat a tartóba; ne engedd a nyakad fölé.',
        'Használj zárókapcsot a tárcsákon.',
      ],
      easier: [
        'Fekvőtámasz, akár térdelve is.',
        'Fekvenyomás kézisúlyzóval, könnyű súllyal.',
      ],
    },
    bent_over_row: {
      steps: [
        'Állj csípőszélességű terpeszbe, mindkét kezedben egy-egy kézisúlyzóval.',
        'Hajlítsd be enyhén a térded, és csípőből dönts előre kb. 45°-ra egyenes háttal; a súlyzók a vállad alatt lógnak.',
        'Húzd a súlyzókat a csípőd felé, a könyököd a törzsed mellett hátra vezetve.',
        'Fent egy pillanatra szorítsd össze a lapockáidat.',
        'Lassan engedd le nyújtott karig; a törzsed közben nem mozdul.',
      ],
      posture: 'Semleges gerinc (a fej a gerinc vonalában), csípőből döntött törzs, enyhén hajlított térd, feszes has.',
      breathing: 'Húzás közben fújd ki, leengedéskor vegyél levegőt.',
      mistakes: [
        { mistake: 'Lendület a törzsből.', fix: 'Válassz kisebb súlyt; a törzsed szöge végig ugyanaz maradjon.' },
        { mistake: 'Görbe hát.', fix: 'Csípőből dőlj előre, mellkas előre, és feszítsd a hasad.' },
        { mistake: 'A váll a fül felé húzódik.', fix: 'A lapockát hátra-le húzd, a könyököt a csípőd felé vezesd.' },
      ],
      safety: [
        'Derékfájdalomnál válts támasztott változatra.',
        'Kezdd könnyű súllyal, és dolgozz lassú, kontrollált tempóban.',
      ],
      easier: [
        'Egykezes evezés padra támaszkodva.',
        'Evezés gumiszalaggal, ülve.',
      ],
    },
    romanian_deadlift: {
      steps: [
        'Állj csípőszélességű terpeszbe, a rudat vállszélességű fogással a combod előtt tartod.',
        'Hajlítsd be enyhén a térded; ez a szög végig maradjon.',
        'Told hátra a csípőd, és dönts előre egyenes háttal; a rúd a combod mentén csúszik lefelé.',
        'Ereszkedj addig, amíg erős nyújtást érzel a combod hátsó részén (általában a térd alatt), a hátad egyenes marad.',
        'A csípődet előretolva, a farizmod megfeszítve állj vissza egyenesbe.',
      ],
      posture: 'Semleges gerinc, vállak hátra, a rúd végig közel a lábadhoz, a súly a talp közepén és a sarkon.',
      breathing: 'Ereszkedés előtt vegyél levegőt, és feszítsd a törzsed; felállás végén fújd ki.',
      mistakes: [
        { mistake: 'Görbülő hát.', fix: 'Csak addig ereszkedj, amíg a hátad egyenes marad.' },
        { mistake: 'Guggolásszerű mozgás, sok térdhajlítással.', fix: 'A csípőd menjen hátra; a térd szöge alig változik.' },
        { mistake: 'A rúd eltávolodik a lábadtól.', fix: 'Tartsd a combodhoz és a sípcsontodhoz közel, lapockák hátra.' },
      ],
      safety: [
        'Kezdd üres rúddal vagy könnyű súllyal.',
        'Derék- vagy combhátsó fájdalomnál állj meg; ne erőltesd a mélységet.',
      ],
      easier: [
        'Csípőhajlítás gyakorlása bottal a hátadon.',
        'Román felhúzás kézisúlyzókkal, könnyű súllyal.',
      ],
    },
    lunge: {
      steps: [
        'Állj egyenesen, egy-egy kézisúlyzóval a tested mellett.',
        'Lépj előre egy nagyot, hogy mindkét térded kb. 90°-ban tudjon hajlani.',
        'Ereszkedj függőlegesen lefelé, amíg a hátsó térded majdnem a talajt éri; az elülső térd a boka fölött marad.',
        'Az elülső sarkaddal elrugaszkodva lépj vissza a kiinduló helyzetbe.',
        'Ismételd a másik lábbal, vagy végezd el az ismétléseket egy oldalon.',
      ],
      posture: 'Egyenes törzs, vállak hátra, a csípő előre néz; az elülső térd a lábfejed irányába mutat.',
      breathing: 'Lefelé vegyél levegőt, felfelé, az elrugaszkodáskor fújd ki.',
      mistakes: [
        { mistake: 'Az elülső térd befelé dől.', fix: 'Told a térded kifelé, és csökkentsd a súlyt.' },
        { mistake: 'Túl rövid lépés.', fix: 'Lépj nagyobbat, hogy a térded ne nyúljon messze a lábujjaid elé.' },
        { mistake: 'A törzs előredől.', fix: 'Tartsd egyenesen a törzsed, a tekinteted előre.' },
      ],
      safety: [
        'Ha kell, kapaszkodj valamibe az egyensúlyodért.',
        'Térdfájdalomnál csökkentsd a mélységet.',
        'Csúszásmentes talajon végezd.',
      ],
      easier: [
        'Helyben kitörés súly nélkül (statikus le-fel).',
        'Hátrafelé kitörés, kapaszkodva.',
      ],
    },
    shoulder_press: {
      steps: [
        'Állj csípőszélességű terpeszbe, a súlyzókat vállmagasságban tartod, tenyérrel előre.',
        'Feszítsd meg a hasad és a farizmod, hogy a derekad ne homorodjon.',
        'Nyomd a súlyzókat egyenesen felfelé, amíg a karod majdnem kinyúlik a fejed fölött.',
        'Fent a súlyzók a fejed fölött vannak, a fejed semleges helyzetben marad.',
        'Lassan engedd vissza a súlyzókat vállmagasságig.',
      ],
      posture: 'Bordák lent, feszes törzs, a csukló egyenesen a könyök fölött, a könyök kicsit a tested előtt.',
      breathing: 'Nyomáskor fújd ki, leengedéskor vegyél levegőt.',
      mistakes: [
        { mistake: 'Homorító derék.', fix: 'Feszítsd a hasad és a farizmod, csökkentsd a súlyt, vagy végezd ülve.' },
        { mistake: 'Lendítés lábból.', fix: 'A lábad maradjon nyugalomban; csak a karod dolgozzon.' },
        { mistake: 'A könyök túl hátra vagy oldalra áll.', fix: 'Tartsd a könyököd kicsit a tested előtt.' },
      ],
      safety: [
        'Vállfájdalomnál csökkentsd a mozgástartományt vagy a súlyt.',
        'Ne nyomj a fejed mögé.',
        'Kezdd könnyű súllyal.',
      ],
      easier: [
        'Ülő vállból nyomás háttámlával.',
        'Egykezes nyomás könnyű súllyal.',
      ],
    },
  },
};
