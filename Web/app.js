'use strict';
const $ = id => document.getElementById(id);
const C = CalendarMath;
const paths = {
  strike:'M18 6.5C17 3 8 2 7 6.5c-.7 3 2.5 4.4 5 5.5M16 13c5 3 1 8-4 7.5-3 0-5-1-6-3M3 12h18',
  up:'M12 20V4m-7 7 7-7 7 7',down:'M12 4v16m-7-7 7 7 7-7',
  holiday:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  screen:'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 18v3m-5 0h10',
  close:'M6 6l12 12M6 18L18 6',expand:'M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7',
  collapse:'M20 10h-6V4m0 6 7-7M4 14h6v6m0-6-7 7',
  deadline:'M5 21V4c6-5 10 4 15-1v11c-5 5-9-4-15 1',
  done:'M4 13l5 5L20 6',
  event:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  note:'M5 3h14q2 0 2 2v10l-6 6H5q-2 0-2-2V5q0-2 2-2ZM15 21v-6h6M7 8h10M7 12h5',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
};
function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
function el(tag, cls, value) {
  const node = document.createElement(tag);
  node.className=cls;
  if (value !== undefined) node.textContent=value;
  return node;
}
document.querySelectorAll('[data-icon]').forEach(b => {
  b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));
  if (!b.textContent) b.setAttribute('aria-label',b.title);
});
document.querySelectorAll('[data-close]').forEach(b => b.onclick=()=>b.closest('dialog').close());

