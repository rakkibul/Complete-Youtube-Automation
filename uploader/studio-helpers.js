// YouTube Studio upload + schedule helper. See docs/06-upload-and-schedule.md.
// 1. Start the file server: powershell -NoProfile -ExecutionPolicy Bypass -File uploader\serve.ps1 -Root <channel folder>
// 2. Open studio.youtube.com in a browser the agent can run JavaScript in (pane must stay visible).
// 3. Paste this whole file into the page's JavaScript. Lost on every page load: paste again after navigation.
// 4. H.batch(['moon']) (keys from uploader/yt-meta.json, served as /__meta.json), then poll every ~40 s:
//    JSON.stringify({log:LOG, warn:H.warn(), vis:document.visibilityState})
// Meta entry: {key, file, title, desc, category, vis:'public'|'schedule', month:'Dec 2026', day:3, time:'2:00 AM'}
await (async()=>{
const H={};window.H=H;const BASE='http://localhost:8766/';
H.sleep=ms=>new Promise(r=>setTimeout(r,ms));
H.vis=e=>e.getClientRects().length>0;
H.deep=(sel,root=document,acc=[])=>{root.querySelectorAll(sel).forEach(e=>acc.push(e));root.querySelectorAll('*').forEach(e=>{if(e.shadowRoot)H.deep(sel,e.shadowRoot,acc)});return acc};
H.wait=async(fn,t=60000,step=300)=>{const s=Date.now();while(Date.now()-s<t){try{const v=fn();if(v)return v}catch(e){if(/^warning/.test(e.message))throw e}await H.sleep(step)}throw new Error('timeout '+fn.toString().slice(0,90))};
H.setBox=(el,t)=>{el.focus();document.execCommand('selectAll',false,null);document.execCommand('insertText',false,t)};
H.meta=await (await fetch(BASE+'__meta.json',{targetAddressSpace:'loopback',cache:'no-store'})).json();
H.get=k=>{const m=H.meta.find(x=>x.key===k);if(!m)throw new Error('no meta '+k);return m};
H.openUpload=async()=>{if(H.deep('input[type=file]').length)return;const c=H.deep('#create-icon')[0]||H.deep('ytcp-button').find(e=>(e.textContent||'').trim()==='Create'&&H.vis(e));c.click();const it=await H.wait(()=>H.deep('tp-yt-paper-item,[role=menuitem]').find(e=>/^Upload videos$/.test((e.textContent||'').trim())&&H.vis(e)),8000);it.click();await H.wait(()=>H.deep('input[type=file]').length,15000)};
H.attach=async(m)=>{const r=await fetch(BASE+encodeURI(m.file),{targetAddressSpace:'loopback'});if(!r.ok)throw new Error('fetch '+r.status);const b=await r.blob();const f=new File([b],m.file.split('/').pop(),{type:'video/mp4'});const dt=new DataTransfer();dt.items.add(f);const inp=H.deep('input[type=file]')[0];inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));return b.size};
H.clickItemVia=async(sel,label)=>{const norm=s=>(s||'').trim().replace(/\s+/g,' ');const find=()=>H.deep('tp-yt-paper-item').find(e=>norm(e.textContent)===label);if(!find()){const c=H.deep(sel)[0];const t=H.deep('ytcp-dropdown-trigger',c.shadowRoot||c)[0]||c;t.click();await H.wait(find,5000)}find().click();await H.sleep(500)};
H.setDay0=async(monthLabel,day)=>{const picker=H.deep('ytcp-date-picker')[0];const root=picker.shadowRoot||picker;const els=H.deep('*',root).filter(e=>e.children.length===0&&(/^[A-Z][a-z]{2} 20\d\d$/.test((e.textContent||'').trim())||(/^\d{1,2}$/.test((e.textContent||'').trim())&&/calendar-day/.test(e.className||''))));let cur=null,target=null;for(const e of els){const t=e.textContent.trim();if(/20\d\d$/.test(t)){cur=t}else if(cur===monthLabel&&Number(t)===day&&!/disabled/.test(e.className)){target=e;break}}if(!target)throw new Error('day not found '+monthLabel+' '+day);target.click();await H.sleep(700)};
H.setDay=async(m,d)=>{for(let k=0;k<8;k++){try{return await H.setDay0(m,d)}catch(e){await H.sleep(700)}}return await H.setDay0(m,d)};
H.gotit=async()=>{const b=H.deep('*').filter(e=>/^Got it$/.test((e.textContent||'').trim())&&e.children.length<3&&H.vis(e))[0];if(b){b.click();await H.sleep(900);return true}return false};
H.closeConf=async()=>{const bs=H.deep('ytcp-button,button').filter(e=>/^Close$/.test((e.textContent||'').trim())&&H.vis(e));bs.forEach(b=>b.click());await H.sleep(1500)};
// '' when fine, otherwise text starting with 'warning' or 'left studio'. STOP on any non-empty value.
H.warn=()=>{if(!/studio\.youtube\.com/.test(location.href))return 'left studio '+location.href;const t=H.deep('tp-yt-paper-dialog,ytcp-dialog,ytcp-toast,tp-yt-paper-toast').filter(H.vis).map(e=>(e.textContent||'').replace(/\s+/g,' ')).join(' ');const m=t.match(/(upload limit reached|daily upload limit|scan code on your phone|verify your (identity|phone)|account (has been )?(suspended|terminated)|community guidelines strike|try again later|Phone verification)/i);const banner=H.deep('*').filter(e=>e.children.length===0&&H.vis(e)&&/upload limit reached/i.test(e.textContent||'')).length;return (m||banner)?('warning: '+(m?m[0]:'limit banner')):''};
H.findConf=()=>{const e=H.deep('*').filter(x=>H.vis(x)&&x.children.length<4&&/will be set to public on/i.test(x.textContent||'')&&(x.textContent||'').length<400)[0];if(!e)return null;const m=e.textContent.replace(/\s+/g,' ').match(/public on ([A-Za-z]+ \d+, \d{4}) at ([\d:]+\s?[AP]M)/);return m?'public on '+m[1]+' at '+m[2]:null};
H.findPublished=()=>{const d=H.deep('tp-yt-paper-dialog,ytcp-dialog,ytcp-video-share-dialog,ytcp-uploads-still-processing-dialog').filter(H.vis).find(x=>/Video published|Video processing|Your video is now live|Share a link/i.test(x.textContent||''));if(!d)return null;const a=H.deep('a',d).map(x=>x.href).find(h=>/youtu\.?be|youtube\.com\/(shorts|watch)/.test(h||''));return 'published '+(a||'(no link)')};
H.pressDone=async(found)=>{const t0=Date.now();let clicks=0;
 while(Date.now()-t0<90000){const c=found();if(c)return c;
  const w=H.warn();if(w)throw new Error(w);
  await H.gotit();
  const d=H.deep('#done-button').filter(H.vis)[0];if(d&&clicks<8&&!d.hasAttribute('disabled')){d.click();clicks++;await H.sleep(4000)}else await H.sleep(800)}
 throw new Error('no confirmation')};
