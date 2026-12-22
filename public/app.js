const el=document.querySelector('#app');
const tr=(ru,en)=>lang==='en'?en:ru;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=()=>lang==='en'?enGroups.map((g,i)=>({...g,icon:groups[i].icon})):groups;
const P=()=>lang==='en'?enPersonal:personal;
const C=()=>lang==='en'?enClose:closeSets;
let lang=localStorage.getItem('rs-lang')||'ru';
let page='home',selected=null,detail=false,tab='summary',group=0,mode='profile',guest=null,inviteToken=null,inviteLink='',auth=null,config={},loading=false,aiText='',deck=0,game=null;
let demo=loadDemo(),cloud={profile:{},spaces:[]};
const profile=()=>auth?cloud.profile:demo.profile;
const spaces=()=>auth?cloud.spaces:demo.spaces;
const space=()=>spaces().find(s=>s.id===selected);
const role=s=>s?.role||'owner';
const mine=s=>role(s)==='owner'?(s?.owner||{}):(s?.partner||{});
const other=s=>role(s)==='owner'?(s?.partner||{}):(s?.owner||{});
const uid=()=>crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2);
function loadDemo(){try{return JSON.parse(localStorage.getItem('rs-demo-v1'))||{profile:{},spaces:[]}}catch{return{profile:{},spaces:[]}}}
function saveDemo(){localStorage.setItem('rs-demo-v1',JSON.stringify(demo));}
const count=o=>Object.values(o?.answers||{}).filter(x=>Number.isInteger(x.choice)).length;
const bioCount=o=>Object.values(o?.bio||{}).filter(v=>v?.trim()).length;
const total=24;
function toast(msg){let e=document.querySelector('#toast');e.className='toast';e.textContent=msg;clearTimeout(window.tt);window.tt=setTimeout(()=>{e.className='';e.textContent=''},3500)}
function busy(v){loading=v;render()}
const link=(p,label,cl='btn')=>'<button class="'+cl+'" data-go="'+p+'">'+h(label)+'</button>';
const act=(a,label,cl='btn',data='')=>'<button class="'+cl+'" data-action="'+a+'" '+data+'>'+h(label)+'</button>';
const title=(t,s='')=>'<h1 class="page-title">'+h(t)+'</h1>'+(s?'<p class="sub">'+h(s)+'</p>':'');
const section=(t,extra='')=>'<div class="section-title"><h2>'+h(t)+'</h2>'+extra+'</div>';
const bar=(n,d=total)=>'<div class="bar" aria-label="'+n+' / '+d+'"><span style="width:'+Math.min(100,n/d*100)+'%"></span></div>';
const badge=(s,cl='')=>'<span class="pill '+cl+'">'+h(s)+'</span>';
const field=(label,name,value='',type='text',attrs='')=>'<div class="field"><label for="'+name+'">'+h(label)+'</label><input id="'+name+'" name="'+name+'" type="'+type+'" value="'+h(value)+'" '+attrs+'></div>';
const area=(label,name,value='',placeholder='')=>'<div class="field"><label for="'+name+'">'+h(label)+'</label><textarea id="'+name+'" name="'+name+'" placeholder="'+h(placeholder)+'" maxlength="2000">'+h(value)+'</textarea></div>';
const navItems=()=>[['home','home',tr('Главная','Home')],['partners','people',tr('Связи','Connections')],['connection','cards',tr('Карты','Cards')],['profile','user',tr('Профиль','Profile')]];
// Compact, semantic icon glyphs with CSS geometry; no icon-font dependency.
const icon=(name)=>'<span class="ui-icon ui-'+name+'" aria-hidden="true"></span>';
function navHTML(){let active=page==='compat'||page==='journal'||page==='astro'?'partners':page;return navItems().map(([p,i,t])=>'<button class="nav '+(active===p?'active':'')+'" data-go="'+p+'">'+icon(i)+'<span>'+h(t)+'</span></button>').join('')}
function brand(){return '<span class="brandname">relationship<span class="brand-dot">.</span></span>'}
function currentName(){return profile().name||tr('Ты','You')}
function partnerName(s){return role(s)==='owner'?(s?.label||tr('Партнёр','Partner')):(other(s).name||tr('Партнёр','Partner'))}
function selectList(){return spaces().length?'<div class="field selectline"><label for="select-space">'+tr('Пространство пары','Relationship space')+'</label><select id="select-space" data-select="space">'+spaces().map(s=>'<option value="'+h(s.id)+'" '+(s.id===selected?'selected':'')+'>'+h(partnerName(s))+'</option>').join('')+'</select></div>':''}
function emptySpace(){return '<div class="card empty"><div class="glyph">◎</div><h3>'+tr('Создай пространство пары','Create a relationship space')+'</h3><p>'+tr('Добавь человека, чтобы начать знакомство или сравнить ответы.','Add someone to start getting to know each other or compare answers.')+'</p>'+link('partners',tr('К моим связям','My connections'))+'</div>'}
function render(){
 if(loading){el.innerHTML='<div class="authwrap card" style="margin:24px"><h2>'+tr('Загружаем пространство…','Loading your space…')+'</h2></div>';return;}
 if(!selected||!space())selected=spaces()[0]?.id||null;
 const s=space();
 const content=inviteToken&&page==='invite'?invitePage():({home:home,partners:partners,connection:connection,compat:compat,profile:profilePage,questions:questionPage,astro:astroPage,journal:journalPage,auth:authPage,game:gamePage,invite:invitePage})[page]?.()||home();
 const showNav=!['game','invite','auth'].includes(page);
 el.innerHTML='<div class="shell"><aside class="sidebar"><div class="brand">'+brand()+'</div><div class="navgroup">'+navHTML()+'</div><div class="sidefoot">'+tr('Пространство для диалога','A space for conversation')+'<br><button class="back" data-go="profile">'+tr('Настройки и приватность','Settings & privacy')+'</button></div></aside><main class="main page-'+page+'"><div class="header"><div class="mobilebrand">'+brand()+'</div><div class="smallhead">'+tr('Личное пространство','Your space')+'</div><div class="right"><button class="icon-btn" data-action="language" aria-label="Change language">'+(lang==='ru'?'EN':'RU')+'</button>'+(auth?'<button class="avatar" data-go="profile" aria-label="'+tr('Профиль','Profile')+'">'+h(currentName()[0].toUpperCase())+'</button>':link('auth',tr('Войти','Sign in'),'btn small ghost'))+'</div></div>'+(!auth&&showNav?'<div class="notice">'+tr('Демо · только вымышленные ответы. Данные остаются в браузере.','Demo · use fictional answers only. Data stays in this browser.')+'</div>':'')+content+'<div class="footer-note">'+tr('Вопросы — для диалога, не для диагностики. Ответить или пропустить — всегда твой выбор.','Questions support dialogue, not diagnosis. Answer or skip whenever you choose.')+'</div></main>'+(showNav?'<nav class="bottom-nav" aria-label="'+tr('Навигация','Navigation')+'">'+navHTML()+'</nav>':'')+'</div>';
}
function home(){
 const p=profile(),s=space();
 return '<section class="hero home-hero"><div class="hero-copy"><h1>'+tr('Узнавайте друг друга глубже','Get to know each other deeply')+'</h1><p>'+tr('Что важно вам обоим?','What matters to both of you?')+'</p>'+link('connection',tr('Начать разговор','Start a conversation'),'btn primary hero-cta')+'</div><img class="hero-sculpture" src="/assets/connection.webp" alt="" fetchpriority="high"></section>'+
 section(tr('Мои связи','My connections'),spaces().length?link('partners',tr('Все','View all'),'btn small text-btn'):'')+
 (s?partnerRow(s):'<div class="connection-empty"><span class="paired-avatars"><span>+</span><span>'+icon('user')+'</span></span><div><strong>'+tr('Создайте первую связь','Create your first connection')+'</strong><p>'+tr('Узнавайте друг друга в своём темпе.','Get to know each other at your own pace.')+'</p></div></div>')+
 link('partners',tr('+ Добавить связь','+ Add connection'),'btn block alt add-connection')+
 (!auth&&!s?act('sample',tr('Посмотреть пример пары','Explore an example couple'),'btn block text-btn example-link'):'')+
 '<div class="home-bento"><button class="bento bento-cards" data-go="connection"><h3>'+tr('Карты для двоих','Cards for two')+'</h3><div class="card-illustration" aria-hidden="true"><span></span><span></span><span><i></i></span></div><span class="bento-caption">'+tr('36 вопросов','36 questions')+'</span></button><button class="bento bento-profile" data-go="profile"><h3>'+tr('Моя анкета','My questionnaire')+'</h3><span class="bento-caption">'+count(p)+' / 24</span>'+bar(count(p))+'</button><button class="bento bento-astro" data-go="astro"><h3>Astro Lab</h3><div class="planet-art" aria-hidden="true"></div><span class="bento-caption">'+tr('Натальная карта','Natal chart')+'</span></button></div>'+
 (s?'<div class="grid2 home-secondary"><button class="card clickcard" data-go="compat"><h3>'+tr('Совместимость','Compatibility')+'</h3><div class="muted">'+tr('Карта по категориям','Map by category')+'</div></button><button class="card clickcard" data-go="journal"><h3>'+tr('Наш дневник','Our journal')+'</h3><div class="muted">'+tr('Совместные записи','Shared entries')+'</div></button></div>':'');
}
function stage(s){const v=s?.relationship||{};return s?.joined&&v.owner===true&&v.partner===true?'relationship':'dating'}
function stageLabel(s){return stage(s)==='relationship'?tr('Отношения','Relationship'):tr('Знакомство','Getting to know')}
function initials(n){return h((n||'?').slice(0,1).toUpperCase())}
function partnerRow(s){return '<button class="partnerrow connection-row" data-action="open-space" data-id="'+h(s.id)+'"><span class="paired-avatars"><span>'+initials(currentName())+'</span><span>'+initials(partnerName(s))+'</span></span><div class="grow"><strong>'+h(partnerName(s))+'</strong><div class="muted">'+stageLabel(s)+' · '+count(other(s))+' / '+total+' '+tr('ответов','answers')+'</div></div><span class="row-arrow" aria-hidden="true">→</span></button>'}
function partners(){
 const s=space();
 if(detail&&s)return '<button class="back detail-back" data-action="back-spaces">← '+tr('Мои связи','My connections')+'</button>'+title(partnerName(s),stageLabel(s))+
 '<div class="pair-heading"><span class="paired-avatars"><span>'+initials(currentName())+'</span><span>'+initials(partnerName(s))+'</span></span><div><strong>'+stageLabel(s)+'</strong><div class="muted">'+tr('Ваше приватное пространство','Your private space')+'</div></div></div>'+stagePanel(s)+spaceDetails(s);
 return title(tr('Мои связи','My connections'),tr('Каждое знакомство — отдельное пространство. Другие связи не видны участникам.','Each connection is a separate space. Other connections are hidden from participants.'))+
 '<div class="card"><form data-form="add-space" class="form">'+field(tr('Имя или псевдоним','Name or nickname'),'label','','text','required maxlength="100"')+'<button class="btn block">'+tr('Добавить связь','Add connection')+'</button></form></div>'+
 section(tr('Мои пространства','My spaces'))+(spaces().length?'<div class="stack">'+spaces().map(partnerRow).join('')+'</div>':'<div class="card empty"><h3>'+tr('Пока нет связей','No connections yet')+'</h3><p>'+tr('Добавь человека, чтобы начать знакомство.','Add someone to start getting to know them.')+'</p></div>');
}
function stagePanel(s){
 const v=s.relationship||{}, own=role(s), my=v[own]===true, theirs=v[own==='owner'?'partner':'owner']===true;
 const heading=stage(s)==='relationship'?tr('Вы в отношениях','You are in a relationship'):tr('Статус связи','Connection stage');
 const msg=!s.joined?tr('Перейти в режим отношений можно после присоединения второго участника.','Relationship mode requires both people to join.'):my&&theirs?tr('Вы оба подтвердили переход. Каждый может изменить своё решение.','You both confirmed the transition. Either can change their mind.'):my?tr('Ожидаем подтверждения второго участника.','Waiting for the other person to confirm.'):theirs?tr('Другой участник предложил перейти в режим отношений. Решение за вами обоими.','The other person proposed relationship mode. The decision belongs to both of you.'):tr('Когда оба будете готовы, подтвердите переход в режим отношений.','When you both feel ready, confirm the transition to relationship mode.');
 return '<div class="card stage-panel stack"><div class="row between"><strong>'+heading+'</strong>'+badge(stageLabel(s))+'</div><p>'+msg+'</p>'+(s.joined?act('stage-vote',my?tr('Отозвать подтверждение','Withdraw confirmation'):theirs?tr('Подтвердить переход','Confirm transition'):tr('Предложить режим отношений','Propose relationship mode'),my?'btn ghost':'btn alt'):'')+(!auth&&s.id==='fictional-example'?'<div class="muted">'+tr('Демо: здесь можно имитировать ответ вымышленного партнёра.','Demo: simulate the fictional partner’s response.')+'</div>'+act('demo-stage-vote',theirs?tr('Демо: отозвать ответ партнёра','Demo: withdraw partner response'):tr('Демо: подтвердить за вымышленного партнёра','Demo: confirm as fictional partner'),'btn small ghost'):'')+'</div>';
}
function spaceDetails(s){
 const own=role(s)==='owner';
 const tabs=[['summary',tr('Обзор','Overview')],['share',tr('Мои ответы','My shared answers')],...(own?[['draft',tr('Предварительно','Provisional')],['invite',tr('Пригласить','Invite')]]:[]),['journal',tr('Дневник','Journal')],['astro','Astro']];
 if(!tabs.some(x=>x[0]===tab))tab='summary';
 let details='';
 if(tab==='summary') details='<div class="card stack"><div class="row between"><strong>'+tr('Заполнено партнёром','Partner completed')+'</strong>'+badge(count(other(s))+' / '+total)+'</div>'+bar(count(other(s)))+'<p>'+tr('Совместимость обновляется по общим ответам. Только то, чем вы решили поделиться.','Compatibility updates from shared answers only, by choice.')+'</p>'+(bioCount(other(s))?'<details><summary>'+tr('Ответы партнёра о себе','Partner’s About Me answers')+'</summary>'+P().filter(([id])=>other(s).bio?.[id]).map(([id,q])=>'<div class="comparison"><h4>'+h(q)+'</h4><p>'+h(other(s).bio[id])+'</p></div>').join('')+'</details>':'')+link('compat',tr('Карта совместимости','Compatibility map'))+(own?act('set-tab',tr('Пригласить партнёра','Invite your partner'),'btn alt','data-tab="invite"'):'')+act('set-tab',tr('Выбрать мои ответы','Choose my shared answers'),'btn ghost','data-tab="share"')+'</div>';
 if(tab==='share') details='<div class="card stack"><p>'+tr('Выбери, какие модули открыть этому партнёру. Данные из личного профиля не открываются сами.','Choose which modules to share with this partner. Your profile is not shared automatically.')+'</p>'+modulePicker(mine(s), 'share')+
 '<form class="form" data-form="share-settings"><label class="check"><input type="checkbox" name="name" '+(mine(s).name?'checked':'')+'> '+tr('Поделиться моим именем','Share my name')+'</label><label class="check"><input type="checkbox" name="birth" '+(mine(s).birth?'checked':'')+'> '+tr('Поделиться датой, временем и местом рождения для астрологии','Share birth date, time and place for astrology')+'</label><label class="check"><input type="checkbox" name="ai" '+(mine(s).allowAI?'checked':'')+'> '+tr('Разрешаю отправлять выбранные структурированные ответы AI-помощнику (без имени и текста) при запуске рекомендации','Allow selected structured answers (without name or free text) to be sent to the AI assistant when a recommendation is requested')+'</label><button class="btn alt">'+tr('Сохранить разрешения','Save permissions')+'</button></form>'+
 '<div class="notice">'+tr('Открытые модули можно скрыть здесь в любой момент.','You can hide shared modules at any time.')+'</div></div>';
 if(tab==='draft') details='<div class="card stack"><div class="notice warning">'+tr('Не подтверждено партнёром. Эти записи видны только тебе. Они не участвуют в совместной оценке, но можно посмотреть предварительный анализ.','Not confirmed by the partner. Visible only to you; excluded from shared evaluation, available for provisional comparison.')+'</div>'+modules(s.draft||{},'draft')+birthForm(s.draft||{},'draft')+'</div>';
 if(tab==='invite') details='<div class="card stack"><h3>'+tr('Приватная ссылка','Private link')+'</h3><p>'+tr('Партнёр заполняет выбранные вопросы добровольно и может зарегистрироваться после отправки. Ссылка действует 7 дней; новая ссылка отменяет предыдущую.','Your partner answers voluntarily and may register after submission. The link lasts 7 days; a new link revokes the old one.')+'</p>'+
 (s.joined?badge(tr('Партнёр присоединился','Partner joined'),'ok'):(auth?act('invite',tr('Создать ссылку','Create link'))+act('revoke',tr('Отозвать ссылку','Revoke link'),'btn ghost'):'<div class="notice">'+tr('Настоящие ссылки работают после настройки аккаунта и базы. В демо можно открыть гостевую анкету без отправки данных.','Live links require configured accounts and database. In demo, preview the guest questionnaire without transmitting data.')+'</div>'+act('demo-invite',tr('Посмотреть гостевую анкету','Preview guest form'))))+
 (inviteLink?'<input class="text" readonly value="'+h(inviteLink)+'" aria-label="Link">'+act('copy-invite',tr('Копировать','Copy link'),'btn alt'):'')+'</div>';
 if(tab==='journal')details=journalContent(s);
 if(tab==='astro')details=astroContent(s);
 return '<div class="tabs" role="tablist">'+tabs.map(([id,t])=>act('set-tab',t,'tab '+(tab===id?'active':''),'data-tab="'+id+'"')).join('')+'</div>'+details+
 '<div class="danger-zone">'+act(own?'delete-space':'leave-space',own?tr('Удалить пространство','Delete space'):tr('Покинуть пространство','Leave space'),'btn small danger')+'</div>';
}
function modules(obj,target){
 return '<div class="stack">'+G().map((g,i)=>{const n=g.qs.filter(q=>Number.isInteger(obj?.answers?.[q[0]]?.choice)).length;return '<button class="partnerrow" data-action="module" data-index="'+i+'" data-mode="'+target+'"><div class="glyph">'+g.icon+'</div><div class="grow"><strong>'+h(g.name)+'</strong><div class="muted">'+n+' / '+g.qs.length+'</div>'+bar(n,g.qs.length)+'</div><span aria-hidden="true">›</span></button>'}).join('')+
 '<button class="partnerrow" data-action="module" data-index="6" data-mode="'+target+'"><div class="glyph">✦</div><div class="grow"><strong>'+tr('О себе и привычки','About me & habits')+'</strong><div class="muted">'+bioCount(obj)+' / 16</div>'+bar(bioCount(obj),16)+'</div><span aria-hidden="true">›</span></button></div>';
}
function modulePicker(obj){
 const p=profile();
 return '<div class="stack">'+G().map((g,i)=>{const n=g.qs.filter(q=>Number.isInteger(p?.answers?.[q[0]]?.choice)).length;const sh=g.qs.filter(q=>obj?.answers?.[q[0]]).length;return '<div class="partnerrow"><div class="grow"><strong>'+h(g.name)+'</strong><div class="muted">'+n+' '+tr('заполнено · открыто','completed · shared')+' '+sh+'</div></div>'+act('share-module',sh?tr('Обновить','Update'):tr('Открыть','Share'),'btn small alt','data-index="'+i+'" '+(!n?'disabled':''))+ (sh?act('hide-module',tr('Скрыть','Hide'),'btn small ghost','data-index="'+i+'"'):'')+'</div>'}).join('')+'</div><div class="row wrap">'+act('share-bio',tr('Открыть ответы «О себе»','Share About Me'),'btn small alt',''+(!bioCount(p)?'disabled':''))+ (bioCount(obj)?act('hide-bio',tr('Скрыть «О себе»','Hide About Me'),'btn small ghost'):'')+'</div>';
}
function profilePage(){
 const p=profile();
 return title(tr('Мой профиль','My profile'),tr('Ответы личные, пока ты не откроешь их конкретному партнёру.','Answers remain private until you share them with a specific partner.'))+
 '<div class="card stack"><form data-form="profile-name" class="form">'+field(tr('Имя','Name'),'name',p.name,'text','maxlength="100"')+'<button class="btn alt">'+tr('Сохранить','Save')+'</button></form><div class="row between"><strong>'+tr('Тематические вопросы','Topic questions')+'</strong>'+badge(count(p)+' / '+total)+'</div>'+bar(count(p))+'</div>'+
 section(tr('Моя анкета','My questionnaire'))+modules(p,'profile')+section(tr('Данные рождения','Birth information'))+birthForm(p,'profile')+
 section(tr('Приватность и аккаунт','Privacy & account'))+'<div class="card stack">'+(auth?'<div class="muted">'+h(auth.email||'')+'</div>'+act('logout',tr('Выйти','Sign out'),'btn alt'):link('auth',tr('Войти или зарегистрироваться','Sign in or register')))+act('clear-demo',tr('Очистить локальное демо','Clear demo data'),'btn danger')+'<p>'+tr('Данные не входят в публичный исходный код. Нет импорта переписок, скрытого мониторинга или диагностических оценок.','Data never goes into public source code. No chat imports, covert monitoring or diagnostic assessments.')+'</p></div>';
}
function birthForm(o,target){return '<form class="card form" data-form="birth" data-mode="'+target+'">'+field(tr('Дата рождения','Birth date'),'birth',o.birth,'date','min="1900-01-01" max="2099-12-31"')+field(tr('Время (если известно)','Time (if known)'),'time',o.time,'time')+field(tr('Город рождения','Birthplace'),'city',o.city,'text','maxlength="100"')+field(tr('Смещение UTC на момент рождения (например +9)','UTC offset at birth (e.g. +9)'),'tz',o.tz??'','number','min="-14" max="14" step="0.25"')+'<p class="muted">'+tr('Учитывай исторический часовой пояс и летнее время. Расчёт приближённый, без домов и Асцендента.','Use the historical time zone and daylight saving offset. Approximate calculation; no houses or Ascendant.')+'</p><button class="btn alt">'+tr('Сохранить данные','Save birth information')+'</button></form>'}
function questionPage(){
 const o=mode==='profile'?profile():mode==='draft'?(space()?.draft||{}):guest?.data||{};
 const back=mode==='profile'?'profile':mode==='draft'?'partners':'invite';
 let content='';
 if(group===6){content=P().map(([id,q])=>'<div class="question">'+area(q,'bio_'+id,o.bio?.[id]||'')+'</div>').join('')}
 else {const g=G()[group];content=g.qs.map(q=>{const [id,prompt,opts,follow]=q;const v=o.answers?.[id]||{};return '<div class="question"><h3>'+h(prompt)+'</h3><div class="stack" role="group" aria-label="'+h(prompt)+'">'+opts.map((t,i)=>'<label class="choice"><input type="radio" name="c_'+id+'" value="'+i+'" '+(v.choice===i?'checked':'')+'>'+h(t)+'</label>').join('')+'<label class="choice"><input type="radio" name="c_'+id+'" value="" '+(!Number.isInteger(v.choice)?'checked':'')+'>'+tr('Пока пропущу','Skip for now')+'</label></div>'+area(follow,'n_'+id,v.note||'',tr('Необязательно','Optional'))+'</div>'}).join('')}
 return link(back,tr('Назад к модулям','Back to modules'),'back')+title(group===6?tr('О себе','About me'):G()[group].name,tr('Любой вопрос можно пропустить.','You can skip any question.'))+'<form data-form="questions" class="form">'+content+'<button class="btn block">'+tr('Сохранить ответы','Save answers')+'</button></form>';
}
function compat(){
 const s=space();
 if(!s)return title(tr('Совместимость','Compatibility'))+emptySpace();
 const a=mine(s),b=other(s),data=compareAnswers(G(),a.answers,b.answers),draft=role(s)==='owner'?compareAnswers(G(),profile().answers,b.answers,s.draft?.answers):null;
 const sums=stats(data),ds=draft?stats(draft):null;
 return title(tr('Карта совместимости','Compatibility map'),tr('Не рейтинг человека. Совпадения и различия — материал для разговора.','Not a rating of a person. Similarities and differences are conversation starters.'))+selectList()+
 '<div class="card dark"><div class="row between"><div><strong>'+h(currentName())+' × '+h(partnerName(s))+'</strong><p class="muted">'+tr('Общие подтверждённые ответы','Shared, confirmed answers')+'</p></div><div class="glyph">◈</div></div><div class="stat">'+(sums.aligned+sums.discuss)+'<span class="muted"> / '+total+'</span></div><p class="muted">'+tr('сопоставленных вопросов','questions compared')+'</p>'+splitBar(sums)+'</div>'+
 '<div class="grid3" style="margin-top:12px">'+[['aligned',tr('Совпадают','Aligned'),'ok'],['discuss',tr('Обсудить','Discuss'),'warn'],['unknown',tr('Неизвестно','Unknown'),'neutral']].map(([k,t,c])=>'<div class="card"><div class="stat">'+sums[k]+'</div>'+badge(t,c)+'</div>').join('')+'</div>'+
 section(tr('По категориям','By category'))+data.map(g=>groupComparison(g,false)).join('')+
 (ds?.provisional?section(tr('Предварительные данные','Provisional data'))+'<div class="notice warning">'+tr('Только для тебя. Не подтверждено, не входит в общую карту пары.','Only for you. Unconfirmed and excluded from the shared comparison.')+'</div>'+draft.filter(g=>g.provisional).map(g=>groupComparison({...g,rows:g.rows.filter(r=>r.provisional)},true)).join(''):'')+
 section(tr('Темы для разговора','Conversation starters'))+'<div class="card stack">'+(data.flatMap(g=>g.rows).filter(r=>r.status==='discuss').slice(0,3).map(r=>'<div><strong>'+h(r.q[1])+'</strong><p>'+h(r.q[3])+'</p></div>').join('')||'<p>'+tr('Открой свои ответы и предложи партнёру анкету. Рекомендации появятся по мере заполнения.','Share your answers and invite your partner. Suggestions appear as you both respond.')+'</p>')+
 (config.ai&&auth&&a.allowAI&&b.allowAI?act('ai',tr('Запросить AI-рекомендации','Request AI suggestions')):'<div class="notice">'+tr('AI подключается отдельно; требуется согласие обоих. Сейчас доступны подсказки на основе вопросов.','AI needs separate setup and consent from both people. Question-based prompts are available now.')+'</div>')+
 (aiText?'<p style="white-space:pre-wrap">'+h(aiText)+'</p>':'')+'</div>';
}
function stats(gs){return gs.reduce((s,g)=>({aligned:s.aligned+g.aligned,discuss:s.discuss+g.discuss,unknown:s.unknown+g.unknown,provisional:s.provisional+g.provisional}),{aligned:0,discuss:0,unknown:0,provisional:0})}
function splitBar(g){const n=g.aligned+g.discuss+g.unknown||1;return '<div class="bar split"><span class="ok" style="width:'+g.aligned/n*100+'%"></span><span class="warn" style="width:'+g.discuss/n*100+'%"></span><span class="unknown" style="width:'+g.unknown/n*100+'%"></span></div>'}
function groupComparison(g,provisional){return '<details class="card" style="margin-bottom:10px"><summary style="cursor:pointer"><strong>'+h(g.name)+'</strong><div class="muted">'+g.aligned+' '+tr('совп.','aligned')+' · '+g.discuss+' '+tr('обсудить','discuss')+' · '+g.unknown+' '+tr('неизвестно','unknown')+'</div><div style="margin-top:8px">'+splitBar(g)+'</div></summary>'+g.rows.map(r=>'<div class="comparison"><h4>'+h(r.q[1])+'</h4>'+badge(r.status==='aligned'?tr('Совпадает','Aligned'):r.status==='discuss'?tr('Стоит обсудить','Discuss'):tr('Недостаточно данных','Not enough data'),r.status==='aligned'?'ok':r.status==='discuss'?'warn':'neutral')+'<div class="pairanswers">'+[r.a,r.b].map((v,i)=>'<div class="answerbox"><div class="muted">'+(i?(provisional?tr('Не подтверждено','Unconfirmed'):tr('Партнёр','Partner')):tr('Я','Me'))+'</div><strong>'+h(Number.isInteger(v?.choice)?r.q[2][v.choice]:tr('Нет ответа','No answer'))+'</strong>'+(v?.note?'<div class="muted">'+h(v.note)+'</div>':'')+'</div>').join('')+'</div></div>').join('')+'</details>'}
function connection(){
 return title(tr('Карты для двоих','Cards for two'),tr('Выбирайте тему, отвечайте по очереди. Можно пропускать любые вопросы.','Choose a theme, take turns. Skip any question you prefer.'))+
 '<div class="hero deck-hero"><div class="hero-copy"><h1>'+tr('Один вопрос — два ответа.','One question. Two answers.')+'</h1><p>'+tr('Играйте на одном телефоне или откройте вопросы вместе онлайн. Ответы не сохраняются автоматически.','Play on one phone or open questions together online. Answers are not saved automatically.')+'</p></div></div>'+
 section(tr('Выбери колоду','Choose a deck'))+
 '<div class="stack">'+C().map((d,i)=>'<button class="card clickcard" data-action="start-game" data-deck="'+i+'"><div class="row"><div class="glyph">'+['✦','☾','♡'][i]+'</div><div class="grow"><h3>'+h(d.title)+'</h3><div class="muted">'+h(d.desc)+' · 12 '+tr('карт','cards')+'</div></div>›</div></button>').join('')+'<button class="card clickcard lav" data-action="start-game" data-deck="3"><h3>'+tr('Смешанная колода','Mixed deck')+'</h3><div class="muted">'+tr('36 вопросов · разная глубина','36 questions · mixed depth')+'</div></button></div>'+
 section(tr('Онлайн-разговор','Online conversation'))+selectList()+'<div class="card stack">'+(space()?C().map((d,i)=>'<details><summary>'+h(d.title)+'</summary><form class="form" data-form="close-online" data-set="'+i+'" style="margin-top:14px">'+d.qs.map((q,j)=>{const k=i*12+j,pAnswer=other(space()).close?.[k];return '<div class="question">'+area(q,'close_'+k,mine(space()).close?.[k]||'')+(pAnswer?'<div class="answerbox"><strong>'+tr('Ответ партнёра','Partner answer')+'</strong>'+h(pAnswer)+'</div>':'')+'</div>'}).join('')+'<label class="check"><input type="checkbox" required>'+tr('Я хочу открыть эти ответы партнёру. Пустые ответы не сохраняются.','I want to share these answers with my partner. Blank answers are not saved.')+'</label><button class="btn">'+tr('Открыть ответы','Share responses')+'</button></form></details>').join(''):'<p>'+tr('Создай пространство пары, чтобы отвечать асинхронно. Карточки доступны и без профиля.','Create a relationship space to answer asynchronously. Cards remain available without a profile.')+'</p>'+link('partners',tr('Создать пространство','Create space')))+'</div><p class="footer-note">'+tr('36 оригинальных вопросов, вдохновлённых форматом постепенного взаимного самораскрытия Aron et al. (1997). Это не дословный исследовательский протокол и не гарантия влюблённости.','36 original prompts inspired by gradual reciprocal self-disclosure (Aron et al., 1997). Not a verbatim research protocol or a guarantee of romance.')+' <a href="https://doi.org/10.1177/0146167297234003" target="_blank" rel="noopener noreferrer">'+tr('Исследование','Study')+'</a></p>';
}
function startGame(index){deck=index;const ids=(index===3?Array.from({length:36},(_,i)=>i):Array.from({length:12},(_,i)=>index*12+i));for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}game={ids,at:0,ready:0};page='game';render()}
function gamePage(){if(!game)return connection();const {ids,at,ready}=game,index=ids[at],done=at>=ids.length,q=done?'':C()[Math.floor(index/12)].qs[index%12];return '<div class="date-screen"><div class="date-header">'+link('connection',tr('‹ Назад','‹ Back'),'back')+'<h1>'+tr('Карты для двоих','Cards for two')+'</h1></div>'+'<div class="row between" style="width:100%"><span class="pill">'+h(deck===3?tr('Смешанная колода','Mixed deck'):C()[deck].title)+'</span><span class="muted">'+Math.min(at+1,ids.length)+' / '+ids.length+'</span></div><div style="width:100%">'+bar(Math.min(at,ids.length),ids.length)+'</div>'+
 (done?'<div class="card empty"><div class="glyph">✦</div><h2>'+tr('Колода завершена','Deck completed')+'</h2><p>'+tr('Спасибо за разговор. Возвращайтесь к любой теме, когда будете готовы.','Thank you for the conversation. Return to any topic when ready.')+'</p>'+act('start-game',tr('Перемешать заново','Shuffle again'),'btn','data-deck="'+deck+'"')+'</div>':
 '<div class="cardstack"><button class="date-card '+(ready===2?'revealed':'waiting')+'" data-action="tap-card" aria-label="'+h(ready<2?tr('Подтвердить готовность','Confirm readiness'):tr('Следующая карточка','Next card'))+'"><span class="card-icon">'+(ready<2?'✧':'✦')+'</span><div><span class="muted">'+(ready<2?tr('Готовы к разговору?','Ready to talk?'):h(C()[Math.floor(index/12)].title))+'</span><h2>'+(ready===0?tr('Тапни, если готов(а).','Tap if you’re ready.'):ready===1?tr('Теперь очередь партнёра.','Now your partner’s turn.'):h(q))+'</h2></div><div class="card-foot"><span>'+ (ready<2?ready+' / 2 '+tr('готовы','ready'):tr('Ответьте по очереди','Take turns answering'))+'</span><span aria-hidden="true">'+(ready<2?'◎':'↔')+'</span></div></button></div><div class="date-actions">'+act('skip-card',tr('Пропустить','Skip'),'btn ghost')+(ready===2?act('next-card',tr('Следующий вопрос','Next question'),'btn'):'')+'</div><div class="muted" style="text-align:center">'+tr('Никакой спешки. Вопросы можно пропустить.','No rush. You can skip any question.')+'</div>')+'</div>'}
