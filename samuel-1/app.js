'use strict';
const main = document.querySelector('main');
const letters = ['א׳','ב׳','ג׳','ד׳'];
const key = 'liel-bible-v1';
const blank = () => ({done:{}, attempts:{}, cards:{}, scores:{}, notes:'', last:1, theme:false, large:false});
function readState() {
  try { return {...blank(), ...JSON.parse(localStorage.getItem(key) || '{}')}; }
  catch { return blank(); }
}
let state = readState();
let saveAvailable = true;
let interval;
let cardIndex = 0;
let cardDeck = [];
let cardFlipped = false;
let examSubmitted = false;
let examSeconds = 0;
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const normalize = value => String(value).normalize('NFD').replace(/[\u0591-\u05c7]/g, char => /[־׀׃]/.test(char) ? ' ' : '').replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ').replace(/[^א-ת0-9a-z ]/gi,' ').replace(/\s+/g,' ').trim().toLowerCase();
const numeral = n => ({15:'טו',16:'טז'})[n] || (' יכלמ'[Math.floor(n/10)].trim() + ' אבגדהוזחט'[n%10].trim());
const labelRef = ref => ref.replace(/([1-4]):(\d+)(?:–(\d+))?/g, (_,c,a,b) => letters[c-1]+' '+numeral(+a)+(b?'–'+numeral(+b):''));
const refs = ref => ref.replace(/([1-4]):(\d+)(?:–(\d+))?/g, (match,c,a) => '<a href="#chapter-'+c+'-'+a+'">'+labelRef(match)+'</a>');
const img = (c,n) => 'assets/scene-'+c+'-'+n+'.webp';
const btn = (path,label,primary=false) => '<a class="btn '+(primary?'primary':'')+'" href="#'+path+'">'+label+'</a>';
const heading = (title,sub='') => '<h1>'+title+'</h1>'+(sub?'<p class="muted">'+sub+'</p>':'');
const cover = c => 'assets/chapter-'+c+'.webp';
const chapterQuotes = [[11,20,27],[4,18,34],[1,9,10,18],[3,11,18,22]];
const takeaways = [
  'הסיפור מחבר בין בקשה, קבלת מענה וקיום התחייבות. אפשר לעקוב אחר ההחלטות של חנה בכל שלב.',
  'הפרק מדגיש ששירות במשכן כרוך באחריות. הבחירה איך לפעול בולטת בהשוואה בין שמואל לבני עלי.',
  'שמואל לומד להקשיב, להיעזר בהדרכה ולומר אמת קשה. עלי מסייע לו להבין את הקריאה גם כשהנבואה נוגעת לביתו.',
  'בני ישראל מצפים שהארון יציל אותם. רצף האירועים מזמין לחשוב מדוע חפץ קדוש לבדו אינו מבטיח תוצאה.'
];
const choices = [
 [1,2,'למי היו ילדים בתחילת הסיפור?',['לחנה','לפנינה','לשתיהן'],1],
 [1,13,'חנה התפללה בקול רם.',['נכון','לא נכון'],1],
 [1,20,'השלימו את מדרש השם: ״כי מה׳ ____״.',['שאלתיו','נדרתיו','מצאתיו'],0],
 [2,13,'כמה שיניים היו במזלג?',['שתיים','שלוש','חמש'],1],
 [2,18,'התאימו את המעשה ״חגור אפוד בד ומשרת״ לדמות.',['שמואל','איש בנימין','אלקנה'],0],
 [2,21,'כמה בנים ובנות נוספים נולדו לחנה?',['שלוש בנות ושני בנים','בן ובת','שלושה בנים ושתי בנות'],2],
 [3,1,'התאימו פירוש לביטוי ״דבר ה׳ היה יקר״.',['ההתגלות הייתה נדירה','הארון היה עשוי זהב','חנה הביאה מנחה יקרה'],0],
 [3,10,'מי אמר ״דבר כי שומע עבדך״ ולמי?',['עלי לחנה','שמואל לה׳','חפני לעלי'],1],
 [3,15,'מה הסדר הנכון?',['פתיחת הדלתות, קריאה, נבואה','נבואה, קריאה, פתיחת הדלתות','קריאה, נבואה, פתיחת הדלתות'],2],
 [4,2,'אתרו בתנ״ך את מספר הנופלים בקרב הראשון.',['כ־4,000','30,000','40'],0],
 [4,15,'בן כמה היה עלי במותו?',['40','89','98'],2],
 [4,18,'כמה שנים שפט עלי את ישראל?',['30','40','98'],1]
].map(([c,v,q,options,correct],i)=>({id:'x'+i,c,ref:c+':'+v,q,options,correct,answer:verses[c-1][v-1].n,kind:['אמריקאית','נכון או לא נכון','השלמה','אמריקאית','התאמת דמות','אמריקאית','התאמת ביטוי','מי אמר למי','סדר אירועים','איתור','אמריקאית','אמריקאית'][i],level:i===7||i===8?'בינוני':'בסיסי'}));
const deeper = [
 [1,'1:13–18','איך משתנה יחס עלי לחנה? מה מאפשר את השינוי?','הוא חושד בה בגלל שתיקתה, ואחרי שהיא מסבירה את צערה הוא מברך אותה. ההסבר ממוטט את הרושם הראשוני.','סיבה ותוצאה'],
 [2,'1:10–11, 2:1–10','מה השתנה בין שתי תפילות חנה?','לפני הלידה היא מבקשת בן ונודרת. בהודיה היא שמחה ומכלילה את הישועה בעזרת היפוכי גורל.','השוואה'],
 [3,'2:25, 3:13','מדוע העובדה שעלי דיבר אל בניו אינה פותרת את הביקורת עליו?','הדיבור אכן התרחש, אבל בניו לא נענו. בנבואה עלי נידון על ידיעתו ועל שלא ריסן אותם.','קישור פרקים'],
 [4,'2:34, 4:11','איזה פרט מאפשר לזהות את התגשמות האות?','חפני ופנחס מתים שניהם באותו יום, כפי שנאמר מראש.','קישור פרקים'],
 [4,'4:17–18','מדוע אזכור הארון בסוף הדיווח הוא רגע שיא בסיפור?','זהו הפרט שעלי דואג לו מראש והוא ששמיעתו מובילה לנפילה.','הבנה']
].map(([c,ref,q,answer,kind],i)=>({id:'d'+i,c,ref,q,answer,kind,level:'מתקדם'}));
const bank = [...choices,...deeper,...verses.flatMap((chapter,c)=>chapter.map((v,i)=>({id:'v'+(c+1)+'-'+(i+1),c:c+1,ref:(c+1)+':'+(i+1),q:v.q,answer:v.n,kind:'תשובה פתוחה',level:i%4===0?'בסיסי':'בינוני'})))];
for(const question of bank) {
  const firstVerse = Number(question.ref.match(/:\d+/)[0].slice(1));
  const firstChapter = Number(question.ref[0]);
  question.topic = chapters[firstChapter-1].groups.find(([a,b])=>firstVerse>=a&&firstVerse<=b)[2];
}
const byId = id => bank.find(x=>x.id===id);
const memoryLinks = [
  ['״כי מה׳ שאלתיו״ · מי אומרת ומה מוסבר בביטוי?','חנה מסבירה מדוע קראה לבנה שמואל.','1:20'],
  ['״אל הנער הזה התפללתי״ · מי אומרת ולמי?','חנה מזכירה לעלי את תפילתה כשמביאה את שמואל לשילה.','1:27'],
  ['״קשת גיבורים חתים ונכשלים אזרו חיל״ · מה הניגוד?','החזקים נחלשים והחלשים מתחזקים.','2:4'],
  ['חפני ופנחס · מהו האות ומה הקשר לתבוסה?','שניהם ימותו ביום אחד. דבר זה קורה בקרב השני.','2:34, 4:11'],
  ['״דבר ה׳ כי שומע עבדך״ · איזו דמות מדריכה כך?','עלי מדריך את שמואל לאחר שהבין שה׳ קורא לו.','3:9'],
  ['״מדן ועד באר שבע״ · מה היקף ההכרה בשמואל?','הביטוי מציין שכל ישראל הכירו בו כנביא.','3:20'],
  ['מדוע הכוונות של הזקנים להביא את הארון יוצרות אירוניה?','ציפו שהארון יושיע, ובפועל הובסו והארון נשבה.','4:3, 4:10–11'],
  ['מי היה איש בנימין?','השליח שהעביר משדה הקרב לשילה את הבשורה על המפלה.','4:12–17'],
  ['איזו בשורה חותמת את דברי השליח לעלי, ומה התוצאה?','הארון נלקח. לשמע הידיעה עלי נפל ומת.','4:17–18'],
  ['״גלה כבוד מישראל״ · מה גרם לכך לפי חתימת הפרק?','שביית ארון האלוהים. דברים אלה מסבירים את השם אי־כבוד.','4:21–22']
];
const deck = glossary.map(([word,answer,ref])=>({word,answer,ref}))
  .concat(choices.map(x=>({word:x.q,answer:x.options[x.correct],ref:x.ref})))
  .concat(memoryLinks.map(([word,answer,ref])=>({word,answer,ref})));

