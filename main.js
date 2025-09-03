import * as idb from './idb.js';
import { pushStoreToFirestore, pushItem } from './firestore-sync.js';

if(!sessionStorage.getItem('loggedIn')) location.href='login.html';

// UI helpers
const sections = document.querySelectorAll('section');
export function show(id){
  sections.forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if(id==='work'){ renderWork(); }
  if(id==='sites'){ renderSites(); }
  if(id==='tasks'){ renderTasks(); }
  if(id==='calendar'){ renderEvents(); }
  if(id==='materials'){ renderMaterials(); }
  if(id==='cutting'){ renderCutting(); }
  if(id==='reports'){ populateSitesForReport(); renderReport(); }
}

document.getElementById('menuToggle').addEventListener('click', ()=>{
  document.getElementById('menuDropdown').classList.toggle('open');
});

// Home render will be handled by listeners
async function renderHome(){
  const events = await idb.getAll('events');
  const logs = await idb.getAll('workLogs');
  const materials = await idb.getAll('materials');
  const homeEvents = document.getElementById('homeEvents'); homeEvents.innerHTML='';
  events.sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,5).forEach(e=>{ const d=document.createElement('div'); d.className='entry-card'; d.innerHTML=`<strong>${e.title}</strong> — ${new Date(e.date).toLocaleString()}</br>${e.site||''}`; homeEvents.appendChild(d); });
  const homeLogs = document.getElementById('homeLogs'); homeLogs.innerHTML='';
  logs.sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5).forEach(l=>{ const d=document.createElement('div'); d.className='entry-card'; d.innerHTML=`${new Date(l.date).toLocaleDateString()} — ${l.site||''}<br>${(l.tasks||[]).map(t=>t.task+'('+t.hours+'h)').join(', ')}`; homeLogs.appendChild(d); });
  const homeM = document.getElementById('homeMaterials'); homeM.innerHTML='';
  materials.filter(m=>m.status==='Pending').slice(0,5).forEach(m=>{ const d=document.createElement('div'); d.className='entry-card'; d.innerHTML=`${m.name} — ${m.due}`; homeM.appendChild(d); });
}

// Work Log functions
const taskRows = document.getElementById('taskRows');
function addTaskRow(preset={task:'',hours:''}){
  const row = document.createElement('div'); row.className='row';
  const sel = document.createElement('select'); sel.className='taskSel';
  const hrs = document.createElement('input'); hrs.type='number'; hrs.step='0.25'; hrs.min='0'; hrs.className='taskHrs'; hrs.placeholder='Hours'; hrs.value=preset.hours||'';
  const del = document.createElement('button'); del.className='btn small'; del.textContent='Delete Row'; del.onclick=()=>row.remove();
  row.appendChild(sel); row.appendChild(hrs); row.appendChild(del); taskRows.appendChild(row);
  populateTaskOptions(sel, preset.task);
}
document.getElementById('addTaskRowBtn').addEventListener('click', ()=> addTaskRow());

async function populateTaskOptions(selectEl, selected){
  const tasks = await idb.getAll('tasks');
  selectEl.innerHTML='';
  tasks.forEach(t=>{ const o=document.createElement('option'); o.value=t.name; o.textContent=t.name; if(t.name===selected) o.selected=true; selectEl.appendChild(o); });
}

async function populateSitesToSelect(){
  const sites = await idb.getAll('sites');
  ['logSite','eventSite','matSite'].forEach(id=>{ const sel=document.getElementById(id); if(!sel) return; sel.innerHTML=''; sites.forEach(s=>{ const o=document.createElement('option'); o.value=s.name; o.textContent=s.name; sel.appendChild(o); }); });
  // for report selector
  const rsel = document.getElementById('reportSite'); if(rsel){ rsel.innerHTML=''; const op=document.createElement('option'); op.value=''; op.textContent='Select Site'; rsel.appendChild(op); sites.forEach(s=>{ const o=document.createElement('option'); o.value=s.name; o.textContent=s.name; rsel.appendChild(o); }); }
}

document.getElementById('saveLogBtn').addEventListener('click', async ()=>{
  const rows = Array.from(document.querySelectorAll('#taskRows .row')).map(r=>{ const task=r.querySelector('.taskSel').value; const hours=r.querySelector('.taskHrs').value; return task && hours ? {task,hours} : null; }).filter(Boolean);
  const entry = { id: Date.now().toString(), date: document.getElementById('logDate').value, site: document.getElementById('logSite').value, tasks: rows, notes: document.getElementById('logNotes').value };
  await idb.putItem('workLogs', entry);
  try{ await pushItem('workLogs', entry);}catch(e){console.warn(e)}
  renderWork();
});