function journalPage(){const s=space();return title(tr('Наш дневник','Our journal'),tr('Совместные воспоминания. Без приватного дневника о партнёре.','Shared memories. No private journal about another person.'))+selectList()+(s?journalContent(s):emptySpace())}
function journalContent(s){return '<div class="card stack">'+(!s.joined?'<div class="notice">'+tr('Совместный дневник открывается, когда партнёр присоединится к пространству.','The joint journal opens when your partner joins the space.')+'</div>':'<form class="form" data-form="journal">'+area(tr('Что хотите запомнить?','What would you like to remember?'),'entry')+'<button class="btn">'+tr('Добавить общую запись','Add shared entry')+'</button></form>')+(s.journal||[]).slice().reverse().map(e=>'<div class="journal-entry"><div class="row between"><div class="muted">'+h(new Date(e.date).toLocaleDateString(lang))+' · '+(e.author===s.role?tr('Я','Me'):tr('Партнёр','Partner'))+'</div>'+(e.author===s.role?act('delete-entry',tr('Удалить','Delete'),'btn small ghost','data-id="'+h(e.id)+'"'):'')+'</div>'+h(e.text)+'</div>').join('')+'</div>'}
function astroPage(){const p=profile(),s=space();return title('Astro Lab',tr('Символическая интерпретация, независимо от психологической совместимости.','Symbolic interpretation, independent of psychological compatibility.'))+section(tr('Моя натальная карта','My natal chart'))+natal(p)+birthForm(p,'profile')+section(tr('Синастрия','Synastry'))+selectList()+(s?astroContent(s):emptySpace())}
const enPlanets=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune'];
const enSigns=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
function z(a){return (lang==='en'?enSigns:signs)[Math.floor(norm(a)/30)]+' '+(norm(a)%30).toFixed(1)+'°'}
function natal(p){const a=chart(p);return !a?'<div class="notice">'+tr('Укажи дату рождения и смещение UTC, чтобы рассчитать приближённую карту.','Enter birth date and UTC offset to calculate an approximate chart.')+'</div>':'<div class="card">'+wheel(a.map((v,i)=>i===1&&!p.time?null:v),null)+(!p.time?'<p>'+tr('Время неизвестно: Луна не отображается и не включается в аспекты.','Time unknown: Moon is omitted from the list and aspects.')+'</p>':'')+'<div class="planet-list">'+a.map((v,i)=>i===1&&!p.time?'':'<div><strong>'+h((lang==='en'?enPlanets:planets)[i])+'</strong><br>'+h(z(v))+'</div>').join('')+'</div><p class="muted">'+tr('Расчёт планет приближённый: без Плутона, Асцендента, домов и точной эфемериды. Не научная оценка отношений.','Approximate planets: no Pluto, Ascendant, houses or precision ephemeris. Not a scientific relationship assessment.')+'</p></div>'}
function wheel(a,b){const cx=150,cy=150,xy=(deg,r)=>[cx+r*Math.cos((deg-90)*Math.PI/180),cy+r*Math.sin((deg-90)*Math.PI/180)];let svg='<svg class="astro-wheel" viewBox="0 0 300 300" role="img" aria-label="'+tr('Приближённая круговая карта','Approximate orbital chart')+'"><circle cx="150" cy="150" r="129" fill="#f0edff" stroke="#b6adec"/><circle cx="150" cy="150" r="100" fill="white" stroke="#d6d0f6"/><circle cx="150" cy="150" r="67" fill="none" stroke="#e3def9"/>';
 for(let i=0;i<12;i++){const [x,y]=xy(i*30,129),[x2,y2]=xy(i*30,100),[tx,ty]=xy(i*30+15,115);svg+='<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="#c8bff0"/><text x="'+tx+'" y="'+(ty+4)+'" font-size="15" text-anchor="middle" fill="#6153c0">'+['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'][i]+'</text>'}
 for(const [arr,r,c] of [[a,83,'#6655cf'],[b,64,'#2699b4']])if(arr)arr.forEach((v,i)=>{if(v===null)return;let [x,y]=xy(v,r);svg+='<circle cx="'+x+'" cy="'+y+'" r="4.7" fill="'+c+'" stroke="white" stroke-width="1.5"><title>'+h((lang==='en'?enPlanets:planets)[i])+'</title></circle>'});return svg+'</svg>'}
