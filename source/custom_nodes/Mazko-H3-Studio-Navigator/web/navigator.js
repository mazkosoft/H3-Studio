import { app } from "../../scripts/app.js";
const lang=()=>{try{return localStorage.getItem("mazko-h3-ui-language")||((navigator.language||"").toLowerCase().startsWith("zh")?"zh":"en")}catch{return "en"}};
const labels={"1":"Overview","2":"Images","3":"Video","4":"Keyframes","5":"Output","6":"Models","7":"Audio","8":"Refine","9":"Compare"};
const chinese={"1":"\u603b\u63a7","2":"\u56fe\u7247","3":"\u89c6\u9891","4":"\u9996\u5c3e\u5e27","5":"\u8f93\u51fa","6":"\u6a21\u578b","7":"\u97f3\u9891","8":"\u4e8c\u91c7","9":"\u5bf9\u6bd4"};
const ID="mazko-h3-studio-navigation";
let active=null, activeConfig=null, activeKey="1", savedLinks=null, showLinks=false, bar=null;
const $=(s)=>document.createElement(s);
function cfg(){const x=app.graph?.extra?.h3StudioLayout;return x?.version===2&&Array.isArray(x.pages)?x:null}
function getNode(id){return app.graph?.getNodeById?.(String(id))||app.graph?.getNodeById?.(id)}
function visibleArea(){
 const c=app.canvas,r=c.canvas.getBoundingClientRect();
 return {r,left:76,top:150,right:24,bottom:38};
}
function fit(key,updateLink=true){
 const x=cfg(),c=app.canvas;if(!x||!c)return;
 const p=x.pages.find(a=>a.key===String(key));if(!p)return;
 const nodes=p.ids.map(getNode).filter(Boolean);if(!nodes.length)return;
 const minX=Math.min(...nodes.map(n=>n.pos[0])),minY=Math.min(...nodes.map(n=>n.pos[1]-(n.type==="Label (rgthree)"?0:30)));
 const maxX=Math.max(...nodes.map(n=>n.pos[0]+n.size[0])),maxY=Math.max(...nodes.map(n=>n.pos[1]+n.size[1]));
 const {r,left,top,right,bottom}=visibleArea(),W=Math.max(250,r.width-left-right),H=Math.max(240,r.height-top-bottom);
 const scale=Math.max(.35,Math.min(.98,W/(maxX-minX+36),H/(maxY-minY+36)));
 c.ds.scale=scale;c.ds.offset[0]=(left+(W-(maxX-minX)*scale)/2)/scale-minX;c.ds.offset[1]=(top+(H-(maxY-minY)*scale)/2)/scale-minY;
 activeKey=p.key;if(updateLink)showLinks=Boolean(p.links);applyLink();paint();c.setDirty(true,true);
}
function applyLink(){const c=app.canvas;if(!c)return;c.links_render_mode=showLinks?(savedLinks===-1?2:(savedLinks??2)):-1;c.setDirty(true,true)}
function paint(){if(!bar)return;const fitButton=bar.querySelector("[data-fit]");if(fitButton)fitButton.textContent=lang()==="en"?"Fit canvas":"\u9002\u5e94\u5c4f\u5e55";for(const b of bar.querySelectorAll("[data-page]")){b.dataset.active=b.dataset.page===activeKey?"1":"0";b.textContent=b.dataset.page+" "+(lang()==="en"?labels:chinese)[b.dataset.page]}const t=bar.querySelector("[data-links]");if(t){t.textContent=lang()==="en"?(showLinks?"Links on":"Links off"):(showLinks?"\u8fde\u7ebf\u663e\u793a":"\u8fde\u7ebf\u9690\u85cf");t.dataset.active=showLinks?"1":"0"}}
function create(){
 bar=$("div");bar.id=ID;bar.setAttribute("role","navigation");bar.setAttribute("aria-label","H3 Studio");
 const style=$("style");style.textContent="#"+ID+"{position:fixed;z-index:1000;display:flex;align-items:center;gap:4px;padding:5px;background:#25282a;border:1px solid #555b5e;border-radius:7px;box-shadow:0 3px 12px #0005;font:12px system-ui;color:#c6cbd0;max-width:calc(100vw - 105px);overflow:auto;white-space:nowrap}#"+ID+" button{border:1px solid transparent;background:#333739;color:#c6cbd0;padding:6px 9px;border-radius:4px;cursor:pointer;font:inherit}#"+ID+" button:hover{background:#454b4e}#"+ID+" button[data-active='1']{border-color:#8c9b9f;background:#475357;color:#fff}#"+ID+" .separator{height:20px;border-left:1px solid #54595c;margin:0 3px}";bar.append(style);
 for(const p of [...cfg().pages].sort((a,b)=>["1","2","3","7","4","5","9","6","8"].indexOf(a.key)-["1","2","3","7","4","5","9","6","8"].indexOf(b.key))){const b=$("button");b.type="button";b.dataset.page=p.key;b.textContent=p.key+" "+p.title;b.onclick=()=>fit(p.key);bar.append(b)}
 let sp=$("span");sp.className="separator";bar.append(sp);
 const link=$("button");link.type="button";link.dataset.links="1";link.onclick=()=>{showLinks=!showLinks;applyLink();paint()};bar.append(link);
 const zoom=$("button");zoom.type="button";zoom.dataset.fit="1";zoom.textContent="\u9002\u5e94\u5c4f\u5e55";zoom.onclick=()=>fit(activeKey,false);bar.append(zoom);
 bar.addEventListener("pointerdown",e=>e.stopPropagation());document.body.append(bar);position();paint()
}
function position(){if(!bar||!app.canvas)return;const r=app.canvas.canvas.getBoundingClientRect();bar.style.left=Math.max(72,r.left+76)+"px";bar.style.top=Math.max(108,r.top+105)+"px"}
function cleanup(){if(bar){bar.remove();bar=null}if(active&&app.canvas&&savedLinks!==null){app.canvas.links_render_mode=savedLinks;app.canvas.setDirty(true,true)}active=null;activeConfig=null;savedLinks=null}
function sync(){const x=cfg();if(!x){cleanup();return}if(active!==app.graph||activeConfig!==x||!bar){cleanup();active=app.graph;activeConfig=x;savedLinks=app.canvas.links_render_mode;create();fit("1")}else{position();paint()}}
app.registerExtension({name:"Mazko.H3StudioNavigator",setup(){setInterval(sync,400);window.addEventListener("resize",()=>{position()});document.addEventListener("keydown",e=>{if(!cfg()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||e.target?.isContentEditable||e.target?.closest?.("[contenteditable=true],textarea,input,select"))return;if(/^[1-9]$/.test(e.key)&&cfg().pages.some(p=>p.key===e.key)){e.preventDefault();e.stopImmediatePropagation();fit(e.key)}},true);sync()}});