async function renderWork(){
  const out = document.getElementById('logsList'); out.innerHTML='';
  const logs = await idb.getAll('workLogs');
  logs.sort((a,b)=>new Date(a.date)-new Date(b.date));
  logs.forEach(l=>{
    const card=document.createElement('div'); card.className='entry-card'; card.innerHTML=`<strong>${new Date(l.date||'').toLocaleDateString()}</strong><br>${l.site}<br>${(l.tasks||[]).map(t=>t.task+' ('+t.hours+'h)').join(', ')}<br>${l.notes||''}`;
    const act=document.createElement('div'); act.className='entry-actions';
    const e=document.createElement('button'); e.className='btn small'; e.textContent='Delete'; e.onclick=async ()=>{ if(confirm('Delete this log?')){ await idb.deleteItemById('workLogs', l.id); renderWork(); try{ await pushStoreToFirestore('workLogs'); }catch(e){}} };
    act.appendChild(e); card.appendChild(act); out.appendChild(card);
  });
}

// Sites
document.getElementById('saveSiteBtn').addEventListener('click', async ()=>{
  const s = { id: Date.now().toString(), name: document.getElementById('siteName').value, address: document.getElementById('siteAddress').value, contact: document.getElementById('siteContact').value, notes: document.getElementById('siteNotes').value };
  await idb.putItem('sites', s); try{ await pushItem('sites', s);}catch(e){}
  renderSites();
});
async function renderSites(){
  const out=document.getElementById('sitesList'); out.innerHTML='';
  const sites = await idb.getAll('sites');
  sites.forEach(s=>{ const card=document.createElement('div'); card.className='entry-card'; card.innerHTML=`<strong>${s.name}</strong><br>${s.address||''}<br>${s.contact||''}<br>${s.notes||''}`;
    const act=document.createElement('div'); act.className='entry-actions';
    const del=document.createElement('button'); del.className='btn small'; del.textContent='Delete'; del.onclick=async ()=>{ if(confirm('Delete site?')){ await idb.deleteItemById('sites', s.id); renderSites(); try{ await pushStoreToFirestore('sites'); }catch(e){} } };
    act.appendChild(del); card.appendChild(act); out.appendChild(card);
  });
  populateSitesToSelect();
}

// Tasks
document.getElementById('addTaskBtn').addEventListener('click', async ()=>{
  const name = document.getElementById('newTask').value.trim(); if(!name) return;
  const t = { id: Date.now().toString(), name };
  await idb.putItem('tasks', t); try{ await pushItem('tasks', t);}catch(e){};
  renderTasks(); document.getElementById('newTask').value='';
});
async function renderTasks(){ const out=document.getElementById('tasksList'); out.innerHTML=''; const ts=await idb.getAll('tasks'); ts.forEach(t=>{ const card=document.createElement('div'); card.className='entry-card'; card.innerHTML=`${t.name}`; const a=document.createElement('div'); a.className='entry-actions'; const del=document.createElement('button'); del.className='btn small'; del.textContent='Delete'; del.onclick=async ()=>{ if(confirm('Delete task?')){ await idb.deleteItemById('tasks', t.id); renderTasks(); try{ await pushStoreToFirestore('tasks'); }catch(e){} } }; a.appendChild(del); card.appendChild(a); out.appendChild(card); }); }

// Events
document.getElementById('saveEventBtn').addEventListener('click', async ()=>{
  const ev={ id: Date.now().toString(), title: document.getElementById('eventTitle').value, date: document.getElementById('eventDateTime').value, site: document.getElementById('eventSite').value, notes: document.getElementById('eventNotes').value };
  await idb.putItem('events', ev); try{ await pushItem('events', ev);}catch(e){}; renderEvents();
});
async function renderEvents(){ const out=document.getElementById('eventsList'); out.innerHTML=''; const ev=await idb.getAll('events'); ev.sort((a,b)=>new Date(a.date)-new Date(b.date)); ev.forEach(e=>{ const card=document.createElement('div'); card.className='entry-card'; card.innerHTML=`<strong>${e.title}</strong><br>${new Date(e.date||'').toLocaleString()}<br>${e.site||''}<br>${e.notes||''}`; const a=document.createElement('div'); a.className='entry-actions'; const del=document.createElement('button'); del.className='btn small'; del.textContent='Delete'; del.onclick=async ()=>{ if(confirm('Delete event?')){ await idb.deleteItemById('events', e.id); renderEvents(); try{ await pushStoreToFirestore('events'); }catch(err){} } }; a.appendChild(del); card.appendChild(a); out.appendChild(card); }); populateSitesToSelect(); }