function astroContent(s){const a=mine(s),b=other(s),draft=role(s)==='owner'?s.draft:{};const x=chart(a),y=chart(b),z2=chart(draft);const show=(x,y,aa,bb,provisional)=>'<div class="card">'+(provisional?badge(tr('Предварительно · только тебе','Provisional · only you'),'warn'):'')+wheel(x.map((v,i)=>i===1&&!aa.time?null:v),y.map((v,i)=>i===1&&!bb.time?null:v))+'<div class="row"><span class="pill">'+tr('Мои планеты','My planets')+'</span><span class="pill" style="color:#268b9f;background:#e0f6fb">'+tr('Партнёр','Partner')+'</span></div><h3>'+tr('Ближайшие аспекты','Closest aspects')+'</h3>'+aspects(x,y,!!aa.time,!!bb.time).slice(0,12).map(r=>'<div class="comparison"><strong>'+h((lang==='en'?enPlanets:planets)[r.i])+' · '+h((lang==='en'?enPlanets:planets)[r.j])+'</strong><div class="muted">'+h(lang==='en'?({0:'Conjunction',60:'Sextile',90:'Square',120:'Trine',180:'Opposition'}[r.deg]):r.name)+' · '+r.orb.toFixed(1)+'°</div></div>').join('')+'<p>'+tr('Аспекты — символические темы для исследования, не факты о личности.','Aspects are symbolic themes for reflection, not facts about personality.')+'</p></div>';
 return '<div class="stack"><div class="notice">'+tr('Для общей карты оба добровольно открывают данные рождения из профиля.','Both people voluntarily share birth information for the shared chart.')+'</div>'+(x&&y?show(x,y,a,b,false):'<div class="card"><p>'+tr('Для синастрии нужны открытые данные обоих.','Shared birth information is needed for synastry.')+'</p>'+act('set-tab',tr('Разрешения','Sharing settings'),'btn alt','data-tab="share"')+'</div>')+(role(s)==='owner'&&chart(profile())&&z2&&!y?show(chart(profile()),z2,profile(),draft,true):'')+'</div>'}
