const defaults={enabled:true,rules:[{id:"nyc",type:"terms",value:"NYC & walking"},{id:"ny",type:"terms",value:"New York & walking"}],history:[],days:30};
let queue=Promise.resolve();
function transact(fn){const p=queue.then(async()=>{const s=await chrome.storage.local.get(defaults);const result=await fn(s);await chrome.storage.local.set(s);return result});queue=p.catch(console.error);return p}
chrome.runtime.onInstalled.addListener(()=>{chrome.contextMenus.removeAll(()=>{for(const [id,title] of [["channel","Block this channel"],["video","Block this video"],["similar","Block similar videos"]])chrome.contextMenus.create({id,title,contexts:["all"],documentUrlPatterns:["https://www.youtube.com/","https://www.youtube.com/?*"]});});});
chrome.action.onClicked.addListener(()=>chrome.runtime.openOptionsPage());
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(tab?.id)chrome.tabs.sendMessage(tab.id,{menu:info.menuItemId}).catch(()=>{});});
chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m.kind==="badge"){if(sender.tab)chrome.action.setBadgeText({tabId:sender.tab.id,text:m.count?String(m.count):""});return}
if(!["add","remove","settings","clear","log","import"].includes(m.kind))return;
transact(s=>{if(m.kind==="add"){const rule={...m.rule,id:crypto.randomUUID()};if(!s.rules.some(r=>r.type===rule.type&&r.value.toLowerCase()===rule.value.toLowerCase()))s.rules.push(rule);return rule.id}
if(m.kind==="remove")s.rules=s.rules.filter(r=>r.id!==m.id);
if(m.kind==="settings"){if(typeof m.enabled==="boolean")s.enabled=m.enabled;if(Number.isInteger(m.days)&&m.days>=1&&m.days<=365)s.days=m.days}
if(m.kind==="clear")s.history=[];
if(m.kind==="import"){if(!Array.isArray(m.rules)||!m.rules.every(r=>["terms","channel","video","allow"].includes(r.type)&&typeof r.value==="string"&&r.value.trim()))throw Error("Invalid rules");s.rules=m.rules.map(r=>({type:r.type,value:r.value.trim(),id:crypto.randomUUID()}))}
if(m.kind==="log"){const ids=new Set(s.history.map(h=>h.id));for(const h of m.items)if(!ids.has(h.id)){s.history.unshift({...h,time:Date.now()});ids.add(h.id)}}
s.history=s.history.filter(h=>h.time>Date.now()-s.days*86400000).slice(0,5000);
}).then(result=>reply({ok:true,result}),e=>reply({ok:false,error:String(e)}));return true;});