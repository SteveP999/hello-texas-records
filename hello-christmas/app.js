// Hello, Christmas listening room · Hello Texas Records
// Release rules: one day per midnight America/Chicago from Dec 1, 2026. Guests get today and
// earlier; signed-in HTR Insiders get every day and every bonus. The unlisted Christmas video
// IDs live in Firestore (hcVideos/{d01..d25,e04..e20}), never in this file — the server decides
// who may read them.
const FIREBASE_CONFIG={apiKey:"AIzaSyDCEQYAA3uSJhEbBpxDT1c6xw3OfPvV4yA",authDomain:"htr-fans.firebaseapp.com",projectId:"htr-fans",storageBucket:"htr-fans.firebasestorage.app",messagingSenderId:"475143848447",appId:"1:475143848447:web:288a666aa5a4556d6627ca"};
const SDK='https://www.gstatic.com/firebasejs/10.12.0/';
const RETURN_PATH='/hello-christmas/';
const portalLink=mode=>'/htr-fan-portal.html?mode='+mode+'&return='+encodeURIComponent(RETURN_PATH);
function nowForRoom(){
  // ?asof=2026-12-07 previews a date, but only on a local test server.
  const q=new URLSearchParams(location.search).get('asof');
  if(q&&/^\d{4}-\d{2}-\d{2}$/.test(q)&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))return new Date(q+'T12:00:00-06:00');
  return new Date();
}
function chicagoDate(d){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d).map(x=>[x.type,x.value]));return{y:+p.year,m:+p.month,d:+p.day}}
function releaseDay(){const {y,m,d}=chicagoDate(nowForRoom());if(y<2026||(y===2026&&m<12))return 0;if(y===2026&&m===12)return Math.min(d,25);return 25}
function afterChristmas(){if(previewDay!==null)return previewDay>25;const {y,m,d}=chicagoDate(nowForRoom());return y>2026||(y===2026&&m===12&&d>25)}
const pad=n=>String(n).padStart(2,'0');
function videoKey(i){return i>25?'e'+pad(eggs[i-26].day):'d'+pad(i)}
let fb=null,videosReady=false,previewDay=null;
const BATTERY_DAYS=[2,4,6,7];
const BATTERY_SPOTS={2:{x:91.0,y:50.6,r:-14},4:{x:95.8,y:35,r:58},6:{x:54.5,y:6.6,r:-8},7:{x:94.6,y:58,r:9}};
const ROBOT_POS={x:94.5,w:10};
const ROBOT_KEY='htr.hc.robot.v1';
const VANTA_WEBKIT=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||(/Safari\//.test(navigator.userAgent)&&!/Chrom|Edg|Firefox|OPR|Android/.test(navigator.userAgent));
const robotFoundLines=['Found a battery. He’s going to need three more.','Two batteries. Halfway to a working robot.','Three. One more and something’s gonna get loud.','That’s all four. Stand back.'];
let robotState={found:[],done:false},robotBusy=false,robotLoadToken=0,robotToastTimer;   // previewDay: admin-only guest preview (0 = before Dec 1 … 26 = after Christmas)
const ADMIN_EMAIL='speters999@gmail.com';
const guestView=()=>!member||previewDay!==null;
const songs=[
['Night Shift','Disco Snowman','No Rules Tonight'],['Sawyer Price','A Texas Holiday','Still My Favorite Song'],['Vincent Cole','I’ll See You in December','Last Call for Beautiful'],['PULSE7','Snow Globe','Two Nights'],['Quincy Cade','Santa’s Got Soul','Even My Tears'],['Bailey Wade','Single Bells','Stay Gone'],['Vanta','Batteries Not Included','Too Loud'],['The Long Weekend','Christmas Eve With You','Anywhere But Here'],['Rio Valencia','Santa, Tengo un Problema','Buenos Noches'],['Twyla Tate','Leave a Little Christmas for Me','Never Say Forever'],['Harlan Rhodes','Blitzen’s Got the Blues','Pain'],['Elliott Kessler','Still Just a Kid','Promises I Broke'],['Darrell Clayborn','Twelve Nights of Heartbreak','What’d I Do?'],['Skyline Theory','Everybody’s Here','Stay in the Sound'],['NightStrike','The Naughty List','Crash and Burn'],['Western Fires','Another Perfect Christmas','Cassette Hearts'],['Riven Ashton','Santa, Don’t Start With Me','Not My Problem'],['Ivey Wilder','No Silent Night','People Pleaser (Rest In Peace)'],['Quiet Damage','Broken Toys','Nothing Personal'],['Brent Alan','Pass It On','Smoke'],['Lori Hayes','What to Give','Don’t Cost Nothin’'],['Taylor Martin','A Little Peace to Take Along','She Loved Horses'],['Hello Texas','It Ain’t Christmas Till…','Same Damn Band'],['Hill Country Line','Heavenly Peace','I Was A Song'],['HTR Collective','Hello Christmas','']];

const eggs=[
{day:4,artist:'The Brightons',title:'Paper and Bows',bonus:'Yesterday’s Girl',icon:'🎁',label:'sloppily wrapped package',x:61,y:77},
{day:8,artist:'Honey Belles',title:'Candy Cane Hearts',bonus:'Sugar in My Coffee',icon:'💝',label:'candy cane heart',x:45,y:44},
{day:12,artist:'Daniel Kincaid',title:'This Time Next Christmas',bonus:'I Was a Song',icon:'🟢',label:'Christmas wreath',x:96,y:14},
{day:16,artist:'Cheap Silver',title:'All I Got Was Trouble',bonus:'I’m a Fool',icon:'🌿',label:'mistletoe',x:64,y:7},
{day:20,artist:'Avery Ivey',title:'My Favorite Kind of Christmas',bonus:'Wildflower',icon:'☕☕',label:'two cups of coffee',x:88,y:73}];
// Fireside surprises: six artists who aren't on the Christmas album. Guests see each on its day; Insiders see all, darkened until its day.
// x/y/w are % of the room picture. id:'' = video coming soon.
const fireside=[
{day:2, artist:'Parsons Cross',  title:'Touching Heaven',            id:'kT4DwGIQ-7g',img:'fireside/parsons-cross.webp',  x:7.7, y:46.6,w:5.6,   what:'stocking'},
{day:6, artist:'September Skies',title:'Butterflies',                id:'SO5dhlgEASw',img:'fireside/september-skies.webp',x:51.6,y:27.5,w:7.8, what:'butterfly'},
{day:10,artist:'Silent Oblivion',title:'Lift Off',                   id:'5q429V93qZM',img:'fireside/silent-oblivion.webp',x:45.9,y:46.6,w:5.6,   what:'stocking'},
{day:14,artist:'Velvet Static',  title:'Hit the Peak',               id:'mZ-_JQdR29k',img:'fireside/velvet-static.webp',  x:13.4,y:46.6,w:5.6,   what:'stocking'},
{day:18,artist:'BENDER',         title:'Nothing Left in These Lungs',id:'zm0zb26hckg', img:'fireside/bender.webp',         x:40.3,y:46.6,w:5.6,   what:'stocking'},
{day:22,artist:'Stephen Parsons',title:'Enjoy the Ride',             id:'sQ5LEr7sf04', img:'fireside/stephen-parsons.webp',x:12.6,y:75.5,w:10.5,what:'truck'}];
// Santa's List book (NightStrike game): on the floor at the right end of the hearth. Guests from Dec 15; Insiders now (darkened until Dec 15).
const SANTA_BOOK={day:15,x:48.9,y:73.5,w:4.6};
const santaChecked={};   // names checked this visit -> "Checked it twice."
const bonusVideoIds={'Riven Ashton':'M96SAF1Kojs','Twyla Tate':'TrRO0IGalaw','Brent Alan':'HdEayPdL_Js','NightStrike':'QyyQ3DsxoBc','Taylor Martin':'iFykGNmN-FY','Western Fires':'7VeN-N8niPU','Honey Belles':'wOnrkTW5snk','Quincy Cade':'SbuGgjuL5XA','The Long Weekend':'X3NLN7QRA4E','Rio Valencia':'kPNRL-78xbY','Skyline Theory':'BpKP8wW_lnU','Darrell Clayborn':'aK4r16kDopo','Daniel Kincaid':'PUTraCnMmzs','Cheap Silver':'QPMKezDFTow','Quiet Damage':'O8WlyGzE0FM','Elliott Kessler':'If226QCsvE4','PULSE7':'1vS9V5XWL34','Ivey Wilder':'mDsZ8pSADSE','Lori Hayes':'ngkxU-BjJIM','Sawyer Price':'Oc64NmV4Nko','Harlan Rhodes':'mlcc5b50KJ8','Vincent Cole':'ZFJsBPMDdR0','Night Shift':'8lA1sOPqRCw','The Brightons':'smE2f1v082g','Avery Ivey':'Q9NzKjGDa5E','Hello Texas':'UGzt6yG8ohE','Hill Country Line':'1_WL4ipRdsI','Vanta':'nQY5aimo9pU','Bailey Wade':'nZepmSyCRDY'};
const artistLogos={'Night Shift':'logos/night-shift-supplied.webp','Sawyer Price':'logos/sawyer-price.webp','Vincent Cole':'logos/vincent-cole.webp','The Brightons':'logos/brightons.webp','Quincy Cade':'logos/quincy-qc-custom.webp','Vanta':'logos/vanta-logo-trim.webp','Daniel Kincaid':'logos/daniel-kincaid-logo.webp','PULSE7':'logos/pulse7-logo-trim.webp','Twyla Tate':'logos/twyla-tate-logo.webp','Harlan Rhodes':'logos/harlan-rhodes-logo-trim.webp','Darrell Clayborn':'logos/darrell-clayborn-logo.webp','NightStrike':'logos/nightstrike-logo-trim.webp','Skyline Theory':'logos/skyline-theory-logo-trim.webp','Bailey Wade':'logos/bailey-wade-logo.webp','Ivey Wilder':'logos/ivey-two-line.webp','Quiet Damage':'logos/quiet-damage-clear.webp','Riven Ashton':'logos/riven-ashton-logo.webp','Hello Texas':'logos/hello-texas-large.webp','Avery Ivey':'logos/avery-ivey-logo.webp','Rio Valencia':'logos/rio-rv.webp','The Long Weekend':'logos/long-weekend-supplied.webp','Elliott Kessler':'logos/elliott-ek.webp','Lori Hayes':'logos/lori-supplied.webp','Taylor Martin':'logos/taylor-supplied.webp','Hill Country Line':'logos/hill-country-supplied.webp','Western Fires':'logos/western-fires-wf.webp','Brent Alan':'logos/brent-alan-custom.webp'};
const outlinedArtists=new Set(['Night Shift','Vanta','PULSE7','Skyline Theory','Harlan Rhodes','NightStrike','Ivey Wilder']);
let today=releaseDay(), member=null, maxDay=today, current=Math.max(1,today), selected=current, activeVideoId=null, opened=new Set(), videos={};const $=s=>document.querySelector(s),wrap=$('#ornaments'),overlay=$('#overlay'),dialog=$('#dialog');
function initials(s){return s.split(/\s+/).filter(x=>!['The','and','&'].includes(x)).map(x=>x[0]).join('').slice(0,3).toUpperCase()}
const pts=[[56,68],[64,68],[72,68],[80,68],[88,68],[58,58],[65,58],[72,58],[79,58],[86,58],[60,48],[66,48],[72,48],[78,48],[84,48],[63,38],[69,38],[75,38],[81,38],[66,28],[72,28],[78,28],[68,18],[76,18]];
function render(){wrap.innerHTML='';for(let i=1;i<=25;i++){const b=document.createElement('button');b.className='ornament '+(i===25?'star ':'')+(i<current?'done ':'')+(i===current?'current ':'');const p=i===25?[73.5,3.5]:pts[i-1];b.style.left=p[0]+'%';b.style.top=p[1]+'%';b.style.setProperty('--scene-x',p[0]);const revealed=i<current||opened.has(i);const logo=artistLogos[songs[i-1][0]];if(i<=24){b.classList.add('artist-ornament','artist-'+i);const outlined=true;if(outlined)b.classList.add('outline-logo');if(songs[i-1][0]==='Rio Valencia')b.classList.add('rio-round');const paths=['M50 17 C18 17 5 32 8 49 C11 64 35 74 50 96 C65 74 89 64 92 49 C95 32 82 17 50 17 Z','M50 17 C26 17 10 31 10 54 C10 77 27 93 50 93 C73 93 90 77 90 54 C90 31 74 17 50 17 Z','M50 17 C38 24 20 27 19 41 C5 48 7 63 22 70 C20 80 35 81 39 88 C43 98 57 98 61 88 C65 81 80 80 78 70 C93 63 95 48 81 41 C80 27 62 24 50 17 Z','M50 17 C30 20 10 31 10 51 C10 69 30 79 50 96 C70 79 90 69 90 51 C90 31 70 20 50 17 Z','M50 17 C35 30 17 42 17 59 C17 76 35 83 50 96 C65 83 83 76 83 59 C83 42 65 30 50 17 Z','M50 17 C25 20 9 33 12 52 C15 73 37 80 50 96 C63 80 85 73 88 52 C91 33 75 20 50 17 Z','M50 17 C34 22 14 30 13 49 C12 68 32 78 50 96 C68 78 88 68 87 49 C86 30 66 22 50 17 Z','M50 17 C28 17 12 34 12 55 C12 77 28 92 50 92 C72 92 88 77 88 55 C88 34 72 17 50 17 Z','M50 17 C35 26 15 32 15 48 C15 67 35 78 50 96 C65 78 85 67 85 48 C85 32 65 26 50 17 Z','M50 17 C38 22 20 23 19 39 C8 47 10 64 23 71 C24 85 40 86 50 96 C60 86 76 85 77 71 C90 64 92 47 81 39 C80 23 62 22 50 17 Z'];const colors=[['#ba77d3','#562665'],['#85c8bf','#215956'],['#e37b6d','#7e2634'],['#fff09a','#d4a023'],['#9fb4e6','#223b70'],['#ffe99d','#bb7b25'],['#aabbd6','#202f48'],['#704e4b','#271925'],['#384467','#11152d'],['#e5afd3','#5a214f']];const face=document.createElement('span');face.className='ornament-face';face.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="shine-${i}" cx="30%" cy="25%" r="80%"><stop stop-color="${colors[(i-1)%colors.length][0]}"/><stop offset="1" stop-color="${colors[(i-1)%colors.length][1]}"/></radialGradient></defs><path d="${songs[i-1][0]==='Rio Valencia'?paths[1]:paths[(i-1)%paths.length]}" fill="url(#shine-${i})" stroke="#e8ca82" stroke-width="2.5"/><path d="M41 17 L43 10 L57 10 L59 17 Z" fill="#d7b568" stroke="#ffe5a0" stroke-width="2"/><circle cx="50" cy="6" r="4" fill="none" stroke="#e8ca82" stroke-width="2"/></svg>`;b.append(face);b.classList.add(i>current?'artist-upcoming':i===current?'artist-today':'artist-revealed');if(outlined){if(logo){const img=document.createElement('img');img.src=(!revealed && songs[i-1][0]!=='Night Shift')?'logos/sil-'+songs[i-1][0].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.webp':logo;img.alt='';b.append(img)}else{const monogram=document.createElement('span');monogram.className='outline-monogram';monogram.textContent=initials(songs[i-1][0]);b.append(monogram)}if(!revealed){b.classList.add('logo-unlit');const number=document.createElement('span');number.className='outline-number';number.textContent=i;b.append(number)}else b.classList.add('logo-lit')}else if(i<current&&logo){const img=document.createElement('img');img.src=logo;img.alt='';b.append(img)}else if(i<current){const monogram=document.createElement('span');monogram.className='ornament-monogram';monogram.textContent=initials(songs[i-1][0]);b.append(monogram)}else{const number=document.createElement('span');number.className='ornament-number';number.textContent=i;b.append(number)}if(i<current)b.title=songs[i-1][0]}else{if(opened.has(25)){const img=document.createElement('img');img.src='logos/htr-logo.webp';img.alt='';img.className='star-logo';b.append(img)}else{b.textContent='25'}}b.setAttribute('aria-label',i===25?'Christmas Day finale':`December ${i}${revealed?' · '+songs[i-1][0]:''}`);if(i>maxDay){b.classList.add('locked');b.setAttribute('aria-disabled','true')}b.onclick=()=>i>maxDay?invite('day',i):show(i);wrap.append(b)}renderEggs();renderFireside();renderSantaBook();$('#daylabel').textContent='December '+current;$('#prev').disabled=current===1;$('#next').disabled=current>=Math.max(1,maxDay);$('#prev').disabled=current===1||maxDay<1;updateGift(false);}
function stopVideo(){$('#yt-fallback').hidden=true;const frame=$('#video');frame.src='about:blank';frame.hidden=true;$('#cover').hidden=false;$('#play').hidden=false}
function show(i){$('#idle-screen').hidden=true;$('#song-menu').hidden=true;$('#welcome').hidden=false;$('#songs-toggle').setAttribute('aria-expanded','false');stopVideo();$('#details').hidden=false;selected=i;opened.add(i);render();updateGift(true);let [a,t]=i>30?[fireside[i-31].artist,fireside[i-31].title]:i>25?[eggs[i-26].artist,eggs[i-26].title]:songs[i-1];const id=i>30?(fireside[i-31].id||null):(videos[videoKey(i)]||null);activeVideoId=id;const thumb=$('#thumbnail');thumb.hidden=!id;$('#fallback').hidden=!!id;thumb.alt=a+' — '+t+' video thumbnail';thumb.onerror=()=>{if(!thumb.dataset.retried){thumb.dataset.retried='1';thumb.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'}else{thumb.hidden=true;$('#fallback').hidden=false}};thumb.dataset.retried='';thumb.src=id?'https://i.ytimg.com/vi/'+id+'/maxresdefault.jpg':'';$('#coverartist').textContent=a;$('#covertitle').textContent=t;$('#artist').textContent=a;$('#detailday').textContent=i>30?'Fireside surprise · December '+fireside[i-31].day:i>25?'Christmas surprise · Meet the artist':'December '+i+' · '+(i===25?'The Christmas Day finale':'Meet the artist');$('#description').textContent=i>30?'Not a Christmas song. Hung by the chimney with care anyway. Meet '+a+' and “'+t+'.”':i===25?'The artists of Hello Texas Records come together for the grand finale of Hello, Christmas.':'Discover “'+t+'” from '+a+', part of the Hello Texas Records Christmas collection.';$('#playnotice').textContent='';overlay.hidden=false;$('#close').focus()}
function modal(html){$('#dialogbody').innerHTML=html;dialog.showModal()}
$('#prev').onclick=()=>{if(current>1){current--;stopVideo();overlay.hidden=true;$('#idle-screen').hidden=false;$('#song-menu').hidden=true;$('#welcome').hidden=false;$('#songs-toggle').setAttribute('aria-expanded','false');render()}};$('#next').onclick=()=>{if(current<maxDay){current++;stopVideo();overlay.hidden=true;$('#idle-screen').hidden=false;$('#song-menu').hidden=true;$('#welcome').hidden=false;$('#songs-toggle').setAttribute('aria-expanded','false');render()}};$('#close').onclick=()=>{stopVideo();overlay.hidden=true;$('#idle-screen').hidden=false};function selection(){return selected>30?{artist:fireside[selected-31].artist,bonus:''}:selected>25?eggs[selected-26]:{artist:songs[selected-1][0],bonus:songs[selected-1][2]}}
function updateGift(glow){const data=selection(),gift=$('#gift');gift.setAttribute('aria-label',data.bonus?'Bonus song: '+data.bonus+' by '+data.artist:'No bonus song selected for '+data.artist);gift.querySelector('.gift-hint').textContent=data.bonus?'Bonus: '+data.bonus+' · '+data.artist:'No bonus song selected';const mobile=$('#mobile-gift');mobile.textContent=data.bonus?'Unwrap '+data.artist+'’s bonus':'Explore the bonus gift';mobile.setAttribute('aria-label',gift.getAttribute('aria-label'));gift.classList.remove('gift-glowing');mobile.classList.remove('gift-glowing')}
function openGift(){if(guestView()){invite('bonus');return}const {artist,bonus}=selection();const id=bonusVideoIds[artist];modal(`<div class="eyebrow">An artist bonus</div><h2>More from ${artist}</h2>${bonus?`<p><strong>${bonus}</strong></p>${id?'<button class="primary watchbonus">Watch bonus video</button>':'<p class="notice">This bonus video is coming soon.</p>'}`:'<p class="notice">A bonus song has not been selected.</p>'}<button class="ghost closeaction">Back to the room</button>`);dialog.querySelector('.closeaction').onclick=()=>dialog.close();if(id)dialog.querySelector('.watchbonus').onclick=()=>{dialog.close();showBonus(artist,bonus,id)};$('#gift').classList.remove('gift-glowing')}
function showBonus(artist,title,id){show(selected);activeVideoId=id;$('#detailday').textContent='Bonus song · '+artist;$('#artist').textContent=artist;$('#description').textContent='Enjoy “'+title+'” from '+artist+'.';$('#coverartist').textContent=artist;$('#covertitle').textContent=title;const thumb=$('#thumbnail');thumb.hidden=false;$('#fallback').hidden=true;thumb.alt=artist+' — '+title+' video thumbnail';thumb.dataset.retried='';thumb.onerror=()=>{if(!thumb.dataset.retried){thumb.dataset.retried='1';thumb.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'}else{thumb.hidden=true;$('#fallback').hidden=false}};thumb.src='https://i.ytimg.com/vi/'+id+'/maxresdefault.jpg';$('#playnotice').textContent='';}
function renderEggs(){const layer=$('#easter-eggs');layer.innerHTML='';const positions=[[57.5,80,8],[64,82,8],[70.5,80.5,8],[77,82,8],[83.5,80.5,8]];eggs.forEach((egg,index)=>{if(egg.day>maxDay)return;const [x,y,w]=positions[index];const object=document.createElement('button');object.className='tree-present'+(egg.day>today?' dim':'');object.style.left=x+'%';object.style.top=y+'%';object.style.width=w+'%';object.style.setProperty('--scene-x',x);object.style.setProperty('--scene-w',w);object.setAttribute('aria-label',egg.artist+' · '+egg.title);object.title=egg.artist+' · '+egg.title;const img=document.createElement('img');img.src='presents/present-'+egg.day+'.webp';img.alt='';object.append(img);object.onclick=()=>show(26+index);layer.append(object)})}
$('#gift').onclick=()=>openGift();$('#mobile-gift').onclick=()=>{openGift();$('#mobile-gift').classList.remove('gift-glowing')};$('#mobile-close-menu').onclick=()=>$('#songs-toggle').click();$('#insider').onclick=()=>member?accountModal():invite('header');$('#about').onclick=()=>aboutModal();$('#play').onclick=()=>{const id=activeVideoId;if(!id){$('#playnotice').textContent=selected>30?'Video coming soon. Santa’s still wrapping it.':videosReady?'This one’s still warming up. Try again in a minute.':'Hang on, still finding the remote.';return}$('#cover').hidden=true;const frame=$('#video');frame.src='https://www.youtube.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0';const yt=$('#yt-fallback');yt.href='https://www.youtube.com/watch?v='+id;yt.hidden=false;frame.hidden=false;$('#play').hidden=true;$('#details').hidden=true;$('#playnotice').textContent=''};$('.closemodal').onclick=()=>dialog.close();render();updateBanner();robotInit();flagStarInit();startAuth();

document.querySelectorAll('.tip button').forEach(button=>button.onclick=()=>{const p=button.nextElementSibling;p.hidden=!p.hidden;button.setAttribute('aria-expanded',String(!p.hidden))});

$('#songs-toggle').onclick=()=>{const menu=$('#song-menu');const opening=menu.hidden;stopVideo();overlay.hidden=true;$('#idle-screen').hidden=false;menu.hidden=!opening;$('#welcome').hidden=opening;$('#songs-toggle').setAttribute('aria-expanded',String(opening));if(opening){const list=$('#song-list');list.innerHTML='';const available=songs.map((song,index)=>({song,day:index+1})).filter(({day})=>day<=25&&(day<current||opened.has(day)));$('#song-empty').hidden=available.length>0;for(const {song,day} of available){const button=document.createElement('button');button.textContent=`December ${day} · ${song[0]} — ${song[1]}`;button.onclick=()=>show(day);list.append(button)}const label=document.createElement('p');label.textContent='Gift songs available so far';list.append(label);eggs.forEach((egg,index)=>{if(egg.day>maxDay)return;const button=document.createElement('button');button.textContent=`December ${egg.day} surprise · ${egg.artist} — ${egg.title}`;button.onclick=()=>show(26+index);list.append(button)});let fsLabel=false;fireside.forEach((s,index)=>{if(s.day>maxDay)return;if(!fsLabel){const l=document.createElement('p');l.textContent='Fireside surprises';list.append(l);fsLabel=true}const b=document.createElement('button');b.textContent=`December ${s.day} · ${s.artist} — ${s.title}`;b.onclick=()=>show(31+index);list.append(b)});$('#song-empty').hidden=available.length>0}};

// ---------- HTR Insider (existing htr-fans Firebase login) ----------
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function startAuth(){
  try{
    const [A,U,F]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
    const app=A.initializeApp(FIREBASE_CONFIG);
    fb={auth:U.getAuth(app),db:F.getFirestore(app),U,F};
    U.onAuthStateChanged(fb.auth,async user=>{
      member=user?{uid:user.uid,email:(user.email||'').toLowerCase(),name:await firstName(user)}:null;
      if(!member||member.email!==ADMIN_EMAIL)previewDay=null;
      applyAccess();
      if(guestView()&&current>Math.max(1,maxDay)){current=Math.max(1,maxDay);selected=current;stopVideo();overlay.hidden=true;$('#idle-screen').hidden=false}
      render();updateBanner();loadVideos();robotAuthChanged();
    });
  }catch(e){console.warn('HTR Insider login unavailable',e);videosReady=true;updateBanner();localTestAdmin()}
}
async function firstName(user){
  try{const s=await fb.F.getDoc(fb.F.doc(fb.db,'users',user.uid));if(s.exists()&&s.data().firstName)return s.data().firstName}catch(e){}
  return (user.displayName||user.email||'Insider').split(/[\s@]/)[0];
}
async function loadVideos(){
  if(!fb)return;
  const keys=[];for(let i=1;i<=maxDay;i++)keys.push('d'+pad(i));eggs.forEach(e=>{if(e.day<=maxDay)keys.push('e'+pad(e.day))});
  await Promise.all(keys.filter(k=>!(k in videos)).map(async k=>{
    try{const s=await fb.F.getDoc(fb.F.doc(fb.db,'hcVideos',k));if(s.exists()&&s.data().videoId)videos[k]=s.data().videoId}catch(e){/* not released yet for this visitor */}
  }));
  videosReady=true;
  if(!overlay.hidden&&!activeVideoId&&$('#video').hidden)show(selected);
}

// ---------- Invitations and account ----------
function invite(reason,day,who){
  const join=portalLink('join'),signin=portalLink('signin');
  const copy={
    bonus:['Insiders only','That one’s wrapped for Insiders.','Every artist left a little something extra under the tree. HTR Insider is free (we checked twice), and it unlocks every bonus song plus all 25 days, right now. No waiting up for midnight.'],
    header:['HTR Insider','Skip the line to Christmas.','HTR Insider is free. Sign in and the whole tree lights up: all 25 days, every bonus, every present. Sign out and it goes back to one door a day, which is honestly more festive, but your call.'],
    arrive:['Arriving soon',`${who} arrives December ${day}.`,`It’s hanging right there, waiting. It opens at midnight, Central time, on December ${day}. Or sign in to HTR Insider (free) and open it now. We won’t tell anybody.`],
    day:['Not yet',`December ${day} isn’t open yet.`,`It lights up at midnight, Central time, on December ${day}. Or sign in to HTR Insider (free) and open it now. We won’t tell anybody.`]
  }[reason];
  modal(`<div class="eyebrow">${copy[0]}</div><h2>${copy[1]}</h2><p>${copy[2]}</p><div class="actions"><a class="primary" href="${join}">Join free</a><a class="ghost" href="${signin}">Sign in</a></div><button class="ghost closeaction">Back to the room</button>`);
  dialog.querySelector('.closeaction').onclick=()=>dialog.close();
}
function accountModal(){
  modal(`<div class="eyebrow">HTR Insider</div><h2>You’re in, ${esc(member.name)}.</h2><p>The whole tree’s unlocked. Go ahead and peek. Some of these artists put more into the bonus song than the single, and frankly we’re not mad about it.</p><div class="actions"><button class="primary closeaction">Back to the room</button>${member.email===ADMIN_EMAIL?'<button class="ghost previewbtn">Preview as a guest</button>':''}<button class="ghost signout">Sign out</button></div>`);
  const pb=dialog.querySelector('.previewbtn');if(pb)pb.onclick=()=>{dialog.close();startPreview()};
  dialog.querySelector('.closeaction').onclick=()=>dialog.close();
  dialog.querySelector('.signout').onclick=async()=>{dialog.close();await fb.U.signOut(fb.auth)};
}
function aboutModal(){
  modal(`<div class="eyebrow">Hello Texas Records</div><h2>Pull up a chair.</h2><p>Hello, Christmas is twenty-five new Christmas songs from the HTR roster, one a day, December 1 through Christmas. Every midnight (Central time, because that’s where the coffee is) another ornament lights up. Tap it, meet the artist, press play.</p><p>Anybody can come in and hang out. Today’s song and every one before it are open to everyone. HTR Insiders (also free, we’re not monsters) get the whole tree right now, plus a little something extra from each artist.</p><p>Keep an eye under the tree. Things show up.</p><button class="ghost closeaction">Back to the room</button>`);
  dialog.querySelector('.closeaction').onclick=()=>dialog.close();
}
function updateBanner(){
  const t=$('#banner-text'),j=`<a href="${portalLink('join')}">join free</a>`,s=`<a href="${portalLink('signin')}">sign in</a>`;
  $('#insider').textContent=member?'✦ '+member.name:'HTR Insider ✦';
  $('.preview').classList.toggle('previewing',previewDay!==null);
  if(previewDay!==null)t.innerHTML=previewBar();
  else if(member)t.innerHTML=`Signed in as ${esc(member.name)}. The whole tree’s yours.`;
  else if(today<1)t.innerHTML=`Doors open December 1. Insiders get in early: ${s} or ${j}.`;
  else if(afterChristmas())t.innerHTML=`All 25 doors are open. Merry Christmas, you made it. Bonus songs are for Insiders: ${s} or ${j}.`;
  else t.innerHTML=`A new door opens every midnight, Central time. Insiders get the whole tree now: ${s} or ${j}.`;
  const closed=guestView()&&today<1;
  $('#tv-title').textContent=closed?'Doors open December 1':'Come on in. Stay awhile.';
  $('#tv-sub').textContent=closed?'The first ornament lights up at midnight, Central time.':'Explore the tree for a new song and artist each day.';
  const mi=$('.mobile-intro div');
  mi.querySelector('strong').textContent=closed?'Doors open December 1':'Come on in. Stay awhile.';
  mi.querySelector('span').textContent=closed?'The first ornament lights up at midnight, Central time.':'Tap an ornament to discover a song and artist.';
}

// ---------- Fireside surprises (mantel stockings, butterfly, truck) ----------
function firesideButton(s,index,inRow){
  const b=document.createElement('button'),open=s.day<=maxDay,lit=s.day<=today;   // open = can play it; lit = its day has come
  b.type='button';b.className='fireside '+s.what+(lit?' open':' dim')+(s.day===today?' today':'');
  const img=document.createElement('img');img.src=s.img;img.alt='';b.append(img);
  const when=`Lights up Dec ${s.day}`;
  if(inRow){const c=document.createElement('span');c.className='fs-cap';c.textContent=lit?s.artist:when;b.append(c)}
  else{b.style.left=s.x+'%';b.style.top=s.y+'%';b.style.width=s.w+'%';if(!lit)b.dataset.arrive=when}
  b.title=lit?`${s.artist} · ${s.title}`:`${s.artist} · ${s.title} · ${when}`;
  b.setAttribute('aria-label',lit?`${s.artist}, ${s.title}`:`${s.artist}, ${s.title}, lights up December ${s.day}`);
  b.onclick=()=>open?show(31+index):invite('arrive',s.day,s.artist);
  return b;
}
function renderFireside(){
  const wall=$('#fireside'),row=$('#mobile-fireside');
  if(wall){wall.innerHTML='';fireside.forEach((s,i)=>{if(s.day<=maxDay)wall.append(firesideButton(s,i,false))})}
  if(row){row.innerHTML='';const avail=fireside.map((s,i)=>[s,i]).filter(([s])=>s.day<=maxDay).sort((a,b)=>a[0].day-b[0].day);avail.forEach(([s,i])=>row.append(firesideButton(s,i,true)));row.parentElement.hidden=!avail.length}
}

// ---------- Santa's List (NightStrike, "The Naughty List") ----------
// The game logic is naughty-list.js (window.HTRNaughtyList.check): same name, same verdict, special names included.
function santaBookButton(inRow){
  const b=document.createElement('button');b.type='button';b.className='fireside santa-book'+(SANTA_BOOK.day>today?' dim':'')+(SANTA_BOOK.day===today?' today':'');if(SANTA_BOOK.day>today)b.dataset.arrive=`Lights up Dec ${SANTA_BOOK.day}`;
  const img=document.createElement('img');img.src='fireside/santas-list.webp';img.alt='';b.append(img);
  if(inRow){const c=document.createElement('span');c.className='fs-cap';c.textContent='Santa’s List';b.append(c)}
  else{b.style.left=SANTA_BOOK.x+'%';b.style.top=SANTA_BOOK.y+'%';b.style.width=SANTA_BOOK.w+'%'}
  b.title='Santa’s List';b.setAttribute('aria-label','Santa’s List: check a name');
  b.onclick=()=>openSantaBook(b);
  return b;
}
function renderSantaBook(){
  const wall=$('#fireside'),row=$('#mobile-fireside');
  if(!window.HTRNaughtyList||SANTA_BOOK.day>maxDay)return;
  if(wall)wall.append(santaBookButton(false));
  if(row){row.append(santaBookButton(true));row.parentElement.hidden=false}
}
function openSantaBook(opener){
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ov=document.createElement('div');ov.className='santa-overlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','santa-title');
  ov.innerHTML=`<div class="santa-sheet" data-page="left">
  <button class="santa-x" type="button" aria-label="Close Santa’s List and return to the room">×</button>
  <div class="santa-page santa-left">
    <p class="santa-eyebrow">NightStrike presents</p>
    <h2 class="santa-title" id="santa-title">Santa’s List</h2>
    <p class="santa-sub">Santa’s list leaked. Type a name and find out where they landed.</p>
    <form class="santa-form" novalidate>
      <label class="santa-label" for="santa-name">Whose name are we checking?</label>
      <input class="santa-input" id="santa-name" type="text" maxlength="80" autocomplete="off" enterkeyhint="go" placeholder="Your name, or somebody else’s">
      <button class="santa-btn" type="submit">Check the list</button>
    </form>
    <p class="santa-error" aria-live="polite"></p>
    <button class="santa-link santa-back" type="button">Back to the room</button>
  </div>
  <div class="santa-page santa-right" aria-live="polite">
    <p class="santa-wait">The verdict goes here. Santa’s pen is ready.</p>
  </div>
</div>`;
  document.body.append(ov);document.body.classList.add('santa-open');
  const book=ov.querySelector('.santa-sheet'),form=ov.querySelector('form'),input=ov.querySelector('input'),err=ov.querySelector('.santa-error'),right=ov.querySelector('.santa-right');
  function close(){ov.remove();document.body.classList.remove('santa-open');document.removeEventListener('keydown',onKey);if(opener&&opener.focus)opener.focus()}
  function onKey(e){if(e.key==='Escape')close()}
  function page(p){book.dataset.page=p}
  function again(){input.value='';err.textContent='';page('left');input.focus()}
  function verdict(res,who){
    right.innerHTML='';
    const n=document.createElement('p');n.className='santa-checked';n.textContent='Checked: '+who;
    const s=document.createElement('span');s.className='santa-stamp santa-v-'+res.verdict+(reduce?'':' santa-thud');s.textContent=res.label;
    const l=document.createElement('p');l.className='santa-line';l.textContent=res.line;
    const tw=document.createElement('p');tw.className='santa-twice';tw.textContent='Checked it twice. Same answer.';tw.hidden=!santaChecked[res.key];santaChecked[res.key]=true;
    const acts=document.createElement('div');acts.className='santa-actions';
    const a=document.createElement('button');a.type='button';a.className='santa-btn';a.textContent='Check another name';a.onclick=again;
    const p=document.createElement('button');p.type='button';p.className='santa-link';p.textContent='▶ Play The Naughty List · NightStrike';
    p.onclick=()=>{close();show(15)};
    acts.append(a,p);right.append(n,s,l,tw,acts);
  }
  form.addEventListener('submit',ev=>{
    ev.preventDefault();
    const who=input.value.trim(),res=window.HTRNaughtyList.check(who);
    if(res.error){err.textContent=res.error;input.focus();return}
    err.textContent='';input.blur();page('right');
    if(reduce){verdict(res,who);return}
    right.innerHTML='<p class="santa-wait">Checking the list…</p>';
    setTimeout(()=>verdict(res,who),650);
  });
  ov.querySelector('.santa-x').onclick=close;ov.querySelector('.santa-back').onclick=close;
  ov.addEventListener('click',e=>{if(e.target===ov)close()});
  document.addEventListener('keydown',onKey);
  setTimeout(()=>input.focus(),50);
}

// ---------- Admin preview: see the room as a signed-out guest on any day ----------
function applyAccess(){
  if(previewDay!==null){today=Math.min(previewDay,25);maxDay=today}
  else{today=releaseDay();maxDay=member?25:today}
}
function previewLabel(){return previewDay<1?'Before December 1':previewDay>25?'After Christmas':'December '+previewDay}
function previewBar(){return `<strong class="pv-tag">Preview as a guest</strong><button type="button" class="pv-btn" data-pv="-1" aria-label="Previous day"${previewDay<=0?' disabled':''}>◀</button><span class="pv-day">${previewLabel()}</span><button type="button" class="pv-btn" data-pv="1" aria-label="Next day"${previewDay>=26?' disabled':''}>▶</button><button type="button" class="pv-exit" data-pv="exit">Exit preview</button>`}
function setPreview(d){
  previewDay=Math.max(0,Math.min(26,d));applyAccess();
  current=Math.max(1,maxDay);selected=current;opened.clear();stopVideo();overlay.hidden=true;
  $('#idle-screen').hidden=false;$('#song-menu').hidden=true;$('#welcome').hidden=false;
  render();updateBanner();loadVideos();renderBatteries();
}
function startPreview(){setPreview(releaseDay()<1?0:releaseDay())}
$('#banner-text').addEventListener('click',e=>{
  const b=e.target.closest('[data-pv]');if(!b)return;
  if(b.dataset.pv==='exit'){previewDay=null;applyAccess();current=Math.max(1,Math.min(25,today));selected=current;opened.clear();stopVideo();overlay.hidden=true;$('#idle-screen').hidden=false;render();updateBanner();loadVideos();renderBatteries();return}
  setPreview(previewDay+(+b.dataset.pv));
});
function localTestAdmin(){
  // Local testing only (no Firebase): ?testadmin on localhost acts as the signed-in admin.
  if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||!new URLSearchParams(location.search).has('testadmin'))return;
  const tu=new URLSearchParams(location.search).get('testadmin')||'local';if(window.__HTR_FAKE_FB)fb=window.__HTR_FAKE_FB;
  window.__htrTest={signIn:u=>{member={uid:u,email:ADMIN_EMAIL,name:'Steve'};previewDay=null;applyAccess();render();updateBanner();robotAuthChanged()},signOut:()=>{member=null;previewDay=null;applyAccess();render();updateBanner();robotAuthChanged()},state:()=>robotState};
  if(tu==='guest')return;member={uid:tu,email:ADMIN_EMAIL,name:'Steve'};applyAccess();render();updateBanner();robotAuthChanged();
}

// ---------- Find the Batteries: Vanta's robot ----------
// Four AA batteries hide in the room (Dec 2, 4, 6, 7). Guests: each from its day on, saved in this browser.
// Insiders: all now, saved to Firestore hcProgress/{uid} (additive only: arrayUnion, never removes).
// Signing in merges this browser's guest finds into the account. Signing out shows only the guest's own finds.
function bUniq(a){return[...new Set((a||[]).map(Number).filter(d=>BATTERY_DAYS.includes(d)))].sort((x,y)=>x-y)}
function readLocal(key){try{const s=JSON.parse(localStorage.getItem(key)||'null');return s?{found:bUniq(s.found),done:!!s.done}:{found:[],done:false}}catch(e){return{found:[],done:false}}}
function writeLocal(key,st){try{localStorage.setItem(key,JSON.stringify({found:bUniq(st.found),done:!!st.done}))}catch(e){}}
function pendingKey(uid){return'htr.hc.robot.pending.'+uid}
function reduceMotion(){return!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}

function robotInit(){
  const scene=$('#scene');if(!scene||$('#robot-layer'))return;
  const layer=document.createElement('div');layer.id='robot-layer';
  layer.innerHTML=`<div class="robot off" id="robot" style="left:${ROBOT_POS.x}%;width:${ROBOT_POS.w}%;--scene-x:${ROBOT_POS.x};--scene-w:${ROBOT_POS.w}">
  <button class="rb-btn" type="button" aria-describedby="rb-bubble">
    <img class="rb-lying" src="robot/lying-0.webp" alt="">
    <span class="rb-stand" aria-hidden="true"><img class="rb-still" src="robot/vanta-still.webp" alt="">${VANTA_WEBKIT?'<img class="rb-anim" alt="">':'<video class="rb-anim" muted playsinline preload="none" disablepictureinpicture disableremoteplayback><source src="robot/vanta-play.webm" type="video/webm"></video>'}</span>
  </button>
  <span class="rb-bubble" id="rb-bubble" role="status">Who lost the batteries?</span>
  <div class="rb-picks" role="group" aria-label="Pick a Vanta song"><button type="button" class="rb-pick" data-pick="tl" tabindex="-1">▶ Play “Too Loud”</button><button type="button" class="rb-pick" data-pick="bni" tabindex="-1">▶ Play “Batteries Not Included”</button></div>
</div><div class="rb-toast" role="status" aria-live="polite"></div>`;
  scene.append(layer);
  const r=$('#robot');
  r.querySelector('.rb-btn').addEventListener('click',()=>{
    if(robotBusy)return;
    if(robotState.done){robotPicks();return}
    r.classList.add('show-bubble');clearTimeout(r._bt);r._bt=setTimeout(()=>r.classList.remove('show-bubble'),3200);   // phones: tap shows the hint
  });
  const pk=r.querySelector('.rb-picks');
  pk.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(!b)return;hidePicks();
    if(b.dataset.pick==='tl')showBonus('Vanta','Too Loud',bonusVideoIds['Vanta']);else show(songs.findIndex(s=>s[0]==='Vanta')+1)});
  pk.addEventListener('mouseenter',()=>clearTimeout(r._pt));pk.addEventListener('mouseleave',()=>{if(r.classList.contains('show-picks'))r._pt=setTimeout(hidePicks,4000)});
  pk.addEventListener('focusin',()=>clearTimeout(r._pt));
  ['robot/vanta-still.webp','robot/lying-4.webp'].forEach(s=>{const i=new Image();i.src=s});
  robotState=readLocal(ROBOT_KEY);renderRobot();renderBatteries();
  window.addEventListener('online',()=>{if(member)flushPending()});
}
function robotToast(t){const el=$('.rb-toast');if(!el)return;el.textContent=t;el.classList.add('show');clearTimeout(robotToastTimer);robotToastTimer=setTimeout(()=>el.classList.remove('show'),3200)}
function renderRobot(jolt){
  const r=$('#robot');if(!r||robotBusy)return;
  if(robotState.done)vantaLoop();
  const n=Math.min(4,robotState.found.length);
  r.querySelector('.rb-lying').src=`robot/lying-${robotState.done?4:n}.webp`;
  r.classList.toggle('on',robotState.done);r.classList.toggle('off',!robotState.done);
  r.querySelector('.rb-btn').setAttribute('aria-label',robotState.done?'Vanta’s robot, powered on and playing. Tap to pick a song.':`Vanta’s robot, powered off. ${n} of 4 batteries installed.`);
  if(jolt&&!reduceMotion()){r.classList.remove('jolt');void r.offsetWidth;r.classList.add('jolt')}
}
function renderBatteries(){
  const layer=$('#robot-layer');if(!layer)return;
  layer.querySelectorAll('.bt').forEach(e=>e.remove());
  BATTERY_DAYS.forEach(day=>{
    if(day>maxDay||robotState.found.includes(day))return;    // guests: from its day on; Insiders: all
    const s=BATTERY_SPOTS[day],b=document.createElement('button');
    b.type='button';b.className='bt';b.setAttribute('aria-label','AA battery');
    b.style.left=s.x+'%';b.style.top=s.y+'%';b.style.setProperty('--scene-x',s.x);b.style.setProperty('--r',s.r+'deg');
    b.innerHTML='<img src="robot/battery.webp" alt="">';b.onclick=()=>collectBattery(day,b);
    layer.append(b);
  });
}
function collectBattery(day,el){
  if(robotState.found.includes(day))return;               // never twice
  robotState={found:bUniq([...robotState.found,day]),done:robotState.done};
  if(member)saveAccount([day],false);else writeLocal(ROBOT_KEY,robotState);
  el.disabled=true;el.classList.add('bt-grab');setTimeout(()=>el.remove(),520);
  const n=robotState.found.length;robotToast(robotFoundLines[n-1]||`Battery ${n} of 4.`);
  renderRobot(true);
  if(n===BATTERY_DAYS.length&&!robotState.done)setTimeout(powerOn,1100);
}
function powerOn(){
  if(robotState.done)return;
  robotState={found:robotState.found,done:true};
  if(member)saveAccount([],true);else writeLocal(ROBOT_KEY,robotState);
  playPerformance(true);
}
// Account progress (Insiders)
async function saveAccount(days,turnOn){
  if(!member)return false;
  const uid=member.uid,key=pendingKey(uid),p=readLocal(key);
  writeLocal(key,{found:[...p.found,...days],done:p.done||turnOn});    // remembered on this device until the account confirms
  return flushPending(uid);
}
async function flushPending(uid){
  uid=uid||(member&&member.uid);if(!uid||!fb||!fb.F)return false;
  const key=pendingKey(uid),p=readLocal(key);if(!p.found.length&&!p.done)return true;
  try{
    const data={updatedAt:fb.F.serverTimestamp()};
    if(p.found.length)data.batteries=fb.F.arrayUnion(...p.found);
    if(p.done)data.robotOn=true;
    await fb.F.setDoc(fb.F.doc(fb.db,'hcProgress',uid),data,{merge:true});
    const q=readLocal(key),left={found:q.found.filter(d=>!p.found.includes(d)),done:q.done&&!p.done};
    if(left.found.length||left.done)writeLocal(key,left);else localStorage.removeItem(key);
    return true;
  }catch(e){console.warn('Robot progress not saved yet; will retry.',e);return false}
}
async function robotAuthChanged(){
  const tok=++robotLoadToken,guest=readLocal(ROBOT_KEY);
  if(!member){robotState=guest;renderRobot();renderBatteries();return}
  const uid=member.uid,p0=readLocal(pendingKey(uid));
  // This browser's guest finds now belong to this account: move them to its pending save, so the next person to sign in here doesn't get them.
  const pend={found:bUniq([...p0.found,...guest.found]),done:p0.done||guest.done};
  if(guest.found.length||guest.done){writeLocal(pendingKey(uid),pend);try{localStorage.removeItem(ROBOT_KEY)}catch(e){}}
  robotState={found:pend.found,done:pend.done};renderRobot();renderBatteries();
  let acc=null;
  try{if(!fb||!fb.F)throw new Error('offline');const s=await fb.F.getDoc(fb.F.doc(fb.db,'hcProgress',uid));const dd=s.exists()?s.data():{};acc={found:bUniq(dd.batteries),done:!!dd.robotOn}}
  catch(e){console.warn('Saved robot progress unavailable right now.',e)}
  if(tok!==robotLoadToken||!member||member.uid!==uid)return;   // signed out or switched while loading
  if(!acc){robotToast('Can’t reach your saved batteries right now. New finds still count.');return}
  const merged=bUniq([...acc.found,...pend.found]),done=acc.done||pend.done;
  const add=merged.filter(d=>!acc.found.includes(d));
  if(add.length||(done&&!acc.done))flushPending(uid);   // merge guest finds into the account
  robotState={found:merged,done};renderRobot();renderBatteries();
  if(merged.length===BATTERY_DAYS.length&&!done)setTimeout(powerOn,600);
}
// The performance
// iPhone/iPad (every browser there is Safari underneath) and desktop Safari can't show a transparent .webm, so they get the animated .webp copy.
function vantaReady(){   // start loading the performance (called once all four are in, and when he's already on)
  const a=$('#robot .rb-anim');if(!a||a.dataset.ready)return;a.dataset.ready='1';
  if(VANTA_WEBKIT){a._blob=fetch('robot/vanta-play.webp').then(r=>r.ok?r.blob():null).catch(()=>null)}
  else{a.preload='auto';a.load()}
}
async function startVanta(){   // starts the looping performance; resolves true once it's actually playing
  const a=$('#robot .rb-anim');if(!a)return false;vantaReady();
  if(VANTA_WEBKIT){if(a.src)return true;const b=await a._blob;if(!b)return false;a.src=URL.createObjectURL(b);await new Promise(ok=>{a.onload=ok;a.onerror=ok;setTimeout(ok,1500)});return true}
  try{a.muted=true;a.loop=true;await a.play();return true}catch(e){return false}
}
function vantaLoop(){   // powered on: he plays on a loop, silently (still picture if motion is reduced or the video can't play)
  const r=$('#robot');if(!r||robotBusy||reduceMotion()||r.classList.contains('playing'))return;
  startVanta().then(ok=>{if(ok&&robotState.done&&!robotBusy)r.classList.add('playing')});
  if(!r._io&&'IntersectionObserver' in window&&!VANTA_WEBKIT){   // save phone batteries: pause while he's scrolled out of view
    r._io=new IntersectionObserver(es=>{const v=r.querySelector('.rb-anim');if(!v||!r.classList.contains('playing'))return;es[0].isIntersecting?v.play().catch(()=>{}):v.pause()});r._io.observe(r);
  }
}
function playPerformance(fromLying){   // the moment the fourth battery goes in
  const r=$('#robot');if(!r||robotBusy)return;
  if(reduceMotion()){renderRobot();robotPicks();return}
  robotBusy=true;r.classList.remove('on','off','jolt','show-bubble','playing','charging','rising');
  r.querySelector('.rb-lying').src='robot/lying-4.webp';vantaReady();
  r.classList.add('charging');
  setTimeout(async()=>{
    const ok=await startVanta();
    r.classList.remove('charging');robotBusy=false;renderRobot();
    if(ok){r.classList.add('rising','playing');setTimeout(()=>r.classList.remove('rising'),700)}
    setTimeout(robotPicks,ok?12000:300);   // after his first time through, offer the songs (he keeps playing)
  },800);
}
function robotPicks(){   // two small play buttons beside him for about 10 seconds; he never stops playing
  const r=$('#robot');if(!r||!robotState.done)return;
  r.classList.add('show-picks');r.querySelectorAll('.rb-pick').forEach(b=>b.tabIndex=0);
  clearTimeout(r._pt);r._pt=setTimeout(hidePicks,10000);
}
function hidePicks(){const r=$('#robot');if(!r)return;clearTimeout(r._pt);r.classList.remove('show-picks');r.querySelectorAll('.rb-pick').forEach(b=>b.tabIndex=-1)}

// ---------- Texas flag star: Same Damn Band (everyone, any day) ----------
function flagStarInit(){
  const scene=$('#scene');if(!scene||$('#flag-star'))return;
  const b=document.createElement('button');b.type='button';b.id='flag-star';b.className='flag-star';
  b.style.setProperty('--scene-x',55.7);b.setAttribute('aria-label','The star on the Texas flag. A Hello Texas surprise.');
  b.onclick=()=>{
    modal(`<div class="eyebrow">Hello Texas · where it all started</div><h2>Same Damn Band</h2><p>One song. 102 costumes. The first thing Hello Texas ever wrote, dressed up as 102 different bands. Can you tell who it’s pretending to be?</p><div class="actions"><a class="primary" href="/same-damn-band/" target="_blank" rel="noopener">▶ Play Same Damn Band</a><button class="ghost closeaction">Not now</button></div>`);
    dialog.querySelector('.closeaction').onclick=()=>dialog.close();
    dialog.querySelector('a.primary').addEventListener('click',()=>dialog.close());
  };
  scene.append(b);
}