function persist() {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { saveAvailable=false; }
}
function reflect() {
  document.documentElement.classList.toggle('light',state.theme);
  document.documentElement.classList.toggle('large',state.large);
  document.getElementById('theme').setAttribute('aria-pressed',String(state.theme));
  document.getElementById('size').setAttribute('aria-pressed',String(state.large));
}
const doneCount = () => Object.values(state.done).filter(Boolean).length;
const meter = () => '<progress max="4" value="'+doneCount()+'"></progress> '+doneCount()+' מתוך 4 פרקים';
const cardTile = (image,title,body,extra='',cls='') => '<article class="tile '+cls+'"><img src="'+image+'" alt=""><div class="body"><h3>'+title+'</h3><p>'+body+'</p>'+extra+'</div></article>';
function home() {
  return '<section class="hero"><img src="assets/cover.webp" alt=""><div><strong class="accent">שמואל א׳ · פרקים א׳–ד׳</strong><h1>מסע בעקבות שמואל הנביא</h1><p>הכירו את הסיפור של שמואל ותרגלו התמצאות בתנ״ך פתוח.</p><div class="actions">'+btn('summary','הסיפור במילים פשוטות',true)+btn('chapter-'+state.last,'המשך ללמוד')+btn('exams','למבחני הסימולציה')+'</div></div></section>'+
  '<section class="section"><h2>ארבעת פרקי הלימוד</h2>'+meter()+'<div class="grid four">'+chapters.map((x,i)=>'<a class="tile" href="#chapter-'+(i+1)+'"><img src="'+cover(i+1)+'" alt=""><div class="body"><small>פרק '+letters[i]+(state.done[i+1]?' · הושלם':'')+'</small><h3>'+x.title+'</h3><p>'+x.subtitle+'</p></div></a>').join('')+'</div></section>'+
  '<section class="section"><h2>מה תרצה לתרגל?</h2><div class="actions">'+btn('open','ניווט בתנ״ך פתוח')+btn('cards','כרטיסיות זיכרון')+btn('practice','בנק השאלות')+btn('errors','תרגול טעויות')+btn('review','15 דקות לפני המבחן')+'</div></section>';
}
function summarySection(c, overview=false) {
  const story=plainSummary[c-1];
  const title=overview?'פרק '+letters[c-1]+' · '+story.title:'הסיפור במילים פשוטות';
  return `<section class="section paper story" id="story-${c}">
    <h2>${title}</h2>
    <p class="story-gist">${story.gist}</p>
    <div class="story-parts">${story.parts.map(([name,ref,body])=>`<section class="story-part">
      <h3>${name}</h3><p>${body}</p><span class="story-source">${refs(ref)}</span>
    </section>`).join('')}</div>
    <div class="story-notes">
      <h3>למה זה חשוב?</h3><p>${story.why}</p>
      <h3>איך זה מתחבר להמשך?</h3><p>${story.next}</p>
      <h3>מילים שכדאי להכיר</h3><p>${story.terms}</p>
    </div>
    <details><summary>בדיקת הבנה · ${story.check[0]}</summary><p>${story.check[1]}</p></details>
    ${overview?`<p class="story-source"><a href="#chapter-${c}-1">לפסוקים ולהסברים בפרק ${letters[c-1]}</a></p>`:''}
  </section>`;
}
function summaryView() {
  return heading('הסיפור במילים פשוטות','שמואל א׳, פרקים א׳–ד׳')+
  `<section class="panel story-intro"><h2>על מה הסיפור?</h2>
    <p>הכול מתחיל בחנה, שמבקשת בן ומביאה אותו לשילה. במקביל לגדילה של שמואל, בני עלי משתמשים לרעה בתפקידם. ה׳ קורא לשמואל להיות נביא ומודיע לו על מה שצפוי למשפחת עלי. לבסוף, בקרב מול הפלשתים, בני עלי מתים וארון הברית נשבה.</p>
    <nav class="actions" aria-label="פרקי הסיכום">${letters.map((letter,i)=>btn('summary-'+(i+1),'פרק '+letter)).join('')}</nav>
  </section>`+plainSummary.map((_,i)=>summarySection(i+1,true)).join('');
}
function chapter(c) {
  const x=chapters[c-1];
  return '<section class="hero"><img src="'+cover(c)+'" alt=""><div><strong class="accent">פרק '+letters[c-1]+'</strong><h1>'+x.title+'</h1><p>'+x.subtitle+'</p><div class="actions">'+btn('chapter-'+c+'-story','לסיכום הפרק',true)+btn('chapter-'+c+'-1','לפסוקים ולהסברים')+btn('practice-'+c,'תרגול הפרק')+'</div></div></section>'+
  summarySection(c)+
  '<section class="section"><h2>הפרק בתמונות</h2><p class="muted">המחשות אמנותיות מקוריות</p><div class="grid">'+x.scenes.map(([t,ref,d],i)=>cardTile(img(c,i+1),t,d,refs(ref),'scene')).join('')+'</div></section>'+
  '<section class="section paper"><h2>פסוק והסבר</h2><p>פתח כל יחידה כדי לקרוא את המקרא לצד העברית המודרנית. ראו את '+btn('sources','הערות הנוסח')+'</p>'+x.groups.map(([a,b,t])=>'<details><summary>'+t+' · פסוקים '+numeral(a)+'–'+numeral(b)+'</summary>'+verses[c-1].slice(a-1,b).map((v,i)=>'<article class="verse" id="verse-'+(a+i)+'"><span class="ref">'+labelRef(c+':'+(a+i))+'</span><blockquote>'+esc(v.v)+'</blockquote><p>'+v.n+'</p></article>').join('')+'</details>').join('')+'</section>'+
  '<section class="section"><h2>פסוקים שכדאי לדעת לאתר</h2><div class="actions">'+chapterQuotes[c-1].map(n=>btn('chapter-'+c+'-'+n,labelRef(c+':'+n))).join('')+'</div><p><strong>רעיון למחשבה</strong> · '+takeaways[c-1]+'</p><p><strong>מילים לפרק</strong> · '+glossary.filter(g=>g[2].startsWith(c+':')).slice(0,5).map(g=>g[0]).join(', ')+' · <a href="#glossary">למילון</a></p></section><div class="grid"><div class="panel"><h3>קריאה ספרותית</h3><p>'+x.focus+'</p></div><div class="panel"><h3>דיוק שכדאי לזכור</h3><p>'+x.trap+'</p></div></div>'+
  '<section class="section"><h2>בדיקת פרק קצרה</h2>'+renderQuestions([...choices.filter(q=>q.c===c),...deeper.filter(q=>q.c===c)],'chapter')+'<button data-done="'+c+'">'+(state.done[c]?'ביטול סימון ההשלמה':'סיימתי את הפרק')+'</button></section>';
}
function options(items,name) {
  return items.map((option,i)=>'<label class="option"><input type="radio" name="'+name+'" value="'+i+'"> <span>'+option+'</span></label>').join('');
}
function renderQuestions(list,prefix) {
  return list.map((q,i)=>'<fieldset data-question="'+q.id+'"><legend>'+(i+1)+'. '+q.q+'</legend><p class="muted">'+q.kind+' · '+q.level+' · פרק '+letters[q.c-1]+' · '+q.topic+'</p>'+
    (q.options?options(q.options,prefix+i):'<textarea aria-label="תשובה לשאלה '+(i+1)+'" placeholder="כתוב תשובה והוסף מראה מקום"></textarea>')+
    '<button data-check="'+q.id+'">'+(q.options?'בדיקה':'הצג תשובה לדוגמה')+'</button><div class="feedback" aria-live="polite"></div></fieldset>').join('');
}
let practiceChapter=0, practiceKind='';
function practice(c,errors) {
  const pool=errors?bank.filter(q=>state.attempts[q.id]?.status==='wrong'):bank;
  const filtered=pool.filter(q=>(!c||q.c===c)&&(!practiceKind||q.kind===practiceKind));
  return heading(errors?'תרגול טעויות':'בנק השאלות',errors?'כאן יופיעו השאלות שסימנת לחזרה או שענית עליהן באופן שגוי.':'בחר פרק וסוג שאלה. המראה מקום מופיע בבדיקה כדי שתוכל לנסות לאתר אותו בעצמך.')+
    (!errors?'<div class="bar"><label>פרק <select id="practice-chapter"><option value="0">כולם</option>'+letters.map((l,i)=>'<option value="'+(i+1)+'" '+(i+1===c?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label>סוג <select id="practice-kind"><option value="">הכול</option>'+[...new Set(bank.map(q=>q.kind))].map(k=>'<option '+(practiceKind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><span>'+filtered.length+' שאלות</span></div>':'')+
    (filtered.length?renderQuestions(filtered,'bank'):'<p>אין שאלות בתצוגה הזאת.</p>');
}
function checkQuestion(button) {
  const q=byId(button.dataset.check);
  const field=button.closest('fieldset');
  const feedback=field.querySelector('.feedback');
  const chosen=field.querySelector('input:checked');
  if(q.options&&!chosen){feedback.textContent='בחר תשובה תחילה.';return;}
  if(q.options) state.attempts[q.id]={status:+chosen.value===q.correct?'correct':'wrong'};
  const status=q.options?(+chosen.value===q.correct?'תשובה נכונה. ':'התשובה הנכונה היא '+q.options[q.correct]+'. '):'';
  feedback.innerHTML='<div class="result">'+status+q.answer+' · '+refs(q.ref)+(q.options?'':'<div class="actions"><button data-mark="correct" data-id="'+q.id+'">ידעתי</button><button data-mark="wrong" data-id="'+q.id+'">צריך לחזור</button></div>')+'</div>';
  persist();
}
function glossaryView() {
  return heading('מילון מקראי','חפש מילה, פירוש או סצנה. אחר כך נסה את תרגול ההתאמה.')+'<label>חיפוש במילון <input type="search" id="gloss-search" placeholder="למשל מורה, חלב או חזון"></label><div id="gloss-list"></div>'+
  '<section class="section"><h2>התאמה לפירוש</h2><p>בחר את הפירוש הנכון לכל ביטוי.</p>'+renderQuestions(choices.filter(q=>q.kind==='התאמת ביטוי'||q.kind==='התאמת דמות'),'gloss')+
  [0,7,13,24,37,44].map((n,i)=>{const g=glossary[n];return '<fieldset><legend>'+g[0]+'</legend><label>פירוש <select data-match="'+n+'"><option value="">בחרו</option>'+[n,n+1,n>0?n-1:4].sort((a,b)=>(a%3)-(b%3)).map(j=>'<option value="'+j+'">'+glossary[j][1]+'</option>').join('')+'</select></label><p class="feedback" aria-live="polite"></p></fieldset>';}).join('')+'</section>';
}
function updateGloss(value='') {
  const term=normalize(value);
  document.getElementById('gloss-list').innerHTML='<div class="grid">'+glossary.filter(g=>normalize(g.join(' ')).includes(term)).map(([word,meaning,ref,context])=>'<article class="panel"><h3>'+word+'</h3><p>'+meaning+'</p><p><strong>בסיפור</strong> · '+context+'</p><details><summary>דוגמה מתוך המקרא</summary><p>'+esc(getVerse(ref).v)+'</p></details>'+refs(ref)+'</article>').join('')+'</div>';
}
function getVerse(ref){const [c,v]=ref.split(':');return verses[c-1][v-1];}
function verseSearch(value) {
  const term=normalize(value);
  const results=term?verses.flatMap((group,c)=>group.flatMap((v,i)=>normalize(v.v).includes(term)||normalize(v.n).includes(term)?[[c+1,i+1,v]]:[])):[];
  document.getElementById('verse-results').innerHTML=term?(results.length?results.map(([c,i,v])=>'<article class="panel">'+refs(c+':'+i)+'<p>'+esc(v.v)+'</p><small>'+v.n+'</small></article>').join(''):'<p>לא נמצאו פסוקים. נסה מילה קצרה יותר.</p>'):'';
}
function openBible() {
  return heading('תנ״ך פתוח','אתר פסוק, קרא את סביבתו ובנה תשובה שמבוססת עליו.')+
    '<div class="grid four">'+chapters.map((x,c)=>'<article class="panel"><h3>פרק '+letters[c]+'</h3>'+x.groups.map(([a,b,title])=>'<p>'+refs((c+1)+':'+a+'–'+b)+' · '+title+'</p>').join('')+'</article>').join('')+'</div>'+
    '<section class="section"><h2>חיפוש בכל הפסוקים</h2><label>מילה או ביטוי <input type="search" id="verse-search" placeholder="למשל ארון, חנה או מעיל"></label><div id="verse-results"></div></section>'+
    '<section class="section paper"><h2>כך נראית תשובה מלאה</h2><p><strong>שאלה</strong> · מה מעיד שעלי חרד לגורל הארון?</p><p><strong>חלשה</strong> · הוא דאג.</p><p><strong>חלקית</strong> · היה לעלי חשוב מה קרה לארון והוא חיכה ליד הדרך.</p><p><strong>מלאה</strong> · עלי ישב ליד הדרך וחיכה, כי ״היה לבו חרד על ארון האלהים״ (שמואל א׳, ד׳, יג). הכתוב מציין במפורש שהארון היה מוקד דאגתו.</p><p><strong>שיטה</strong> · ענה במילים שלך, הבא ראיה קצרה וציין ספר, פרק ופסוק.</p></section>'+
    '<section class="section"><h2>אימון עם תנ״ך מודפס</h2><p>הכן את התנ״ך המודפס. נסה למצוא כל תשובה לפני פתיחת הפתרון.</p><button id="open-timer">הפעל 90 שניות</button> <output id="open-clock" aria-live="polite"></output>'+
    [['חפש את הביטוי ״ומורה לא יעלה על ראשו״. מי מדברת ולמי?','1:11','חנה מדברת אל ה׳ בנדר שלה.'],['אתר ״ודבר ה׳ היה יקר״ והסבר את ההקשר.','3:1','שמואל משרת אצל עלי, והנבואה נדירה באותה תקופה.'],['מצא את הרגע שבו מתברר שהארון נשבה. האם הוא קודם לבשורת השליח לעלי?','4:11','כן. המספר מספר על השבייה בד יא. השליח מודיע עליה לעלי בד יז.'],['אתר את האות על חפני ופנחס, ורשום מראה מקום מדויק.','2:34','שמואל א׳, ב׳, לד. שניהם ימותו ביום אחד.']].map(([q,r,a])=>'<details><summary>'+q+'</summary><p>'+a+' '+refs(r)+'</p></details>').join('')+'</section>';
}
function characters() {
  return heading('מפת הדמויות','הפורטרטים הם המחשה אמנותית. תכונות הדמויות מוסקות ממעשיהן או מתיאור המספר.')+
  '<div class="grid four">'+people.map(([name,identity,desc,ref],i)=>cardTile('assets/portrait-'+(i+1)+'.webp',name,'<strong>'+identity+'</strong><br>'+desc,refs(ref),'portrait')).join('')+'</div>'+
  '<section class="section"><h2>קשרים משפחתיים וקשרי הדרכה</h2><div class="grid"><div class="panel"><h3>משפחת אלקנה</h3><p>אלקנה וחנה ← שמואל, ולימים שלושה בנים ושתי בנות נוספים.</p><p>אלקנה ופנינה ← בנים ובנות ששמותיהם לא נמסרו.</p>'+refs('1:2–4, 2:21')+'</div><div class="panel"><h3>משפחת עלי</h3><p>עלי ← חפני ופנחס.</p><p>פנחס ואשתו ← אי־כבוד.</p>'+refs('1:3, 4:19–21')+'</div><div class="panel"><h3>קשרים בשילה</h3><p>חנה מוסרת את שמואל לעלי. עלי מדריך את שמואל. איש האלוהים מוכיח את עלי, ושמואל מוסר לו את הנבואה שקיבל.</p>'+refs('1:25–28, 2:27–29, 3:8–18')+'</div></div></section>'+
  '<section class="section"><h2>מפת התמצאות סכמטית</h2><div class="map"><div><strong>הר אפרים</strong><br>הרמתיים צופים / הרמה · בית אלקנה (א א, יט).</div><div><strong>שילה</strong><br>מקום העלייה לזבח ומקומו של הארון לפני הקרב (א ג, ד ג–ד).</div><div class="coast"><strong>ממערב לאזור ההר</strong><br>אזורי הפלשתים במישור החוף. אפק היא מחנה הפלשתים בסיפור (ד א).</div><div class="unknown"><strong>שדה הקרב</strong><br>ישראל באבן העזר, פלשתים באפק. קיימות הצעות לזיהוי האתרים. התרשים מציג את היחסים בסיפור ללא קנה מידה או נקודות ציון.</div></div></section>';
}
function makeCards(reset=false) {
  const c=+(document.getElementById('card-filter')?.value||0);
  const weak=document.getElementById('weak')?.checked;
  cardDeck=deck.map((_,i)=>i).filter(i=>(!c||deck[i].ref.startsWith(c+':'))&&(!weak||state.cards[i]==='weak'));
  if(reset) cardIndex=0;
  cardFlipped=false;
  drawCard();
}
function drawCard() {
  const i=cardDeck[cardIndex];
  const card=deck[i];
  const host=document.getElementById('card-host');
  host.innerHTML=card?'<div class="panel flash"><small>'+(cardIndex+1)+' / '+cardDeck.length+' · '+(cardFlipped?'פירוש או תשובה':'ביטוי או שאלה')+'</small><h2>'+esc(cardFlipped?card.answer:card.word)+'</h2>'+(cardFlipped?refs(card.ref):'')+'</div>'+
  '<div class="actions"><button id="flip-card" class="primary">הפוך כרטיסייה</button><button id="next-card">הבאה</button><button data-card="known">יודע</button><button data-card="weak">צריך לחזור</button></div>':'<p>אין כרטיסיות בסינון הזה.</p>';
}
function cardsView() {
  return heading('כרטיסיות זיכרון','ענה לעצמך, הפוך את הכרטיסייה וסמן מה כדאי לחזור עליו.')+'<div class="bar"><label>פרק <select id="card-filter"><option value="0">כולם</option>'+letters.map((l,i)=>'<option value="'+(i+1)+'">'+l+'</option>').join('')+'</select></label><label><input id="weak" type="checkbox"> רק כרטיסיות לחזרה</label><button id="shuffle">ערבב</button></div><div id="card-host"></div>';
}
function examsView() {
  return heading('מבחני סימולציה','פתח תנ״ך מודפס ובחר מבחן. לאחר ההגשה אפשר לעבור על הפתרונות ולבדוק תשובות פתוחות לפי המחוון.')+
    '<div class="grid">'+exams.map((e,i)=>'<article class="panel"><small>מבחן '+(i+1)+' · '+e.minutes+' דקות · 100 נקודות</small><h2>'+e.title+'</h2>'+btn('exam-'+(i+1),'פתיחת מבחן',true)+' '+btn('solution-'+(i+1),'פתרונות ומחוון')+' <p><a href="Practice-Exam-'+(i+1)+'.pdf" target="_blank">גרסת PDF להדפסה</a></p>'+(state.scores[i+1]?'<p>תוצאה אחרונה: '+scoreText(state.scores[i+1])+'</p>':'')+'</article>').join('')+'</div>';
}
function examView(n,solution=false) {
  const e=exams[n-1];
  examSubmitted=solution;
  examSeconds=e.minutes*60;
  return heading(e.title,e.minutes+' דקות · תנ״ך פתוח · 100 נקודות')+
    (solution?'':'<div class="actions no-print"><button id="exam-timer">הפעל טיימר</button><output id="exam-clock"></output><a class="btn" href="Practice-Exam-'+n+'.pdf" target="_blank">שאלון נקי להדפסה</a></div>')+
    '<p class="print-only">שם: ____________________ תאריך: ____________________</p><form id="exam-form" data-exam="'+n+'">'+e.items.map(([points,ref,q,answer,rubric],i)=>'<fieldset><legend>'+(i+1)+'. '+q+' ('+points+' נק׳)</legend>'+
      (Array.isArray(answer)?options(answer,'exam-'+i):'<textarea aria-label="תשובה לשאלה '+(i+1)+'"></textarea>')+
      '<div class="exam-feedback no-print">'+(solution?examAnswer(points,ref,answer,rubric,i,false):'')+'</div></fieldset>').join('')+
    (solution?'':'<div class="actions"><button class="primary" type="submit">הגש מבחן</button></div><section id="exam-results" aria-live="polite"></section>')+'</form>';
}
function examAnswer(points,ref,answer,rubric,i,canScore) {
  return '<div class="result"><strong>פתרון</strong> · '+(Array.isArray(answer)?answer[rubric]:answer)+' · '+refs(ref)+(!Array.isArray(answer)?'<p><strong>מחוון</strong> · '+rubric+'</p>'+(canScore?'<label>נקודות לאחר בדיקה ידנית <input aria-label="ניקוד ידני לשאלה '+(i+1)+'" data-points="'+i+'" type="number" min="0" max="'+points+'" step="1"></label>':''):'')+'</div>';
}
function scoreText(s) {
  return s.manual===null?'סגורות '+s.closed+' מתוך '+s.maxClosed+' · פתוחות ממתינות לבדיקה':(s.closed+s.manual)+' מתוך 100';
}
function submitExam(form) {
  if(examSubmitted)return;
  const n=+form.dataset.exam;
  const e=exams[n-1];
  let closed=0,maxClosed=0;
  const data=new FormData(form);
  for(const [i,[points,ref,q,answer,rubric]] of e.items.entries()){
    const input=form.elements['exam-'+i];
    const field=form.querySelectorAll('fieldset')[i];
    const selected=data.get('exam-'+i);
    if(Array.isArray(answer)){
      maxClosed+=points;
      if(selected!==null&&+selected===rubric)closed+=points;
      [...input].forEach(x=>x.disabled=true);
    } else field.querySelector('textarea').readOnly=true;
    field.querySelector('.exam-feedback').innerHTML=(Array.isArray(answer)?'<p>'+((selected!==null&&+selected===rubric)?'נכון · '+points+' נקודות':selected===null?'ללא תשובה':'תשובה שגויה')+'</p>':'')+examAnswer(points,ref,answer,rubric,i,true);
  }
  examSubmitted=true;
  clearInterval(interval);
  document.getElementById('exam-timer').disabled=true;
  form.querySelector('[type=submit]').disabled=true;
  state.scores[n]={closed,maxClosed,manual:null};persist();
  updateExamScore(n);
}
function updateExamScore(n) {
  const score=state.scores[n];
  const fields=Array.from(main.querySelectorAll('[data-points]'));
  score.manual=fields.every(x=>x.value!==''&&x.validity.valid)?fields.reduce((sum,x)=>sum+Number(x.value),0):null;
  document.getElementById('exam-results').innerHTML='<div class="panel"><h2>תוצאת המבחן</h2><p>'+scoreText(score)+'</p><p>בדוק את התשובות הפתוחות בעזרת המחוונים והזן ניקוד לכל שאלה.</p></div>';
  persist();
}
function reviewView() {
  return heading('15 דקות לפני המבחן','מסלול קצר לסגירת פערים. גרסת ההדפסה מסודרת בשני עמודים לפחות.')+
  '<div class="actions no-print"><button data-print>הדפס דף חזרה</button><a class="btn" href="Review-A4.pdf" target="_blank">פתח PDF</a></div><section class="section"><h2>ארבעת הפרקים במבט אחד</h2><ol class="timeline">'+chapters.map((x,c)=>'<li><strong>'+letters[c]+' · '+x.title+'</strong><p>'+x.groups.map(g=>g[3]).join(' ')+'</p></li>').join('')+'</ol>'+
  '<h2>דמויות ומספרים</h2><p>חנה, אלקנה ופנינה במשפחת אלקנה. שמואל משרת ואז נעשה נביא. עלי הוא אביהם של חפני ופנחס. אשת פנחס היא אמו של אי־כבוד.</p><p>אחרי הקדשת שמואל נולדו לחנה עוד 3 בנים ו־2 בנות (ב כא). לפני ההדרכה של עלי נשמעות 3 קריאות, ואחריה נשמעת הרביעית (ג ד–י). בקרבות נופלים כ־4,000 ואז 30,000 (ד ב, י). עלי בן 98 ושפט 40 שנה (ד טו, יח).</p></section>'+
  '<section class="section print-page"><h2>פסוקי מפתח</h2>'+['1:11','1:20','2:4','2:34','3:10','3:13','4:18','4:22'].map(r=>'<p><strong>'+labelRef(r)+'</strong> · '+esc(getVerse(r).v)+'</p>').join('')+
  '<h2>השוואות שחוזרות בתרגול</h2><table><thead><tr><th>נושא</th><th>מה לזכור</th></tr></thead><tbody>'+comparisons.map(([t,r,d])=>'<tr><th>'+t+'</th><td>'+d+' <small>'+r+'</small></td></tr>').join('')+'</tbody></table>'+
  '<h2>מילים קשות ודיוקים</h2><p>מורה = תער. יקר = נדיר בהקשר הנבואה. חלב = שומן שמיועד להקטרה. אפוד בד = בגד שירות. אי־כבוד = שם שמקושר לגלות הכבוד לאחר שביית הארון.</p><ul>'+chapters.map(x=>'<li>'+x.trap+'</li>').join('')+'</ul><p><strong>תשובה מלאה</strong> · ענה לעניין, הבא ציטוט קצר והוסף מראה מקום.</p></section>'+
  '<section class="section no-print"><h2>מיומנויות ספרות והבנה</h2><div class="grid">'+skills.map(([n,d,e,q])=>'<article class="panel"><h3>'+n+'</h3><p>'+d+'</p><p>'+e+'</p><strong>נסה בעצמך</strong><p>'+q+'</p></article>').join('')+'</div></section>'+
  '<section class="section no-print"><h2>תוכנית לימוד</h2><p><strong>מסלול רגיל</strong> · מפגש של 20–25 דקות לכל פרק: תמונות וסיפור, קריאת שתי יחידות, השלמת הפסוקים ותרגול קצר. במפגש הבא, חמש דקות חזרה לפני שממשיכים. סיים בסימולציה ובתיקון טעויות.</p><p><strong>מסלול מרוכז</strong> · 15 דקות דף חזרה, 20 דקות איתור בתנ״ך מודפס ושאלות משני פרקים קשים, ואז סימולציה מלאה ותיקון לפי המחוון.</p></section>';
}
function progressView() {
  const history=bank.filter(q=>state.attempts[q.id]);
  const stats=list=>{const total=list.length;const right=list.filter(q=>state.attempts[q.id].status==='correct').length;return total?right+'/'+total+' · '+Math.round(right/total*100)+'%':'טרם תורגל';};
  const weak=history.filter(q=>state.attempts[q.id].status==='wrong');
  const topics=[...new Set(history.map(q=>q.kind))];
  const strong=[...new Set(history.map(q=>q.topic))].filter(t=>history.filter(q=>q.topic===t).every(q=>state.attempts[q.id].status==='correct'));
  const weakTopics=[...new Set(weak.map(q=>q.topic))];
  return heading('התקדמות ופינת הורה','תוצאות שאלות פתוחות משקפות בדיקה עצמית או ניקוד ידני לפי מחוון.')+
  '<div class="grid"><div class="panel"><h3>השלמת פרקים</h3>'+meter()+'<p>'+Math.round(doneCount()/4*100)+'% מהפרקים סומנו כהושלמו.</p>'+btn('chapter-'+(letters.findIndex((_,i)=>!state.done[i+1])+1||state.last),'המשך ללמוד')+'</div>'+
  '<div class="panel"><h3>תרגול לפי פרק</h3>'+letters.map((x,i)=>'<p>'+x+' · '+stats(history.filter(q=>q.c===i+1))+'</p>').join('')+'</div>'+
  '<div class="panel"><h3>תרגול לפי סוג שאלה</h3>'+(topics.length?topics.map(t=>'<p>'+t+' · '+stats(history.filter(q=>q.kind===t))+'</p>').join(''):'<p>התוצאות יופיעו אחרי התרגול הראשון.</p>')+'</div>'+
  '<div class="panel"><h3>המבחנים</h3>'+exams.map((e,i)=>'<p>'+e.title+' · '+(state.scores[i+1]?scoreText(state.scores[i+1]):'טרם הוגש')+'<br>'+btn('exam-'+(i+1),'שאלון')+' '+btn('solution-'+(i+1),'מחוון')+'</p>').join('')+'</div></div>'+
  '<section class="section"><h2>חזרה ממוקדת</h2><p>נושאים שענית בהם נכון עד כה: '+(strong.join(', ')||'הנתונים יופיעו אחרי תרגול')+'.</p><p>שאלות לחזרה: '+weak.length+(weakTopics.length?' · '+weakTopics.join(', '):'')+'.</p>'+(weak.length?btn('errors','תרגל את השאלות לחזרה',true):btn('practice','פתח את בנק השאלות',true))+'</section>'+
  '<section class="section"><h2>דגשים מהמחברת</h2><p>הנחיית המורה היא לחזור עם התנ״ך והמחברת. אפשר להוסיף כאן את נושאי השיעור מתוך המחברת של התלמיד.</p><textarea id="notes" aria-label="דגשים מהמחברת">'+esc(state.notes)+'</textarea><div class="actions"><button id="export">ייצא התקדמות</button><label for="import">ייבא התקדמות <input type="file" id="import" accept=".json,application/json"></label></div><output id="state-feedback">'+(saveAvailable?'':'הדפדפן חוסם שמירה מקומית. אפשר לייצא את ההתקדמות לפני הסגירה.')+'</output></section>';
}
function sources() {
  return heading('מקורות והערות')+
  '<section class="panel"><h2>המקרא</h2><p>נוסח מקרא על פי המסורה, דרך ספריא, ברישיון CC BY-SA. הטקסט הועתק לכל 107 הפסוקים. הוסרו תגיות HTML וסימוני סוף פרשה, וסימוני קרי וכתיב קיימים מוצגים בסוגריים כאשר המקור סיפק אותם. ההסברים בעברית מודרנית נכתבו למדריך.</p><p>'+[1,2,3,4].map(c=>'<a href="https://www.sefaria.org/I_Samuel.'+c+'?lang=he">ספריא · פרק '+letters[c-1]+'</a>').join(' · ')+'</p><p><a href="https://he.wikisource.org/wiki/מקרא_על_פי_המסורה/נביאים">מקרא על פי המסורה · ויקיטקסט</a> · <a href="https://mechon-mamre.org/i/t/t08a01.htm">מכון ממרא · השוואת נוסח</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">רישיון הנוסח CC BY-SA</a></p></section>'+
  '<section class="section panel"><h2>פרשנות וקריאה חינוכית</h2><p><strong>מנה אחת אפים</strong> · בהסבר נבחרה ״מנה מיוחדת״ בעקבות רש״י ומצודת דוד. זהו פירוש לביטוי, ולא ציון של משקל או כמות מדודה. <a href="https://he.wikisource.org/wiki/קטגוריה:שמואל_א_א_ה">ויקיטקסט · פירושי א ה</a></p><p><strong>היחס לארון</strong> · במרכז התרגול עומדת הקריאה שלפיה ישראל ציפו לניצחון מעצם נוכחות הארון. זו מסקנה העולה מן הרצף ד ג–יא. <a href="https://www.hatanakh.com/sites/default/files/%D7%A7%D7%94%D7%99%D7%9C%D7%95%D7%AA%20%D7%9C%D7%95%D7%9E%D7%93%D7%AA%20-%20%D7%94%D7%99%D7%97%D7%A1%20%D7%9C%D7%90%D7%A8%D7%95%D7%9F%20%D7%94%27%20-%20%D7%93%D7%A3%20%D7%94%D7%A0%D7%97%D7%99%D7%99%D7%94.pdf">הרצוג · דף למנחה</a></p><p><strong>מפת האתרים</strong> · המפה סכמטית. <a href="https://kotar.cet.ac.il/KotarApp/Index/Chapter.aspx?nBookID=95651882&amp;nTocEntryID=95661309">אנציקלופדיה מקראית · אפק</a></p><p>המחשות המקרא והפורטרטים נוצרו עבור הערכה. פרטי הביגוד, המבנים והפנים הם בחירות אמנותיות.</p></section>';
}
function route() {
  const hash=location.hash.slice(1)||'home';
  clearInterval(interval);
  const [page,first,second]=hash.split('-');
  const c=+first;
  let anchor;
  if(page==='chapter'&&c>=1&&c<=4){
    state.last=c;persist();
    main.innerHTML=chapter(c);
    if(second){
      const verse=document.getElementById('verse-'+Number(second));
      if(verse){verse.closest('details').open=true;verse.classList.add('marked');anchor=verse;}
      if(second==='story')anchor=document.getElementById('story-'+c);
    }
  } else if(page==='practice'||page==='errors'){
    practiceChapter=c>=1&&c<=4?c:0;
    main.innerHTML=practice(practiceChapter,page==='errors');
  } else if((page==='exam'||page==='solution')&&exams[c-1]) main.innerHTML=examView(c,page==='solution');
  else {
    const pages={home,summary:summaryView,open:openBible,exams:examsView,cards:cardsView,glossary:glossaryView,characters,review:reviewView,progress:progressView,sources};
    main.innerHTML=(Object.hasOwn(pages,page)?pages[page]:home)();
    if(page==='glossary')updateGloss();
    if(page==='cards')makeCards(true);
    if(page==='summary'&&c>=1&&c<=4)anchor=document.getElementById('story-'+c);
  }
  document.querySelectorAll('.nav a').forEach(a=>{
    const selected=a.hash==='#'+(page==='chapter'?'chapter-'+c:page==='exam'||page==='solution'?'exams':page);
    a.classList.toggle('active',selected);
    if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  if(anchor)requestAnimationFrame(()=>anchor.scrollIntoView());
  else window.scrollTo(0,0);
}
function countdownTimer(button,clock,seconds) {
  clearInterval(interval);
  const end=Date.now()+seconds*1000;
  button.disabled=true;
  const tick=()=>{
    const left=Math.max(0, Math.ceil((end-Date.now())/1000));
    clock.textContent=left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'הזמן הסתיים';
    if(!left){clearInterval(interval);button.disabled=false;}
  };
  tick();interval=setInterval(tick,250);
}
function exportState() {
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,...state},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Bible-Study-Progress.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function validateImport(data) {
  if(!data||data.version!==1||typeof data.notes!=='string'||!Number.isInteger(data.last)||data.last<1||data.last>4) throw Error('invalid');
  const assertEntries=(object,test)=>{if(!object||typeof object!=='object'||Array.isArray(object)||Object.entries(object).some(([k,v])=>!test(k,v)))throw Error('invalid');};
  assertEntries(data.done,(k,v)=>/^[1-4]$/.test(k)&&typeof v==='boolean');
  assertEntries(data.cards,(k,v)=>/^\d+$/.test(k)&&+k<deck.length&&['known','weak'].includes(v));
  assertEntries(data.attempts,(k,v)=>byId(k)&&v&&['correct','wrong'].includes(v.status));
  assertEntries(data.scores,(k,v)=>/^[1-3]$/.test(k)&&v&&Number.isInteger(v.maxClosed)&&v.maxClosed===exams[k-1].items.filter(item=>Array.isArray(item[3])).reduce((s,item)=>s+item[0],0)&&Number.isInteger(v.closed)&&v.closed>=0&&v.closed<=v.maxClosed&&(v.manual===null||Number.isInteger(v.manual)&&v.manual>=0&&v.manual<=100-v.maxClosed));
  const {done,attempts,cards,scores,notes,last,theme,large}=data;
  return {done,attempts,cards,scores,notes,last,theme:theme===true,large:large===true};
}
document.getElementById('size').onclick=()=>{state.large=!state.large;persist();reflect();};
document.getElementById('theme').onclick=()=>{state.theme=!state.theme;persist();reflect();};
main.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b)return;
  if(b.dataset.done){state.done[b.dataset.done]=!state.done[b.dataset.done];b.textContent=state.done[b.dataset.done]?'ביטול סימון ההשלמה':'סיימתי את הפרק';persist();}
  if(b.dataset.check)checkQuestion(b);
  if(b.dataset.mark){state.attempts[b.dataset.id]={status:b.dataset.mark};persist();b.parentElement.textContent=b.dataset.mark==='correct'?'סומן שידעת.':'נשמר לתרגול טעויות.';}
  if(b.id==='flip-card'){
    cardFlipped=!cardFlipped;drawCard();document.getElementById('flip-card')?.focus();
  }
  if(b.id==='next-card'||b.dataset.card){
    if(b.dataset.card){state.cards[cardDeck[cardIndex]]=b.dataset.card;persist();}
    if(b.dataset.card==='known'&&document.getElementById('weak').checked)makeCards(true);
    else{cardIndex=(cardIndex+1)%cardDeck.length;cardFlipped=false;drawCard();}
    document.getElementById('next-card')?.focus();
  }
  if(b.id==='shuffle'){
    for(let i=cardDeck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cardDeck[i],cardDeck[j]]=[cardDeck[j],cardDeck[i]];}
    cardIndex=0;cardFlipped=false;drawCard();
  }
  if(b.id==='export')exportState();
  if(b.id==='open-timer')countdownTimer(b,document.getElementById('open-clock'),90);
  if(b.id==='exam-timer')countdownTimer(b,document.getElementById('exam-clock'),examSeconds);
  if(b.hasAttribute('data-print'))window.print();
});
main.addEventListener('submit',event=>{
  if(event.target.id==='exam-form'){event.preventDefault();submitExam(event.target);}
});
main.addEventListener('input',event=>{
  const x=event.target;
  if(x.id==='gloss-search')updateGloss(x.value);
  if(x.id==='verse-search')verseSearch(x.value);
  if(x.id==='notes'){state.notes=x.value;persist();}
  if(x.hasAttribute('data-points'))updateExamScore(+x.form.dataset.exam);
});
main.addEventListener('change',async event=>{
  const x=event.target;
  if(x.id==='practice-chapter'){const next=+x.value;location.hash=next?'practice-'+next:'practice';}
  if(x.id==='practice-kind'){practiceKind=x.value;main.innerHTML=practice(practiceChapter,false);document.getElementById('practice-kind').focus();}
  if(x.id==='card-filter'||x.id==='weak')makeCards(true);
  if(x.hasAttribute('data-match'))x.closest('fieldset').querySelector('.feedback').textContent=x.value===''?'':+x.value===+x.dataset.match?'נכון!':'נסה שוב.';
  if(x.id==='import'&&x.files[0]){
    try{state=validateImport(JSON.parse(await x.files[0].text()));persist();reflect();route();document.getElementById('state-feedback').textContent='ההתקדמות יובאה.';}
    catch{document.getElementById('state-feedback').textContent='הקובץ אינו קובץ התקדמות תקין של המערכת.';}
  }
});
window.addEventListener('hashchange',()=>{route();main.focus({preventScroll:true});});
reflect();
route();