// Materials
document.getElementById('saveMaterialBtn').addEventListener('click', async ()=>{
  const m={ id: Date.now().toString(), name: document.getElementById('matName').value, site: document.getElementById('matSite').value, due: document.getElementById('matDue').value, notes: document.getElementById('matNotes').value, status: document.getElementById('matStatus').value };
  await idb.putItem('materials', m); try{ await pushItem('materials', m);}catch(e){}; renderMaterials();
});
async function renderMaterials(){ const out=document.getElementById('materialsList'); out.innerHTML=''; const mats=await idb.getAll('materials'); mats.sort((a,b)=>new Date(a.due||'')-new Date(b.due||'')); mats.forEach(m=>{ const card=document.createElement('div'); card.className='entry-card'; card.innerHTML=`<strong>${m.name}</strong> — ${m.due||''} <span class='pill'>${m.status||''}</span><br>${m.site||''}<br>${m.notes||''}`; const a=document.createElement('div'); a.className='entry-actions'; const del=document.createElement('button'); del.className='btn small'; del.textContent='Delete'; del.onclick=async ()=>{ if(confirm('Delete material?')){ await idb.deleteItemById('materials', m.id); renderMaterials(); try{ await pushStoreToFirestore('materials'); }catch(e){} } }; a.appendChild(del); card.appendChild(a); out.appendChild(card); }); populateSitesToSelect(); }

// Cutting list
document.getElementById('addCutBtn').addEventListener('click', async ()=>{
  const it = document.getElementById('cuttingItem').value.trim(); if(!it) return;
  const c={ id: Date.now().toString(), item: it };
  await idb.putItem('cuttingList', c); try{ await pushItem('cuttingList', c);}catch(e){}; renderCutting(); document.getElementById('cuttingItem').value='';
});
async function renderCutting(){ const out=document.getElementById('cuttingList'); out.innerHTML=''; const items=await idb.getAll('cuttingList'); items.forEach(i=>{ const card=document.createElement('div'); card.className='entry-card'; card.innerHTML=`${i.item}`; const a=document.createElement('div'); a.className='entry-actions'; const del=document.createElement('button'); del.className='btn small'; del.textContent='Delete'; del.onclick=async ()=>{ if(confirm('Delete item?')){ await idb.deleteItemById('cuttingList', i.id); renderCutting(); try{ await pushStoreToFirestore('cuttingList'); }catch(e){} } }; a.appendChild(del); card.appendChild(a); out.appendChild(card); }); }

// Reports
function populateSitesForReport(){ populateSitesToSelect(); }
async function renderReport(){ const site=document.getElementById('reportSite').value; const out=document.getElementById('reportOutput'); out.innerHTML=''; if(!site) return; const wl=(await idb.getAll('workLogs')).filter(w=>w.site===site); const mats=(await idb.getAll('materials')).filter(m=>m.site===site); const ev=(await idb.getAll('events')).filter(e=>e.site===site); if(wl.length){ const div=document.createElement('div'); div.className='panel'; div.innerHTML='<h3>Work Logs</h3>'; wl.forEach(w=>{ const c=document.createElement('div'); c.className='entry-card'; c.innerHTML=`<strong>${new Date(w.date||'').toLocaleDateString()}</strong><br>${(w.tasks||[]).map(t=>t.task+' ('+t.hours+'h)').join(', ')}<br>${w.notes||''}`; div.appendChild(c); }); out.appendChild(div);} if(mats.length){ const div=document.createElement('div'); div.className='panel'; div.innerHTML='<h3>Materials</h3>'; mats.forEach(m=>{ const c=document.createElement('div'); c.className='entry-card'; c.innerHTML=`<strong>${m.name}</strong> — ${m.due||''} <span class='pill'>${m.status||''}</span><br>${m.notes||''}`; div.appendChild(c); }); out.appendChild(div);} if(ev.length){ const div=document.createElement('div'); div.className='panel'; div.innerHTML='<h3>Events</h3>'; ev.forEach(e=>{ const c=document.createElement('div'); c.className='entry-card'; c.innerHTML=`<strong>${e.title}</strong> — ${new Date(e.date||'').toLocaleString()}<br>${e.notes||''}`; div.appendChild(c); }); out.appendChild(div);} }

// Settings: clear all
document.getElementById('clearAllBtn').addEventListener('click', async ()=>{
  if(!confirm('Clear all data? This cannot be undone.')) return;
  for(const s of ['workLogs','sites','tasks','events','materials','cuttingList']){ await idb.clearStore(s); }
  renderHome(); renderWork(); renderSites(); renderTasks(); renderEvents(); renderMaterials(); renderCutting();
});

// sync button action
document.getElementById('syncBtn').addEventListener('click', async ()=>{
  const btn=document.getElementById('syncBtn'); btn.textContent='⏳'; try{
    await pushStoreToFirestore('sites');
    await pushStoreToFirestore('tasks');
    await pushStoreToFirestore('workLogs');
    await pushStoreToFirestore('events');
    await pushStoreToFirestore('materials');
    await pushStoreToFirestore('cuttingList');
    btn.textContent='✅';
    setTimeout(()=>btn.textContent='🔄',800);
  }catch(e){ console.warn(e); btn.textContent='❌'; setTimeout(()=>btn.textContent='🔄',1000); }
});

// initial render and refresh on idb updates
window.addEventListener('mcb-store-updated', async ()=>{ renderHome(); renderWork(); renderSites(); renderTasks(); renderEvents(); renderMaterials(); renderCutting(); });
renderHome(); renderWork(); renderSites(); renderTasks(); renderEvents(); renderMaterials(); renderCutting();