H.fill=async(m)=>{
 await H.wait(()=>H.deep('[contenteditable="true"]').length>=2,60000);await H.sleep(2500);
 {const w=H.warn();if(w)throw new Error(w)}
 const b=H.deep('[contenteditable="true"]');H.setBox(b[0],m.title);await H.sleep(300);H.setBox(b[1],m.desc);await H.sleep(500);
 H.deep('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]')[0].click();await H.sleep(500);
 const tg=H.deep('#toggle-button')[0];if(tg){tg.click();await H.sleep(1200)}
 const al=H.deep('tp-yt-paper-radio-button[name="VIDEO_HAS_ALTERED_CONTENT_NO"]')[0];if(al){al.click();await H.sleep(400)}
 await H.clickItemVia('#category',m.category);
 for(let k=0;k<6&&!H.deep('#second-container-expand-button').filter(H.vis).length;k++){
   await H.wait(()=>{const w=H.warn();if(w)throw new Error(w);const n=H.deep('#next-button').filter(H.vis)[0];return n&&!n.hasAttribute('disabled')&&n.getAttribute('aria-disabled')!=='true'},120000);
   H.deep('#next-button').filter(H.vis)[0].click();await H.sleep(2000)}
 await H.wait(()=>H.deep('#second-container-expand-button').filter(H.vis)[0],15000);
 if(m.vis==='public'){
  const pub=H.deep('tp-yt-paper-radio-button[name="PUBLIC"]').filter(H.vis)[0];if(!pub)throw new Error('no PUBLIC radio');pub.click();await H.sleep(800);
  return {key:m.key,want:'public',got:await H.pressDone(H.findPublished)}}
 H.deep('#second-container-expand-button').filter(H.vis)[0].click();await H.sleep(900);
 H.deep('#datepicker-trigger').filter(H.vis)[0].click();await H.sleep(1200);
 await H.setDay(m.month,m.day);await H.sleep(500);
 const inp=H.deep('input').filter(H.vis).find(e=>/^\d{1,2}:\d{2}\s?[AP]M$/.test(e.value.replace(/\s/g,' ')));inp.focus();inp.click();await H.sleep(900);
 const it=H.deep('tp-yt-paper-item').find(e=>(e.textContent||'').trim().replace(/\s/g,' ')===m.time);if(!it)throw new Error('time item');it.click();await H.sleep(700);
 return {key:m.key,want:m.month+' '+m.day+' '+m.time,got:await H.pressDone(H.findConf)}};
H.run=async(k)=>{const m=H.get(k);await H.closeConf();await H.openUpload();await H.attach(m);return await H.fill(m)};
// One loop only. Stops on the first warning or error. Results in window.LOG, ends with 'END'.
H.batch=(keys)=>{window.LOG=[];(async()=>{for(const k of keys){await H.closeConf();const w=H.warn();if(w){LOG.push({k,warn:w});break}
 try{LOG.push(await H.run(k))}catch(e){LOG.push({k,err:e.message,warn:H.warn()});break}}LOG.push('END')})()};
H.rows=()=>H.deep('ytcp-video-row').map(r=>{const a=H.deep('a#video-title',r)[0];return {id:a&&(a.href.match(/video\/([^/]+)/)||[])[1],title:a&&a.textContent.trim(),desc:((H.deep('.description',r)[0]||{}).textContent||'').trim().slice(0,40),tail:(r.innerText||'').replace(/\s+/g,' ').slice(-45)}});
return 'ready '+H.meta.map(m=>m.key).join(',')})();