function authPage(){return '<div class="authwrap">'+title(tr('Личный аккаунт','Your account'),tr('Публичный сервис, приватные пространства.','Public service, private relationship spaces.'))+(!config.url?'<div class="notice warning">'+tr('Облачный аккаунт пока не настроен. Демо и карточки доступны без входа.','Cloud accounts are not configured yet. Demo and cards are available without signing in.')+'</div>'+link('home',tr('Вернуться в демо','Return to demo')):'<div class="card stack"><form class="form" data-form="auth">'+field(tr('Электронная почта','Email'),'email','','email','required autocomplete="email"')+field(tr('Пароль (8+ символов)','Password (8+ characters)'),'password','','password','required minlength="8" autocomplete="current-password"')+'<button class="btn" name="kind" value="signin">'+tr('Войти','Sign in')+'</button><button class="btn alt" name="kind" value="signup">'+tr('Зарегистрироваться','Register')+'</button></form><p>'+tr('После регистрации может потребоваться подтвердить email.','You may need to verify your email after registration.')+'</p></div>')+'</div>'}
function invitePage(){
 if(!guest)return title(tr('Приглашение','Invitation'))+'<div class="notice">'+tr('Ссылка недействительна, отозвана или истекла.','The link is invalid, revoked or expired.')+'</div>'+link('home',tr('На главную','Home'));
 if(guest.submitted)return title(tr('Спасибо за ответы','Thank you for your answers'),tr('Переданы только выбранные тобой ответы.','Only the answers you selected were shared.'))+(guest.demo?link('partners',tr('В демо','Back to demo')):auth?act('claim',tr('Присоединиться к пространству','Join the space')):link('auth',tr('Создать аккаунт или войти','Create account or sign in')));
 const p=guest.data;
 return title(tr('Анкета для знакомства','Get to know each other'),tr('Ответы добровольны; можно пропустить любые вопросы. После отправки их получит пригласивший партнёр.','All answers are voluntary. Skip any question. On submission the inviting person will receive these answers.'))+
 '<div class="card form"><form class="form" data-form="guest-name">'+field(tr('Имя (необязательно)','Name (optional)'),'name',p.name,'text','maxlength="100"')+'<button class="btn alt">'+tr('Сохранить имя','Save name')+'</button></form></div>'+section(tr('Выбери модули','Choose modules'))+modules(p,'guest')+section(tr('Данные рождения (необязательно)','Birth information (optional)'))+birthForm(p,'guest')+
 '<form class="card form" data-form="guest-submit" style="margin-top:16px"><label class="check"><input type="checkbox" name="consent" required>'+tr('Я хочу передать заполненные ответы и добровольно указанные данные рождения пригласившему человеку.','I want to share my completed answers and voluntarily provided birth data with the person who invited me.')+'</label><label class="check"><input type="checkbox" name="ai">'+tr('Разрешаю использовать выбранные структурированные ответы для AI-рекомендаций.','I allow selected structured answers to be used for AI suggestions.')+'</label><button class="btn">'+(guest.demo?tr('Завершить демо','Finish preview'):tr('Отправить ответы','Submit answers'))+'</button></form>';
}
async function request(path,method='GET',body,token=auth?.access_token){
 if(!config.url||!config.key)throw Error(tr('База не настроена','Cloud not configured'));
 const r=await fetch(config.url.replace(/\/$/,'')+path,{method,headers:{apikey:config.key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 let data;try{data=await r.json()}catch{data=null}
 if(!r.ok)throw Error(data?.msg||data?.message||data?.error_description||tr('Не удалось выполнить запрос','Request failed'));return data;
}
const rpc=(f,data={})=>request('/rest/v1/rpc/'+f,'POST',data);
async function refreshCloud(){if(!auth)return;const p=await request('/rest/v1/profiles?id=eq.'+encodeURIComponent(auth.user.id)+'&select=data');cloud.profile=p?.[0]?.data||{};cloud.spaces=await rpc('list_spaces');}
function putSession(session){auth=session?.access_token?session:null;if(auth){sessionStorage.setItem('rs-auth',JSON.stringify(auth))}else sessionStorage.removeItem('rs-auth')}
async function setProfile(p){if(auth){await request('/rest/v1/profiles','POST',[{id:auth.user.id,data:p}]).catch(async e=>{await request('/rest/v1/profiles?id=eq.'+encodeURIComponent(auth.user.id),'PATCH',{data:p})});cloud.profile=p;}else{demo.profile=p;saveDemo()}}
async function updateSpace(s,action,data){if(!s)throw Error(tr('Выбери партнёра','Choose a partner'));let next;
 if(auth)next=await rpc('update_space',{p_id:s.id,p_action:action,p_data:data});
 else {next={...s};if(action==='share')next[role(s)==='owner'?'owner':'partner']=data;else if(action==='draft')next.draft=data;else if(action==='label')next.label=data.label;else if(action==='stage'&&s.joined)next.relationship={...next.relationship,[role(s)]:data.confirmed===true};else if(action==='journal_add')next.journal=[...(next.journal||[]),{id:uid(),text:data.text,date:new Date().toISOString(),author:role(s)}];else if(action==='journal_delete')next.journal=(next.journal||[]).filter(x=>x.id!==data.id||x.author!==s.role);}
 const arr=spaces();arr[arr.findIndex(x=>x.id===s.id)]=next;if(!auth)saveDemo();return next;
}
async function setTarget(target,o){if(target==='profile')await setProfile(o);else if(target==='draft')await updateSpace(space(),'draft',o);else if(target==='guest'){guest.data=o}else throw Error('Invalid target')}
const formData=f=>Object.fromEntries(new FormData(f).entries());
function nullable(v){return v===''?null:v}
function go(p,keepDetail=false){if(p==='partners'&&!keepDetail)detail=false;if(page==='game'&&p!=='game')game=null;page=p;aiText='';render();window.scrollTo(0,0)}
async function action(a,b){
 const s=space();
 switch(a){
 case'language':lang=lang==='ru'?'en':'ru';localStorage.setItem('rs-lang',lang);render();return;
 case'sample':{if(auth)return;const a={name:tr('Алекс · пример','Alex · sample'),birth:'1994-10-15',time:'10:00',tz:0,answers:{goal:{choice:0},kids:{choice:1},place:{choice:0},priority:{choice:3},contact:{choice:0},conflict:{choice:1},space:{choice:1},pets:{choice:0}}};const b={name:tr('Морган · пример','Morgan · sample'),birth:'1996-04-10',time:'09:00',tz:0,answers:{goal:{choice:0},kids:{choice:0},place:{choice:1},priority:{choice:3},contact:{choice:0},conflict:{choice:0},space:{choice:1},pets:{choice:1}}};if(!demo.profile.name&&!count(demo.profile))demo.profile=a;const exemplar={id:'fictional-example',label:tr('Морган · вымышленный пример','Morgan · fictional example'),owner:a,partner:b,draft:{},role:'owner',journal:[{id:'sample-entry',date:'2026-01-01T12:00:00Z',text:tr('Первый совместный разговор о том, что для нас значит забота.','Our first conversation about what care means to each of us.'),author:'owner'}],joined:true};if(!demo.spaces.find(x=>x.id===exemplar.id))demo.spaces.unshift(exemplar);selected=exemplar.id;saveDemo();go('compat');return;}
 case'open-space':selected=b.dataset.id;detail=true;tab='summary';inviteLink='';go('partners',true);return;
 case'back-spaces':detail=false;go('partners');return;
 case'stage-vote':if(s?.joined){await updateSpace(s,'stage',{confirmed:!(s.relationship?.[role(s)]===true)});}break;
 case'demo-stage-vote':if(!auth&&s?.id==='fictional-example'){const k=role(s)==='owner'?'partner':'owner';s.relationship={...s.relationship,[k]:!s.relationship?.[k]};saveDemo();}break;
 case'set-tab':tab=b.dataset.tab;detail=true;page='partners';render();return;
 case'module':group=Number(b.dataset.index);mode=b.dataset.mode;go('questions');return;
 case'share-module':case'hide-module':{const i=Number(b.dataset.index),next=structuredClone(mine(s)),source=profile();next.answers={...next.answers};for(const q of G()[i].qs){if(a==='share-module'&&source.answers?.[q[0]]!==undefined)next.answers[q[0]]=source.answers[q[0]];else delete next.answers[q[0]]}await updateSpace(s,'share',next);break;}
 case'share-bio':case'hide-bio':{const next={...mine(s),bio:a==='share-bio'?profile().bio||{}:{}};await updateSpace(s,'share',next);break;}
 case'invite':{const token=await rpc('create_invite',{p_id:s.id});inviteLink=location.origin+'/#invite='+token;break;}
 case'revoke':await rpc('revoke_invites',{p_id:s.id});inviteLink='';toast(tr('Ссылка отозвана','Link revoked'));break;
 case'copy-invite':await navigator.clipboard.writeText(inviteLink);toast(tr('Ссылка скопирована','Link copied'));return;
 case'demo-invite':guest={demo:true,data:{},submitted:false};go('invite');return;
 case'claim':await rpc('claim_invite',{p_token:inviteToken});inviteToken=null;guest=null;history.replaceState(null,'',location.pathname);await refreshCloud();go('partners');return;
 case'start-game':startGame(Number(b.dataset.deck));return;
 case'tap-card':if(!game)return;if(game.ready<2)game.ready++;else{game.at++;game.ready=0}render();return;
 case'next-card':case'skip-card':if(game){game.at++;game.ready=0;render()}return;
 case'delete-entry':if(confirm(tr('Удалить свою запись?','Delete your entry?')))await updateSpace(s,'journal_delete',{id:b.dataset.id});break;
 case'delete-space':case'leave-space':if(!confirm(tr('Подтвердить? Совместные данные могут быть удалены без восстановления.','Confirm? Shared data may be permanently removed.')))return;
 if(auth)await rpc(a==='delete-space'?'delete_space':'leave_space',{p_id:s.id});const arr=spaces();arr.splice(arr.findIndex(x=>x.id===s.id),1);if(!auth)saveDemo();selected=null;break;
 case'logout':putSession(null);cloud={profile:{},spaces:[]};selected=null;go('home');return;
 case'clear-demo':if(confirm(tr('Очистить все данные демо?','Clear all demo data?'))){demo={profile:{},spaces:[]};saveDemo();if(!auth)selected=null;render()}return;
 case'ai':if(!confirm(tr('Отправить только структурированные открытые ответы обоих в AI-сервис для рекомендаций?','Send only the shared structured answers of both participants to the AI service for recommendations?')))return;
 toast(tr('Готовим рекомендации…','Preparing suggestions…'));{const r=await fetch('/api/advice',{method:'POST',headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},body:JSON.stringify({consent:true,spaceId:s.id,lang})});const d=await r.json();if(!r.ok)throw Error(d.error);aiText=d.text||'';render();}return;
 }
 render();
}
el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;try{if(b.dataset.go){e.preventDefault();if(b.dataset.go==='invite'&&guest){go('invite');return}go(b.dataset.go);return}if(b.dataset.action){e.preventDefault();b.disabled=true;await action(b.dataset.action,b);}}catch(err){toast(err.message);b.disabled=false}finally{if(b.isConnected)b.disabled=false}});
el.addEventListener('change',e=>{if(e.target.dataset.select==='space'){selected=e.target.value;aiText='';render()}});
el.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,kind=f.dataset.form;if(!kind)return;const v=formData(f);const button=e.submitter;if(button)button.disabled=true;
 try{
 switch(kind){
 case'add-space':{const label=v.label.trim();if(!label)return;const s=auth?await rpc('create_space',{p_label:label}):{id:uid(),label,owner:{},partner:{},draft:{},role:'owner',journal:[],joined:false};spaces().unshift(s);if(!auth)saveDemo();selected=s.id;detail=true;tab='summary';break;}
 case'profile-name':await setProfile({...profile(),name:v.name.trim()});break;
 case'guest-name':guest.data.name=v.name.trim();break;
 case'birth':{const target=f.dataset.mode,o=target==='profile'?profile():target==='draft'?space().draft:guest.data;
 if(v.tz!==''&&(!Number.isFinite(Number(v.tz))||Number(v.tz)<-14||Number(v.tz)>14))throw Error(tr('Некорректное смещение UTC','Invalid UTC offset'));
 await setTarget(target,{...o,birth:v.birth,time:v.time,city:v.city.trim(),tz:v.tz});break;}
 case'questions':{const o=structuredClone(mode==='profile'?profile():mode==='draft'?space().draft:guest.data);o.answers={...o.answers};o.bio={...o.bio};
 if(group===6){for(const [id] of P()){const val=(v['bio_'+id]||'').trim();if(val)o.bio[id]=val;else delete o.bio[id]}}
 else for(const q of G()[group].qs){const id=q[0],ch=v['c_'+id],note=(v['n_'+id]||'').trim();if(ch!==''&&ch!==undefined)o.answers[id]={choice:Number(ch),note};else if(note)o.answers[id]={note};else delete o.answers[id]}
 await setTarget(mode,o);go(mode==='profile'?'profile':mode==='draft'?'partners':'invite',mode==='draft');toast(tr('Ответы сохранены','Answers saved'));return;}
 case'share-settings':{const s=space(),p=profile(),o={...mine(s),allowAI:!!v.ai};if(v.name)o.name=p.name||'';else delete o.name;for(const k of ['birth','time','city','tz']){if(v.birth)o[k]=p[k]??'';else delete o[k]}await updateSpace(s,'share',o);break;}
 case'close-online':{const s=space(),n=Number(f.dataset.set),next={...mine(s),close:{...mine(s).close}};for(let j=0;j<12;j++){const k=n*12+j,val=(v['close_'+k]||'').trim();if(val)next.close[k]=val;else delete next.close[k]}await updateSpace(s,'share',next);break;}
 case'journal':{const s=space();if(v.entry.trim())await updateSpace(s,'journal_add',{text:v.entry.trim()});break;}
 case'guest-submit':{if(!v.consent)throw Error(tr('Нужно согласие','Consent required'));const d={...guest.data,allowAI:!!v.ai};if(!guest.demo)await rpc('submit_invite',{p_token:inviteToken,p_data:d});guest.submitted=true;break;}
 case'auth':{const signup=button?.value==='signup';
 const result=await request(signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email:v.email,password:v.password},null);
 if(!result?.access_token){toast(tr('Проверь почту для подтверждения.','Check your email to confirm.'));break;}
 putSession({...result,user:result.user,email:result.user.email});await refreshCloud();go(inviteToken?'invite':'home');return;}
 }
 render();toast(tr('Сохранено','Saved'));
 }catch(err){toast(err.message)}finally{if(button?.isConnected)button.disabled=false}
});
let startX=null;
el.addEventListener('touchstart',e=>{if(e.target.closest('.date-card'))startX=e.changedTouches[0].clientX},{passive:true});
el.addEventListener('touchend',e=>{if(startX!==null&&game?.ready===2&&Math.abs(e.changedTouches[0].clientX-startX)>70){game.at++;game.ready=0;render()}startX=null},{passive:true});
async function init(){
 try{const r=await fetch('/api/config');if(r.ok)config=await r.json();}catch{}
 const fragment=new URLSearchParams(location.hash.slice(1));inviteToken=fragment.get('invite');
 try{
 if(config.url){
  let saved=JSON.parse(sessionStorage.getItem('rs-auth')||'null');
  if(fragment.get('access_token')){const token=fragment.get('access_token'),user=await request('/auth/v1/user','GET',undefined,token);saved={access_token:token,refresh_token:fragment.get('refresh_token'),user,email:user.email};history.replaceState(null,'',location.pathname)}
  if(saved){try{const user=await request('/auth/v1/user','GET',undefined,saved.access_token);putSession({...saved,user,email:user.email});}catch{if(saved.refresh_token){const refreshed=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:saved.refresh_token},null);putSession({...refreshed,email:refreshed.user?.email})}}}
  if(auth)await refreshCloud();
 }
 }catch{putSession(null)}
 if(inviteToken&&config.url){page='invite';try{const info=await rpc('invite_info',{p_token:inviteToken});if(info)guest={data:{},submitted:info.submitted,demo:false};}catch{guest=null}}
 render();
}
render();init();