const native = window.webkit?.messageHandlers?.daymark;
const storageKey='daymark.v1';
const blank=()=>({items:[],notes:{}});
let data, readFailed=false;
function storageError(text) {
  $('error').textContent=text;
  $('error').hidden=false;
}
try {
  data=native ? window.initialCalendar : JSON.parse(localStorage.getItem(storageKey) || 'null') || blank();
  if (!Array.isArray(data.items) || !data.notes) throw Error();
} catch {
  readFailed=true;
  data=blank();
  storageError('Could not read the calendar. Saving is disabled to protect your file.');
}
if(native) document.body.classList.add('mac');
function save() {
  if(readFailed) return;
  try {
    if(native) native.postMessage({action:'save',data});
    else localStorage.setItem(storageKey,JSON.stringify(data));
    $('error').hidden=true;
  } catch {
    storageError('Changes could not be saved. Check available storage.');
  }
}
// The website serves this folder at /app/, one level below the download page.
$('getApp').hidden=native || !location.protocol.startsWith('http');
// Each browser tab saves the whole calendar, so adopt changes made in other tabs.
if(!native) window.addEventListener('storage',e=>{
  if(readFailed || (e.key!==null && e.key!==storageKey)) return;
  let next;
  try { next=JSON.parse(localStorage.getItem(storageKey) || 'null') || blank(); } catch { return; }
  if(!Array.isArray(next.items) || !next.notes) return;
  if(editing) {
    const before=JSON.stringify(editing);
    editing=next.items.find(i=>JSON.stringify(i)===before)||null;
    // It was changed or deleted elsewhere. Saving keeps this version as a new item.
    if(!editing) $('remove').hidden=true;
  }
  data=next;
  activeMonth=null;
  render();
  if($('browse').open) showResults();
  if($('bigNote').open) paperEditor.load(data.notes[activeMonth]||'',data.noteStrikes?.[activeMonth]);
});
const pretty=(d, options)=>d.toLocaleDateString('en-AU',options);
const monthName = d=>pretty(d,{month:'long'});
const shortDay = d=>pretty(d,{day:'numeric',month:'short'});
const longDay = d=>pretty(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const clock = t=>t ? ((Number(t.slice(0,2))+11)%12+1)+t.slice(2)+(t<'12:00'?' am':' pm') : '';
let now=C.key(new Date()), selected=C.parse(now), preferred=selected.getDate();
let weekly=false, wall=false, editing=null, kind, activeMonth, artMonth, toastTimer;
const dayKey=()=>C.key(selected);
const monthKey=()=>dayKey().slice(0,7);
const sorted=()=>[...data.items].sort(C.sort);
const holidayName=h=>h.name+(h.additional?' (additional day)':'');
const holidayInfo=days=>days.map(holidayName).join(' · ')+' — NSW public holiday';
let holidayYear;
function listHolidays(year) {
  holidayYear=year;
  $('holidayYear').textContent=year;
  $('prevYear').disabled=year<=NSWHolidays.firstYear;
  $('nextYear').disabled=year>=9998;
  const list=$('holidayDates');
  list.replaceChildren();
  for(const h of NSWHolidays.forYear(year)) {
    const button=el('button','holidayLink');
    const date=C.parse(h.date);
    const title=el('span','',h.name);
    if(h.additional) title.append(el('small','','Additional day'));
    button.append(el('time','',pretty(date,{weekday:'short',day:'numeric',month:'short'})),title);
    button.onclick=()=>{ $('holidayCalendar').close(); select(date); };
    list.append(button);
  }
  list.scrollTop=0;
  $('holidayFootnote').textContent=year>NSWHolidays.lastPublishedYear
    ? 'Projected from current NSW rules. New declarations may change these dates.'
    : 'Statewide public holidays only. Select a date to see it on your calendar.';
}
$('holidays').onclick=()=>{
  listHolidays(Math.max(NSWHolidays.firstYear,selected.getFullYear()));
  $('holidayCalendar').showModal();
};
$('prevYear').onclick=()=>listHolidays(holidayYear-1);
$('nextYear').onclick=()=>listHolidays(holidayYear+1);
function select(d) {
  selected=d; preferred=d.getDate(); render();
}
function move(n) {
  const dest=weekly ? C.add(selected,n*7) : C.move(selected,n,preferred);
  if(dest.getFullYear()<1001 || dest.getFullYear()>9998) return;
  if(weekly) preferred=dest.getDate();
  selected=dest;render();
}
function setView(week) {weekly=week;render()}
function render() {
  const days=C.range(selected,weekly);
  const sameMonth=days[0].getMonth()===days.at(-1).getMonth();
  const title=weekly && !sameMonth ? pretty(days[0],{month:'short'})+' – '+pretty(days.at(-1),{month:'short'}) : monthName(selected);
  $('period').replaceChildren(title,el('span','',selected.getFullYear()));
  $('month').setAttribute('aria-pressed',!weekly);
  $('week').setAttribute('aria-pressed',weekly);
  if(artMonth!==selected.getMonth()) {
    artMonth=selected.getMonth();
    draw();
  }
  const grid=$('grid');
  grid.classList.toggle('weekly',weekly);
  grid.style.setProperty('--rows',days.length/7);
  grid.replaceChildren();
  const groups=new Map();
  for(const i of sorted()) {
    if(wall && i.kind==='note') continue;
    if(!groups.has(i.date)) groups.set(i.date,[]);
    groups.get(i.date).push(i);
  }
  for(const d of days.slice(0,7)) {
    grid.append(el('div','weekday'+(d.getDay()%6===0?' weekend':''),pretty(d,{weekday:'short'})));
  }
  for(const d of days) {
    const key=C.key(d);
    const cell=el('div','day');
    if(d.getDay()%6===0) cell.classList.add('weekend');
    if(!weekly && d.getMonth()!==selected.getMonth()) cell.classList.add('outside');
    if(key===now) cell.classList.add('current');
    if(!wall && key===dayKey()) cell.classList.add('selected');
    const items=groups.get(key)||[];
    const holidays=NSWHolidays.on(key);
    const description=holidays.length ? ' · '+holidayInfo(holidays) : '';
    cell.setAttribute('aria-label',longDay(d)+description+' · '+items.length+' items');
    cell.tabIndex=wall?-1:0;
    cell.dataset.date=key;
    const head=el('div','dayHead');
    const add=el('button','');
    add.innerHTML=icon('plus');
    add.title='Add to '+shortDay(d);
    add.onclick=e=>{e.stopPropagation();editor(null,key)};
    head.append(el('div','number',d.getDate()));
    cell.append(head);
    if(holidays.length) {
      cell.classList.add('holiday');
      cell.title=holidayInfo(holidays);
      head.append(el('span','off','Off'));
      const names=holidays.map(h=>h.name+(h.additional?' · extra':''));
      cell.append(el('div','holidayName',names.join(' / ')));
    }
    head.append(add);
    const entries=el('div','entries');
    cell.onclick=e=>{
      if(e.target.closest('button'))return;
      if(dayKey()===key) editor(null,key);
      else select(d);
    };
    cell.onkeydown=e=>{
      if(e.target===cell && (e.key==='Enter'||e.key===' ')) {e.preventDefault();editor(null,key)}
    };
    for(const item of items) {
      const chip=el('button','chip '+item.kind+(item.done?' done':''));
      chip.title=[item.title,clock(item.time)].filter(Boolean).join(' · ');
      chip.innerHTML=item.kind==='event'?'<i class="dot"></i>':icon(item.done?'done':item.kind);
      const label=el('span','',item.title);
      if(weekly && item.time) label.append(el('small','',clock(item.time)));
      chip.append(label);
      chip.onclick=()=>editor(item);
      entries.append(chip);
    }
    cell.append(entries);
    if(items.length && !weekly) {
      const more=el('button','more');
      more.hidden=true;
      more.onclick=()=>browse('day',key);
      head.append(more);
    }
    grid.append(cell);
  }
  grid.inert=wall;
  if(!wall) renderSide();
  fit();
}
// Measure after layout, including cards that wrap on portrait displays.
function fit() {
  if(weekly) return;
  const entries=[...document.querySelectorAll('.entries:not(:empty)')];
  for(const container of entries) {
    for(const child of container.children) child.hidden=false;
  }
  const counts=entries.map(container=>{
    const end=container.getBoundingClientRect().bottom;
    return [...container.children].filter(c=>c.getBoundingClientRect().bottom>end+.5);
  });
  entries.forEach((container,i)=>{
    const b=container.parentElement.querySelector('.more');
    counts[i].forEach(c=>c.hidden=true);
    b.hidden=!counts[i].length;
    b.textContent='+'+counts[i].length;
    b.title='Show all items';
  });
}
function row(i, showDate=false) {
  const r=el('div','item '+i.kind+(i.done?' done':''));
  const symbol=el(i.kind==='deadline'?'button':'span','symbol');
  symbol.innerHTML=icon(i.done?'done':i.kind);
  if(i.kind==='deadline'){
    symbol.title=i.done?'Reopen deadline':'Mark complete';
    symbol.onclick=()=>{
      i.done=!i.done;
      save();render();
      if($('browse').open) showResults();
    };
  }
  const summary=el('button','summary');
  summary.title=i.title;
  const date=C.parse(i.date);
  const late=i.date<now && i.kind==='deadline'&&!i.done;
  const when=[];
  if(late) when.push('Overdue');
  if(showDate) when.push(shortDay(date)+(date.getFullYear()!==C.parse(now).getFullYear()?' '+date.getFullYear():''));
  if(i.time) when.push(clock(i.time));
  else if(!showDate) when.push(({event:'All day',deadline:i.done?'Completed':'Deadline',note:'Note'})[i.kind]);
  summary.append(el('strong','',i.title),el('small',late?'late':'',when.join(' · ')));
  summary.onclick=()=>editor(i);
  r.append(symbol,summary);
  return r;
}
function renderSide() {
  const isToday=dayKey()===now;
  $('dayTitle').replaceChildren(isToday?'Today':pretty(selected,{weekday:'long'}),el('small','',pretty(selected,{weekday:isToday?'short':undefined,day:'numeric',month:'short'})));
  const day=sorted().filter(i=>i.date===dayKey());
  const holidays=NSWHolidays.on(dayKey());
  $('dayList').replaceChildren();
  for(const h of holidays) {
    const info=el('div','holidayInfo');
    info.innerHTML=icon('holiday');
    const label=el('div','',h.name);
    label.append(el('small','',h.additional?'Additional NSW public holiday':'NSW public holiday'));
    info.append(label);
    $('dayList').append(info);
  }
  $('dayList').append(...day.map(i=>row(i)));
  if(!day.length && !holidays.length) $('dayList').append(el('div','empty','Nothing scheduled'));
  const future=C.next(data.items,now);
  $('future').replaceChildren(...future.slice(0,5).map(i=>row(i,true)));
  $('all').hidden=!future.length;
  if(!future.length) $('future').append(el('div','empty','No upcoming events or deadlines'));
  $('noteTitle').textContent=monthName(selected);
  if(activeMonth!==monthKey()){
    activeMonth=monthKey();
    padEditor.load(data.notes[activeMonth]||'', data.noteStrikes?.[activeMonth]);
  }
}
function saveNote(field, strikes) {
  const value=field.value;
  if(value) data.notes[activeMonth]=value;
  else delete data.notes[activeMonth];
  if(strikes.length) {
    data.noteStrikes ??= {};
    data.noteStrikes[activeMonth]=strikes;
  } else if(data.noteStrikes) delete data.noteStrikes[activeMonth];
  if(field===$('paper')) padEditor.load(value,strikes);
  save();
}
const padEditor=noteEditor($('pad'),saveNote);
const paperEditor=noteEditor($('paper'),saveNote);
$('expand').onclick=()=>{
  $('bigTitle').textContent=monthName(selected)+' '+selected.getFullYear()+' notes';
  $('bigNote').showModal();
  paperEditor.load($('pad').value,data.noteStrikes?.[activeMonth],$('pad'));
};
$('bigNote').onclose=()=>padEditor.load($('pad').value,data.noteStrikes?.[activeMonth],$('paper'));
function setKind(k){
  kind=k;
  for(const b of $('kinds').children) {
    b.className=b.dataset.kind;
    b.setAttribute('aria-pressed',b.dataset.kind===kind);
  }
  $('timeLabel').hidden=k==='note';
}
for(const b of $('kinds').children) b.onclick=()=>setKind(b.dataset.kind);
function updateHolidayHint(){
  const days=NSWHolidays.on($('date').value);
  $('holidayHint').hidden=!days.length;
  $('holidayHint').textContent=days.length ? holidayInfo(days) : '';
}
$('date').oninput=updateHolidayHint;
function editor(item=null, date=dayKey()) {
  $('browse').close();
  editing=item;
  $('editTitle').textContent=item?'Edit item':'New item';
  $('remove').hidden=!item;
  $('title').value=item?.title||'';
  $('title').setCustomValidity('');
  $('date').value=item?.date||date;
  updateHolidayHint();
  $('details').value=item?.details||'';
  $('time').value=item?.time||'';
  setKind(item?.kind||'event');
  $('editor').showModal();
  $('title').focus();
}
$('title').oninput=()=>$('title').setCustomValidity('');
$('editForm').onsubmit=e=>{
  e.preventDefault();
  const title=$('title').value.trim();
  if(!title) {
    $('title').setCustomValidity('Enter a title.');
    $('title').reportValidity();
    return;
  }
  const item={title,kind,date:$('date').value,time:kind==='note'?'':$('time').value,
    details:$('details').value,done:kind==='deadline' && !!editing?.done};
  if(editing) Object.assign(editing,item);
  else data.items.push(item);
  save();
  $('editor').close();
  select(C.parse(item.date));
};
$('remove').onclick=()=>{
  const removed=editing;
  data.items.splice(data.items.indexOf(removed),1);
  save();$('editor').close();render();
  $('toast').hidden=false;
  $('toast').firstElementChild.textContent='Item deleted';
  $('undo').onclick=()=>{
    data.items.push(removed);save();render();$('toast').hidden=true;
  };
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,8000);
};
let mode, resultDate;
function browse(type, date) {
  mode=type;resultDate=date;
  $('browseTitle').textContent=type==='search'?'Search':type==='day'?longDay(C.parse(date)):'Upcoming';
  $('query').hidden=type!=='search';
  $('query').value='';
  showResults();
  $('browse').showModal();
}
function showResults(){
  const q=$('query').value.toLocaleLowerCase().trim();
  const matches=s=>s.toLocaleLowerCase().includes(q);
  const items=mode==='upcoming'?C.next(data.items,now):sorted().filter(i=>mode==='day'?i.date===resultDate:matches(i.title+' '+i.details+' '+i.date));
  const results=$('results');
  results.replaceChildren(...items.map(i=>row(i,mode!=='day')));
  if(mode==='search') for(const [month,note] of Object.entries(data.notes)) {
    if(!matches(note))continue;
    const d=C.parse(month+'-01');
    const r=row({kind:'note',title:note,date:month+'-01'});
    r.querySelector('small').textContent=monthName(d)+' '+d.getFullYear()+' notes';
    r.querySelector('button').onclick=()=>{
      $('browse').close();select(d);$('expand').click();
    };
    results.append(r);
  }
  if(!results.children.length) results.append(el('div','empty',q?'No matches':'No items'));
}
$('query').oninput=showResults;
$('prev').onclick=()=>move(-1);
$('next').onclick=()=>move(1);
$('today').onclick=()=>select(C.parse(now));
$('week').onclick=()=>setView(true);
$('month').onclick=()=>setView(false);
$('dayAdd').onclick=$('add').onclick=()=>editor();
$('find').onclick=()=>browse('search');
$('all').onclick=()=>browse('upcoming');
let inactivity;
function reveal() {
  if(!wall)return;
  document.body.classList.add('active');
  clearTimeout(inactivity);
  inactivity=setTimeout(()=>document.body.classList.remove('active'),2200);
}
function display(on, resize=true) {
  if(wall===on)return;
  wall=on;
  document.body.classList.toggle('wall',on);
  if(resize) {
    if(native)native.postMessage({action:'display',on});
    else if(on)document.documentElement.requestFullscreen?.().catch(()=>{});
    else if(document.fullscreenElement)document.exitFullscreen();
  }
  reveal();render();
}
$('wall').onclick=()=>display(true);
$('exit').onclick=()=>display(false);
document.onmousemove=reveal;
document.onfullscreenchange=()=>{if(!document.fullscreenElement)display(false,false)};
document.onkeydown=e=>{
  if(document.querySelector('dialog[open]'))return;
  const cmd=e.metaKey||e.ctrlKey;
  const k=e.key.toLowerCase();
  if(cmd && k==='d' && e.shiftKey)display(!wall);
  else if(wall && k==='escape')display(false);
  else if(cmd && k==='f'&&!wall)browse('search');
  else if(cmd && k==='n'&&!wall)editor();
  else if(e.target.matches('input,textarea')||cmd||e.altKey)return;
  else if(k==='arrowleft')move(-1);
  else if(k==='arrowright')move(1);
  else if(k==='n'&&!wall)editor(); // Browsers reserve Command-N.
  else if(k==='t')select(C.parse(now));
  else if(k==='w')setView(true);
  else if(k==='m')setView(false);
  else return;
  e.preventDefault();
};
function updateToday(){
  const current=C.key(new Date());
  if(current===now) return;
  const follow=wall || (dayKey()===now && !document.querySelector('dialog[open],textarea:focus'));
  now=current;
  if(follow)select(C.parse(now));
  else render();
}
setInterval(updateToday,30000);
window.onfocus=updateToday;
function draw(){printLandscape($('landscape'),artMonth,document.documentElement.classList.contains('dark'))}
let drawTimer;
new ResizeObserver(()=>{
  clearTimeout(drawTimer);drawTimer=setTimeout(draw,100);
}).observe($('landscape'));
new ResizeObserver(fit).observe($('grid'));
render();
new MutationObserver(draw).observe(document.documentElement,{attributeFilter:['class']});
