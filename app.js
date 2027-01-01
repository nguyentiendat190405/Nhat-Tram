import {atlasDyes} from "./dist/costume-palette.mjs";
import {stars,loadFrames} from "./lumina.js";
import {rareRitual,rareDuration} from "./rare-reveal.js";
import { drawLegacyRare } from "./dist/sword-fx.mjs";
import { arenaLook, drawArenaAir, drawArenaWater } from "./arena-environment.js";
import { mountStand, posters } from "./turntable.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
const $ = (s) => document.getElementById(s), screen = $("screen"), stage = $("stage"), layer = $("layer"), PI = Math.PI;
const catalog = [
  ["D", "Sơ Thiết", "#edab75", 399, "Trực Trảm", "Ra chiêu sau 0,26 giây. Nếu đối thủ ở xa, phóng kiếm khí theo hướng ngắm.", 3.2, 0.26, 1.46],
  ["C", "Trúc Ảnh", "#81ffbb", 260, "Hồi Trúc", "Chém rồi lùi một bước, giữ khoảng cách khi bị đỡ.", 4, 0.42, 1.8],
  ["B", "Nguyệt Ảnh", "#dceaff", 160, "Phi Yến", "Lướt tới trước khi chém. Có thể vượt khoảng trống ngoài tầm kiếm.", 4.8, 0.53, 1.69],
  ["S", "Xích Liên", "#ff6769", 100, "Liên Hoàn", "Chém hai nhịp cách nhau 0,46 giây. Đối thủ phải đỡ hai lần.", 5.5, 0.44, 1.7],
  ["S+", "Phượng Dực", "#ffb54d", 50, "Phượng Vũ", "Chém quét vươn xa. Ánh lửa báo đòn từ sớm.", 5.8, 0.72, 2.46],
  ["SS", "Tử Nguyệt", "#caa1ff", 20, "Khuyết Nguyệt", "Lùi tránh nhịp đầu rồi lướt về chém trả. Canh lúc đối thủ giơ kiếm.", 6, 0.66, 1.86],
  ["SSS", "Diệm La", "#ff5921", 10, "Phá Trận", "Dồn lực đẩy lùi kẻ đỡ và hóa giải thế thủ. Có thể né bằng cách lùi.", 6, 0.76, 2.15],
  ["UR+", "Long Ngâm", "#73ffe1", 1, "Bạch Long Xuất Hải", "Hai nhịp kiếm khí phá chiêu từ SSS trở xuống. Đá chặn nhịp đầu rồi đỡ hoặc né nhịp sau.", 7, 0.55, 1.92]
].map(([rank, name, col, chance, skill, desc, cd, time, reach], i) => ({ rank, name, col, chance, skill, desc, cd, time, reach, i }));
const skins = [["Hắc Y", "#252642", "#e53642", 1], ["Bạch Y", "#e7ecdf", "#109992", 3.5], ["Thanh Trúc", "#126567", "#fed68e", 1.8], ["Tử Vân", "#805197", "#eab3eb", 2], ["Chu Sa", "#ab302d", "#ffb138", 1.9], ["Lam Hải", "#224988", "#90e1ff", 1.8]].map((row,i)=>typeof atlasDyes==="function"?[row[0],...atlasDyes(i),row[3]]:row);
// The first three indices remain stable for existing saved selections.
const arenas=[["dojo","Ấn Đường"],["bamboo","Hồng Phong"],["lake","Anh Hoa Hồ"],["bell","Xích Môn"],["veranda","Tịch Anh Các"]];
const key = "nt.swords.02";
const dailyTickets = 10;
const victoryTickets = [10, 15, 20];

// Midnight in Việt Nam, even if the device changes time zone.
function rewardDay() {
  return Math.floor((Date.now() + 7 * 3600000) / 86400000);
}

function readProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  } catch {
    // Storage can be blocked or contain an interrupted save.
  }
  return {};
}

function normalizeProgress(raw) {
  const natural = (n, fallback = 0) => Number.isSafeInteger(n) && n >= 0 ? n : fallback;
  const validSword = i => Number.isInteger(i) && i >= 0 && i < catalog.length;
  const history = Array.isArray(raw.history) ? raw.history.filter(validSword).slice(0, 100) : [];
  const count = catalog.map((_, i) => Array.isArray(raw.count) ? natural(raw.count[i]) : 0);
  // A complete history is not required to restore ownership of recent drops.
  const recent = catalog.map(() => 0);
  recent[0] = 1;
  for (const i of history) recent[i]++;
  for (let i = 0; i < count.length; i++) count[i] = Math.max(recent[i], count[i]);
  const lastRare = history.indexOf(catalog.length - 1);
  const pity = Math.min(499, natural(raw.pity, lastRare < 0 ? history.length : lastRare));
  return {
    count, history, pity, arena: natural(raw.arena)<arenas.length?natural(raw.arena):0, cleared: Math.min(5,natural(raw.cleared)),
    equipped: validSword(raw.equipped) && count[raw.equipped] > 0 ? raw.equipped : 0,
    skin: natural(raw.skin) < skins.length ? natural(raw.skin) : 0,
    level: natural(raw.level) < victoryTickets.length ? natural(raw.level) : 0,
    draws: Math.max(natural(raw.draws), history.length, pity),
    tickets: natural(raw.tickets, 50),
    shards: natural(raw.shards),
    wins: natural(raw.wins),
    audio: typeof raw.audio === "boolean" ? raw.audio : true,
    claimedDay: natural(raw.claimedDay) <= rewardDay() ? natural(raw.claimedDay) : 0
  };
}
let state = normalizeProgress(readProgress());
let unsaved = false;
// A lobby restored from the browser's back/forward cache can predate a whole
// match. Read before mutations as well as on storage events (other tabs).
function syncProgress(){
  if(unsaved)return false;
  const incoming=readProgress();
  if(!Object.keys(incoming).length)return false;
  const next=normalizeProgress(incoming);
  if(JSON.stringify(next)===JSON.stringify(state))return false;
  Object.assign(state,next);
  return true;
}

function gift() {
  const claimed = state.claimedDay === rewardDay();
  const daily = claimed
    ? '<button type="button" class="paint" disabled>Đã nhận</button>'
    : paint("add", "Nhận " + dailyTickets + " Linh Quả");
  const exchange = state.shards >= 10
    ? btn("swap", "10 mảnh → 5 Linh Quả", "paint")
    : '<button type="button" class="paint" disabled>10 mảnh → 5 Linh Quả</button>';
  modal("Túi Linh Quả",
    '<div class="sides"><span>' + ticket + ' <b>' + state.tickets +
    ' Linh Quả</b></span><span>' + state.shards + ' mảnh</span></div>' +
    '<div class="pairs">' + daily + exchange + '</div>');
}

function claim() {
  const today = rewardDay();
  // Guard repeated input and a receipt already written by another open tab.
  if (state.claimedDay !== today) {
    const stored = readProgress();
    if (stored.claimedDay === today) {
      Object.assign(state, normalizeProgress(stored));
      hud();
    } else {
      state.claimedDay = today;
      state.tickets += dailyTickets;
      save();
    }
  }
  stopModal();
}

// Called once at match point in solo vs CPU. No reward for trials or local PvP.
function grantVictory(level = state.level) {
  const reward = victoryTickets[Number.isInteger(level) ? level : 0] ?? victoryTickets[0];
  state.wins++;
  state.tickets += reward;
  save();
  return reward;
}

let view = "home", pick = state.equipped, sprites = [], timer, rt, turn = 0, current = null, selected = 0, game = null, token = 0, started = false, ac;
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const svg = (p) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>";
const fruitSrc = "linh-qua.webp";
const ticket = `<img class="linhqua-icon" src="${fruitSrc}" alt="Linh Quả" width="24" height="24" draggable="false">`, hist = svg('<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2"/>'), info = svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>');
const btn = (a, s, c = "light", i = "") => `<button ${c==="skillInfo"?'aria-label="Thông tin chiêu"':a==="close"&&s==="✕"?'aria-label="Đóng"':''} class="${c}" data-act="${a}" data-i="${i}">${s}</button>`;
function notify(s) {
  $("note").textContent = s;
  $("note").className = "pop";
  clearTimeout(timer);
  timer = setTimeout(() => $("note").className = "", 2100);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    unsaved=false;
  } catch {
    unsaved=true;
    notify("Trình duyệt đang chặn lưu tiến trình.");
  }
  hud();
}
function hud() {
  $("coins").innerHTML = ticket + state.tickets + " <b>+</b>";
  $("coins").setAttribute("aria-label", "Túi Linh Quả: " + state.tickets + " Linh Quả");
  $("coins").title = "Túi Linh Quả";
  $("volume").innerHTML = svg('<path d="M3 9h4l5-5v16l-5-5H3z"/>' + (state.audio ? '<path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>' : '<path d="m16 9 6 6m0-6-6 6"/>'));
  $("volume").setAttribute("aria-pressed",String(state.audio));
  $("volume").title = state.audio ? "Tắt âm" : "Bật âm";
}
function tone(freq = 600, d = 0.2, end = freq, v = 0.05, type = "sine", delay = 0) {
  if (!state.audio || !ac) return;
  let s = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
  s.type = type;
  s.frequency.setValueAtTime(freq, t);
  s.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.setValueAtTime(1e-4, t);
  g.gain.exponentialRampToValueAtTime(v, t + 8e-3);
  g.gain.exponentialRampToValueAtTime(1e-4, t + d);
  s.connect(g);
  g.connect(ac.destination);
  s.start(t);
  s.stop(t + d + 0.02);
}
function steel(k = 1) {
  for (let f of [1210, 1833, 3318, 4150]) tone(f * k, 0.48, f * k * 0.985, 0.032);
  tone(150, 0.21, 52, 0.15);
}
function click() {
  if (!ac && window.AudioContext) {try{ac = new AudioContext()}catch{return}}
  ac?.resume();
  tone(730, 0.095, 440, 0.026);
}
const artStyle = (i) => "--src:url(" + sprites[i] + ");--glow:" + catalog[i].col + ";--tone:" + catalog[i].col + "45";
const rune = '<div class="rune">' + Array.from({ length: 8 }, (_, i) => '<i style="--deg:' + i * 45 + 'deg"></i>').join("") + "</div>";
const art = (i) => `<div class="art" style="${artStyle(i)}">${rune}<div class="blade"></div></div>`;
function card(i, idx = -1, fresh = false) {
  let w = catalog[i], n = state.count[i];
  return `<button data-act="inspect" data-i="${i}" class="item${rareClass(i)} ${i < 3 ? "silver" : ""} ${idx < 0 && pick === i ? "on" : ""} ${n ? "" : "locked"}" style="${artStyle(i)};${styleK(i)};--delay:${idx * 0.065}s"><i aria-hidden="true" class="inlay"></i><div class="blade"></div><b class="grade">${w.rank}</b><small>${idx >= 0 ? fresh ? "MỚI" : "+1 mảnh" : !n ? svg('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>') : state.equipped === i ? "✓" : "×" + n}</small><span>${w.name}</span></button>`;
}
const paint = (a, s, i) => btn(a, s, "paint hot", i);
function go(v) {
  stopModal();
  game = null;
  token++;
  view = v;
  delete stage.dataset.map;
  stage.className = v;
  screen.scrollTop = 0;
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("here", b.dataset.act === v));
  surfaces();
  hud();
  if(v==="home"||v==="vault"||v==="banner")delete stage.dataset.grade;
  if (v === "home") home();
  if (v === "banner") banner();
  if (v === "vault") vault();
  if (v === "fight") fight(state.equipped);
}
const renders=["k0.webp","k1.webp","k2.webp","k3.webp","k4.webp","k5.webp","k6.webp","k7.webp"];
const tiers=["Đồng","Đồng","Bạc","Vàng","Vàng","Vàng","Vàng","UR+"];
const katColors=["#e9ac80","#a3e798","#dceaff","#ff6586","#ffb135","#ce95ff","#ff633b","#7ffff0"];
const motifs=["Mộc vân","Trúc diệp","Trăng non","Sen đỏ","Cánh phượng","Trăng tím","Dung nham","Bạch long"];
const metal=i=>["#e1a17a","#e1a17a","#dceaff","#ffda87","#ffb56b","#d0b8ff","#ffaf64","#f5e2a5"][i];
const rankName=i=>i>=4?catalog[i].rank:tiers[i]+" "+catalog[i].rank;
const rareClass=i=>i>=4?" rare-"+i:"";
const styleK=i=>'--accent:'+katColors[i]+';--metal:'+metal(i)+';--kat:url('+renders[i]+')';
let feature=7,unmountStand;
const standIcon=svg('<path d="M6 8C-1 10-1 15 9 16m6 0C25 15 25 10 17 8M6 13l3 3-3 3M6 6l11-2m-9 5 10-2"/>');
function turnRoom(i){
 if(i!==6&&i!==7)return;
 stopModal();
 const w=catalog[i];
 layer.innerHTML=`<div class="veil gallery gallery${i}${rareClass(i)}" style="${styleK(i)}" role="dialog" aria-modal="true" aria-label="Bệ xoay ${w.name}">
 <div class="turnBack"></div><div class="turnHalo"></div>${i===7?stars():""}
 <button class="round close" data-act="close" aria-label="Đóng">✕</button>
 <div class="turnTitle">${rank(i)}<h2>${w.name}</h2></div>
 <div class="turnArea" aria-label="Kéo ngang để xoay kiếm" tabindex="0"><img alt="${w.name} trên bệ" draggable="false" src="${posters[i-6]}"><canvas></canvas></div>
 <div class="turnFoot"><div class="turnHint" role="status"></div>
 <div class="zones"><button class="turnToggle">Dừng xoay</button><button class="turnReset">Mặt trước</button>${btn('zoom','Soi kiếm','',i)}</div></div></div>`;
 unmountStand=mountStand(layer.querySelector(".gallery"),i);
 layer.querySelector(".turnArea").focus({preventScroll:true})
}
function displaySword(i){
 if(i<6)return `<button class="inspectBig" data-act="zoom" data-i="${i}" aria-label="Phóng to ${catalog[i].name}">${pair(i)}${zoomIcon}</button>`;
 return `<button class="inspectBig onStand" data-act="turn" data-i="${i}" aria-label="Bệ xoay 360° ${catalog[i].name}">${i===7?stars():""}<div class="standImage"><img draggable="false" src="${posters[i-6]}" alt=""></div><span>${standIcon} 360°</span></button>`
}
const seal=svg('<path d="M12 2 3 7v10l9 5 9-5V7L12 2Zm0 4v12m-5-9 5 3 5-3M7 15l5-3 5 3"/>');
const swordsIcon=svg('<path d="M4 3l3 1 12 13-2 2L4 6 4 3ZM16 16l-2 2m4-4-2 2 5 5M10 14l-4 5-2-2 4-5m5-5 4-4 3-1-1 3-4 4M3 21l5-5-2-2m2 2 2 2"/>');
const zoomIcon=svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>');
const lockedIcon=svg('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>');
function glitter(i){
 if(i<3)return "";
 return '<span aria-hidden="true" class="flecks">'+Array.from({length:i>=4?[10,16,23,30][i-4]:i+1},(_,n)=>'<i style="left:'+(6+n*41%87)+'%;top:'+(n%2?31+(n*13%10):59+(n*19%14))+'%;animation-delay:-'+(n*.413)+'s"></i>').join("")+'</span>';
}
function pair(i,extra=""){
 return '<div class="paired '+(i===7?"long-ngam ":"")+extra+'" style="'+styleK(i)+'"><img alt="'+catalog[i].name+' và vỏ kiếm" draggable="false" src="'+renders[i]+'">'+glitter(i)+'</div>'
}
function tile(i,kind="inspect"){
 loadFrames();
 const w=catalog[i],active=kind==="inspect"?pick===i:feature===i;
 return '<button data-act="'+kind+'" data-i="'+i+'" class="tray t'+i+(active?' chosen':'')+'" style="'+styleK(i)+'" aria-pressed="'+active+'" aria-label="'+w.name+', '+rankName(i)+'"><b>'+w.rank+'</b>'+(kind==="inspect"?'<small>'+(state.equipped===i?"✓":!state.count[i]?lockedIcon:"")+'</small>':'')+'<i aria-hidden="true" class="inlay"></i><div class="mini"></div><strong>'+w.name+'</strong></button>';
}
const uiIcons=["ui-icon-0.webp","ui-icon-1.webp","ui-icon-2.webp","ui-icon-3.webp","ui-icon-4.webp"];
function iconAsset(j,cls="menu-icon"){return '<img class="'+cls+'" src="'+uiIcons[j]+'" alt="" draggable="false">'}
const wallpaper=$('maple');
function syncWallpaper(){
 if(!wallpaper)return;
 if(!stage.classList.contains('home')||document.hidden||reduce){wallpaper.pause();return}
 wallpaper.muted=true;wallpaper.play().catch(()=>{})
}
new MutationObserver(syncWallpaper).observe(stage,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',syncWallpaper);
window.addEventListener('pageshow',syncWallpaper);
function home(){
 syncWallpaper();
 const action=(a,label,j)=>btn(a,iconAsset(j)+'<span>'+label+'</span>',j===0?'dojoLink primaryLink':'dojoLink');
 screen.innerHTML=`<section class="front">
 <div class="inkTitle" role="img" aria-label="Nhất Trảm"></div>
 <div class="paths">${action("modes","Vào trận",0)}${action("journey","Vượt ải",1)}${action("vault","Kiếm các",2)}${action("banner","Cầu kiếm",3)}
 <a href="giao-dau.html" class="dojoLink">${iconAsset(4)}<span>Giao đấu</span></a></div>
 </section>`
}
function rank(i){
 return '<div class="metalmark '+(i===7?'highest':'')+'">'+rankName(i)+'</div>'
}
function banner(){
 let i=feature,w=catalog[i];
 stage.dataset.grade=i;
 screen.innerHTML=`<section class="wish${rareClass(i)}" style="${styleK(i)}">
 <div class="wishmain">
 <div class="kname">${rank(i)}<h1>${w.name}</h1><div class="kcall">${iconAsset([1,4,2,0,1,3,0,2][i],"seal-skill-icon")}<span>${w.skill}</span></div></div>
 <button class="inspectBig" data-act="zoom" data-i="${i}" aria-label="Phóng to ${w.name}">${pair(i)}${zoomIcon}</button>
 <div class="quick">${i>=6?btn('turn',standIcon+' Bệ xoay 360°','turnBtn',i):''}${btn("trial","Thử chiêu","",i)}${btn("preview","Xem trước","",i)}</div>
 </div>
 <div class="wishbase"><div class="previewList">
 <div class="lineup">${catalog.map(w=>tile(w.i,"feature")).join("")}</div></div>
 <div class="roll"><div class="split"><span>Bảo đảm <b>UR+</b></span><span>${state.pity} / 500</span></div><div class="reckon"><div style="width:${state.pity/5}%"></div></div>
 <div class="pairs">${btn("pull","Quay ×1 <small>"+ticket+" 1</small>","paint",1)}${paint("pull","Quay ×10 <small>"+ticket+" 10</small>",10)}</div>
 <div class="tools">${btn("rules",info+" Tỉ lệ","")}${btn("history",hist+" Lịch sử","")}${btn("gift",ticket+" Nhận Linh Quả","")}</div></div></div></section>`;
}
function vault(){
 let i=pick,w=catalog[i],n=state.count[i];stage.dataset.grade=i;
 screen.innerHTML=`<section class="forge${rareClass(i)}" style="${styleK(i)}">
 <div class="exhibit"><div class="kname">${rank(i)}<h1>${w.name}</h1></div>
 ${displaySword(i)}
 <div class="spec"><div class="split">${iconAsset([1,4,2,0,1,3,0,2][i],"seal-skill-icon")}<strong>${w.skill}</strong>${btn("bladeHelp",info,"skillInfo",w.i)}</div>
 <div class="pairs">${btn("trial","Thử chiêu","paint",i)}${n?state.equipped===i?'<button disabled class="paint hot">Đang dùng</button>':paint("equip","Trang bị",i):paint("find","Cầu kiếm",i)}</div></div></div>
 <div class="cabinet"><div class="split"><span>${state.count.filter(Boolean).length}/8 kiếm&emsp;${state.shards} mảnh</span></div>
 <div class="storage">${catalog.map(w=>tile(w.i)).join("")}</div>
 <div class="garb"><strong>Màu áo</strong>${skins.map(([s,c,d],j)=>`<button data-act="tint" data-i="${j}" style="--cloth:${c};--belt:${d}" class="swatch ${state.skin===j?"on":""}" aria-label="${s}" title="${s}"></button>`).join("")}<span>${skins[state.skin][0]}</span></div></div></section>`;
}
function zoom(i){
 stopModal();
 const w=catalog[i];
 layer.innerHTML=`<div class="veil zoomroom${rareClass(i)}" role="dialog" aria-label="${w.name}" aria-modal="true" style="${styleK(i)}">
 ${btn("close","✕","round close")}<div class="caption">${rank(i)}<h2>${w.name}</h2>${i>=6?btn("turn",standIcon+" Bệ xoay 360°","turnLink",i):motifs[i]}</div>
 <div class="pan">${pair(i)}</div><div class="zones">${["Toàn kiếm","Chuôi","Vỏ kiếm","Mũi kiếm"].map((s,j)=>btn("zone",s,j?"":"active",j)).join("")}</div></div>`;
 layer.querySelector(".close").focus();
}

function modes(){
 const w=catalog[state.equipped];
 modal("Vào trận",`<div class="versus">${pair(w.i)}<div><strong>${w.name}</strong> <i class="tag">${w.rank}</i>${btn("inspect","Đổi kiếm","inline",w.i)}</div></div><div class="mapPick">${arenas.map(([id,name],i)=>btn("mapSelect",name,"arena-"+id+(i===state.arena?" chosen":""),i)).join("")}</div><div class="levels">${["Dễ","Vừa","Khó"].map((name,n)=>btn("level",name,n===state.level?"chosen":"",n)).join("")}</div><div class="pairs">${paint("fight","Đấu máy")}${btn("duo","Hai người","paint")}</div>`)
}

function stopModal() {
  if(unmountStand){unmountStand();unmountStand=null}
  clearTimeout(rt);
  layer.innerHTML = "";
  current = null;
}
function modal(title, html) {
  stopModal();
  layer.innerHTML = `<div class="veil"><div role="dialog" aria-modal="true" class="pane" aria-label="${title}"><button class="round close" data-act="close" aria-label="Đóng">✕</button>${title==="Vào trận"||title==="Tạm dừng"?"":"<h2>"+title+"</h2>"}${html}</div></div>`;
  layer.querySelector("button").focus();
}
function help(page=0) {
  const controls = '<p><strong>Đấu máy và vượt ải</strong></p><p>W tiến tới đối thủ, S lùi, A và D chạy vòng. Giữ Shift để chạy nhanh. Nhấn Q kèm hướng để lộn né. Phím cách để lao chém. Trên điện thoại, kéo cần trái tới mép để chạy.</p>'+
  '<p>Nhấn B hoặc chạm biểu tượng máy quay để đổi giữa ba góc nhìn. Chạm nút tâm ngắm hoặc nhấn C để bật hoặc tắt khóa mục tiêu. Kéo chuột giữa hoặc vuốt trên sân để nhìn quanh. Khi thả khóa, kéo chuột trái hoặc dùng các phím mũi tên. Lăn chuột để đổi khoảng cách.</p>'+
  '<p>Nhấp trái để chém, nhấp tiếp để nối ba nhát. Giữ chuột phải để đỡ, gạt nhanh để hất kiếm. Khi tì kiếm, nhấp trái liên tiếp. E xoay đá phá thủ. Một nhát kiếm trúng người kết thúc hiệp.</p>'+
  '<p><strong>Kiếm khí</strong></p><p>Chạm R để đánh theo hướng khóa. Giữ R và rê chuột hoặc dùng A, D để chỉnh đường ngắm. Thả R để thi triển. Trên cảm ứng, kéo ngang từ nút chiêu rồi thả. Khi đối thủ xuất chiêu, chạy hoặc lộn sang hai bên để ra khỏi dải đỏ.</p>'+
  '<p>Kiếm khí chạm nhau sẽ triệt tiêu. Long Ngâm phá chiêu từ SSS trở xuống và tiếp tục bay. Hai Long Ngâm triệt nhau. Đá lúc kiếm khí vừa tới để phá một nhịp, kể cả UR+. Đá trúng người đang vận chiêu để ngắt đòn.</p>'+
  '<p>Gạt nhanh khi đỡ để phản lại một lần kiếm khí từ SSS trở xuống. Trên màn hình cảm ứng, giữ Đỡ rồi vuốt nhanh. Trên bàn phím, nhấn đúp K hoặc I.</p>'+
  '<p><strong>Hai người trên một bàn phím</strong></p><div class="keys"><b>Thao tác</b><b>Người 1</b><b>Người 2</b>'+[["Di chuyển","W A S D","↑ ← ↓ →"],["Chạy nhanh","Shift","Enter"],["Chém","J","U"],["Đỡ","K","I"],["Lộn né","Q","P"],["Đá","E","["],["Lao chém","Space","Y"],["Kiếm khí","L","O"]].map(row=>row.map(k=>'<span>'+k+'</span>').join("")).join("")+'</div>'+
  '<p>Ở chế độ hai người, camera chung nhìn xuống võ đài. Người thắng hai hiệp trước thắng trận. Vượt ải cũng đấu tối đa ba hiệp, có Linh Quả thưởng khi lần đầu vượt mỗi ải. Nhấn Esc để tạm dừng.</p>';
  const skills = '<p>Kéo ngang trên bệ hoặc bấm ← và → để xoay. Chọn kiếm trong Kiếm các. Trong Thử chiêu, dùng ← và → để đổi kiếm, kể cả kiếm chưa mở. Nhấn R hoặc Thi triển để xem chiêu. Nhấn Đối chiêu để xem hai luồng kiếm khí va nhau hoặc Đá phá để tập canh nhịp. Chạm 1× để giảm tốc độ. Trận tập không tốn Linh Quả và giữ nguyên kiếm đã trang bị. Trang bị áp dụng cho các trận sau. Chạm vào ô màu để đổi áo.</p>'+catalog.map(w=>`<div class="guideitem"><strong>${w.rank} ${w.name}</strong> &nbsp; ${w.skill} ${w.cd.toLocaleString("vi")} s<p>${w.desc}</p></div>`).join("");
  const shop = '<p>Mỗi lượt tốn một Linh Quả và quay chung cả 8 kiếm. Chọn kiếm để xem trước không thay đổi tỉ lệ. Mỗi ngày nhận 10 Linh Quả ở Túi Linh Quả. Thắng cả trận đấu máy nhận 10 Linh Quả ở mức Dễ, 15 ở mức Vừa và 20 ở mức Khó. Thử chiêu và chế độ hai người không nhận Linh Quả. Xem trước không tiêu Linh Quả và không nhận kiếm.</p><p>Sau 499 lượt liên tiếp chưa có UR+, lượt 500 chắc chắn ra Long Ngâm. Bộ đếm về 0 mỗi khi trúng UR+. Các lượt còn lại của gói 10 vẫn được tính và có thể trúng thêm UR+.</p><p>Mỗi kiếm trùng cho một mảnh. Đổi 10 mảnh lấy 5 Linh Quả trong Túi Linh Quả. Lịch sử giữ 100 lượt gần nhất. Tiến trình chỉ lưu trong trình duyệt này.</p>'+odds();
  modal("Thông tin game",'<div class="guideTabs">'+["Cách chơi","Kiếm các","Cầu kiếm","Giao đấu"].map((n,i)=>btn("help",n,i===page?"chosen":"",i)).join("")+'</div><div class="guideContent">'+[controls,skills,shop,'<p>Giao đấu là màn biểu diễn kiếm thuật. Chọn tên một thế đánh để xem lặp hoặc chọn Toàn trận.</p><p>Chạm tên đấu sĩ để đổi màu áo. Dùng thanh tua hoặc phím ← và → để xem từng khung. Nhấn phím cách để dừng hoặc tiếp tục.</p>'][page]+'</div>'+(game?paint("close","Tiếp tục"):""));
}
function odds(){
  return catalog.slice().reverse().map(w=>`<div class="sides"><span><b>${w.i<2?"Đồng ":w.i===2?"Bạc ":w.i<7?"Vàng ":""}${w.rank}</b> &nbsp; ${w.name}</span><b>${(w.chance/10).toLocaleString("vi")}%</b></div>`).join("");
}
function rules(){modal("Tỉ lệ",odds()+btn("help","Thông tin game","inline",2))}
function history(){
  modal("Lịch sử",'<div class="scroll">'+(state.history.map((i,j)=>'<div class="sides"><span>#'+(state.draws-j)+' &nbsp; '+catalog[i].name+'</span><b>'+catalog[i].rank+'</b></div>').join("")||"Chưa có lượt quay")+'</div>');
}

function drawOne() {
  let r = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 1e3, i = 0;
  while (i < 7 && r >= catalog[i].chance) r -= catalog[i++].chance;
  if (state.pity >= 499) i = 7;
  state.pity = i === 7 ? 0 : state.pity + 1;
  state.draws++;
  state.tickets--;
  let fresh = !state.count[i]++;
  if (!fresh) state.shards++;
  state.history.unshift(i);
  state.history.length = Math.min(state.history.length, 100);
  return { i, fresh };
}
function pull(n) {
  if(![0,1,10].includes(n))return;
  if (n && state.tickets < n) return gift();
  stopModal();
  current = n ? Array.from({ length: n }, drawOne) : [{ i: feature, fresh: false }];
  selected = n;
  if(n)save();
  banner();
  let top = Math.max(...current.map((o) => o.i));
  layer.innerHTML = top>=4?rareRitual(top,pair(top),btn("skip","Bỏ qua"),catalog[top]):`<div class="ritual" style="${artStyle(top)};${styleK(top)}">${rune}<div class="beam"></div>${pair(top)}${btn("skip", "Bỏ qua")}</div>`;
  if(top>=4){
    const k=top-4;
    // Short, original synthesized non-musical magical/metallic feedback.
    whoosh(.42+k*.12,680+k*190,.074);
    tone(96-k*9,.66+k*.11,42,.08+k*.009,"sine");
    tone(390+k*150,.36+k*.13,1100+k*230,.039,"triangle");
  }else{
    tone(120, 0.79, 1180, 0.062);
    tone(110, 0.85, 42, 0.13);
  }
  layer.querySelector('[data-act=skip]')?.focus({preventScroll:true});
  rt = setTimeout(() => reveal(), reduce ? 15 : (rareDuration[top]??(top>=3?2050:1350)));
}
function reveal(summary = false) {
  if(!current?.length)return;
  clearTimeout(rt);
  let top = Math.max(...current.map((o) => o.i)), w = catalog[top];
  steel(top === 7 ? 1.3 : top>=4?.88+(top-4)*.09:0.83);
  if(top>=4){
    tone(top===7?66:98,.42+(top-4)*.11,33,.084,"sine");
    whoosh(.25+(top-4)*.07,1900+(top-4)*200,.042);
  }
  burst(innerWidth / 2, innerHeight * 0.44, w.col, top === 7 ? 95 : 36);
  if (!summary && (top >= 3 || current.length === 1)) {
    layer.innerHTML = `<div class="veil unseal ${top===7?"divine":""}${rareClass(top)}${top>=4?" rr-unseal rr-tier-"+top:""}" style="${styleK(top)}"><div class="solo"><div class="sub">${selected ? current.find(o=>o.i===top).fresh ? "Kiếm mới" : "+1 mảnh" : "Xem trước"}</div>${pair(top)}${rank(top)}<h2>${w.name}</h2><div>${w.skill}</div><div class="pairs">${btn(current.length === 10 ? "summary" : "close", current.length === 10 ? "Kết quả ×10" : "Trở lại", "paint")}${selected ? paint("inspect", "Xem trong kho", top) : paint("trial", "Thử chiêu", top)}</div></div></div>`;
    layer.querySelector("button").focus();
    return;
  }
  layer.innerHTML = `<div class="veil"><div class="results" role="dialog" aria-label="Kết quả cầu kiếm" aria-modal="true"><h2>Cầu kiếm</h2><div class="rack">${current.map((o, j) => card(o.i, j, o.fresh)).join("")}</div><div class="pairs">${btn("close", "Trở lại", "paint")}${paint("pull", "Quay ×10", 10)}</div></div></div>`;
  layer.querySelector('[data-act="close"]')?.focus({preventScroll:true});
}
let arenaLights=null, lastArenaLight=null;
let renderer, scene, cam, source, actors = [], world = 6.6, ground = 0.82, held = 0;
const V = T.Vector3, clamp = (a, l, h) => Math.max(l, Math.min(a, h)), mix = (a, b, t) => a + (b - a) * t;
let srcJob, low=false, sheet=null, span=6.6, center=0;
const frameCache=new Map(),blades=[];
const sx=x=>innerWidth*(.5+(x-center)/span);
const sy=y=>innerHeight*ground-y*innerWidth/span;
function cameraFit(dt=0){
 const w=innerWidth,h=innerHeight,ratio=w/h;
 ground=ratio<.79?.756:ratio>1.88?.796:.814;
 let middle=0,target;
 if(view==="dress"){
   target=Math.max(3.22*ratio,2.19);ground=.752;
 }else{
   const [a,b]=actors;
   middle=b?(a.x+b.x)/2:0;
   target=Math.max(ratio*(ratio>1.87?3.66:3.32),(b?b.x-a.x:2.74)+(ratio<.85?1.18:1.84),ratio<.85?3.1:3.94);
   if(game?.over){target=Math.max(target,ratio*3.65,b.x-a.x+3.88);middle+=(a.st==="fall"?-.49:.49)}
 }
 const t=dt&&!reduce?1-Math.exp(-7.6*dt):1;
 center=mix(center,middle,t); span=mix(span,target,t);
 if(cam){
  const size=span/ratio;
  Object.assign(cam,{left:center-span/2,right:center+span/2,top:size*ground,bottom:-size*(1-ground)});
  cam.updateProjectionMatrix();
 }
}
function resize(){
 if(game)game.pausedFrame=false;
 for(const id of ["glints","fx","silk","flat"]){const c=$(id);c.width=innerWidth;c.height=innerHeight}
 if(renderer&&!low)renderer.setSize(innerWidth,innerHeight,false);
 cameraFit();
}
addEventListener("resize",resize);
function surfaces(){
 const on=view==="fight"||view==="dress";
 $("models").hidden=!on||low;$("flat").hidden=!on||!low;$("silk").hidden=!on;
}
async function useSheet(){
 low=true;surfaces();
 if(!sheet){
   const pic=new Image();pic.src="ronin.webp";await pic.decode();sheet=pic
 }
}
async function prep(){
 if(!srcJob)srcJob=(async()=>{
  await readySwords;
  try{
   const canvas=$("models");
   const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
   if(!gl)throw Error("WebGL unavailable");
   renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
   renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));scene=new T.Scene();
   cam=new T.OrthographicCamera(-4,4,3,-1,.01,40);cam.position.set(0,0,10);
   const hemi=new T.HemisphereLight(0xffeed4,0x9392bb,1.72);scene.add(hemi);arenaLights=[hemi];lastArenaLight=null;
   for(const [x,y,z,p] of [[4,6,5,1.84],[-4,5,-4,3.54]]){
    const l=new T.DirectionalLight(0xffdfb4,p);l.position.set(x,y,z);scene.add(l);arenaLights.push(l)
   }
   source=await new GLTFLoader().loadAsync("n.glb");
   canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();srcJob=useSheet();
    srcJob.catch(()=>{srcJob=null;loadFailed()})
   },{once:true});
  }catch{await useSheet()}
  resize();
 })().catch(e=>{srcJob=null;throw e});
 await srcJob;surfaces()
}
function loadFailed(){
 game=null;screen.innerHTML='<div class="fail"><div class="pairs">'+paint('retry','Thử lại')+btn('home','Trang chính','paint')+'</div></div>'
}
function flatActor(dir,i,skin){
 return {dir,i,skin,st:"rest",t:0,dur:0,cool:0,combo:0,trail:[],x:-dir*1.37,tint:catalog[i].col};
}
function frameCanvas(id,skin){
 const key=id*8+skin;
 if(frameCache.has(key))return frameCache.get(key);
 if(frameCache.size>110)frameCache.delete(frameCache.keys().next().value);
 const c=document.createElement("canvas");c.width=c.height=360;
 const f=c.getContext("2d");f.drawImage(sheet,id%10*360,Math.floor(id/10)*360,360,360,0,0,360,360);
 const map=f.getImageData(0,0,360,360),p=map.data;
 const col=skins[skin].slice(1,3).map(hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16)));
 for(let k=0;k<p.length;k+=4){
  if(!p[k+3]||p[k]!==0)continue;
  const belt=p[k+1]===0,lev=(belt?p[k+2]:p[k+1])/(belt?204:skin===1?201:180);
  for(let j=0;j<3;j++)p[k+j]=col[+belt][j]*lev+Math.max(0,lev-.68)*[37,42,48][j];
 }
 f.putImageData(map,0,0);frameCache.set(key,c);return c
}
function poseFlat(a,t){
 const st=view==="dress"?"dress":a.st==="bind"?"guard":a.st;
 const frames=frameInfo[st]||frameInfo.rest;
 const portion=st==="dress"?(.5-.5*Math.cos(t*.92)):st==="rest"?(t%2.63)/2.63:st==="cut"?(a.t<a.at?.55*a.t/a.at:.55+.38*(a.t-a.at)/Math.max(.1,a.dur-a.at))/.93:a.t/Math.max(.01,a.dur);
 const [idx,dx,top,bx,by,tx,ty,hx,hy]=frames[Math.round(clamp(portion,0,1)*(frames.length-1))];
 const px=innerWidth/span,d=a.dir;
 const f=$("flat").getContext("2d");
 f.save();f.translate(sx(a.x),sy(0));f.scale(px*d,px);
 f.drawImage(frameCanvas(idx,a.skin),dx,-top,2,2);
 f.restore();
 a.hx=a.x+d*hx;a.hy=hy;
 a.base=[sx(a.x+d*bx),sy(by)];
 let theta=Math.atan2(-(ty-by),d*(tx-bx));
 if(a.st==="bind")theta=Math.atan2(sy(1.26)-a.base[1],sx((actors[0].x+actors[1].x)/2)-a.base[0]);
 a.tip=[a.base[0]+Math.cos(theta)*px*.99,a.base[1]+Math.sin(theta)*px*.99];
 const sword=blades[a.i];
 if(sword?.complete&&sword.naturalWidth){
  f.save();f.translate(...a.base);f.rotate(theta+PI/2);f.scale(px,px);
  f.drawImage(sword,-.235,-1.01,.47,1.26);f.restore();
 }
}
// A tied topknot, two layers of hair and a silk tie follow the animated neck.
function crest(ctx,front,a,t){
 if(!Number.isFinite(a.hx))return;
 const k=innerWidth/span,d=a.dir,x=sx(a.hx),y=sy(a.hy);
 const sash=skins[a.skin][2],hair=a.skin===0?"#1e1c29":"#201e2e";
 const wave=Math.sin(t*6.3+a.dir)*.035+(a.st==="cut"?.11:0);
 for(const f of [ctx,front]){f.save();f.translate(x,y);f.scale(k*d,k);f.rotate(a.st==="fall"?-1.45*clamp(a.t/.58,0,1):a.st==="slide"?.43:a.st==="stun"?-.29:.11)}
 const draw=(f,col,path)=>{f.fillStyle=col;f.fill(new Path2D(path))};
 ctx.translate(-.086,-.164);ctx.rotate(wave*1.4);
 draw(ctx,hair,"M.05 .02C-.21 -.22 -.18 .21 -.42 .25Q-.31 .26 -.25 .20Q-.33 .31 -.44 .32C-.15 .34 -.14 .09 -.06 .07L-.1 .14Q-.01 .1 .05 .02");
 draw(ctx,"#49465f","M-.02 -.01 Q-.15 -.08 -.21 .14 Q-.13 .01 -.02 -.01");
 ctx.translate(.012,.026);ctx.rotate(.07+wave);
 draw(ctx,sash,"M0 0Q-.15 .01 -.32 .13T-.62 .12Q-.49 .25 -.29 .17T0 .03");
 draw(ctx,sash,"M0 0Q-.14 .09 -.23 .07T-.53 .23Q-.34 .06 -.22 .1T0 .02");
 if(view!=="dress"){
 draw(front,hair,"M-.062 .007Q-.17 -.13 -.053 -.211Q.07 -.266 .159 -.149L.123 -.155L.15 -.109Q.079 -.161 .052 -.141L.09 -.114L.014 -.126Q.037 -.059 .006 -.026L-.023 -.085Z");
 draw(front,"#66596c","M-.08 -.167Q.021 -.264 .112 -.16Q.025 -.218 -.08 -.167");
 draw(front,"#d09869","M-.04 -.21Q.031 -.25 .104 -.19Q.02 -.23 -.04 -.21");
 draw(front,sash,"M-.122 -.15L-.1 -.2L-.076 -.192L-.094 -.144Z");
 }else{draw(front,sash,"M-.109 -.133Q0 -.162 .116 -.135L.112 -.112Q0 -.135 -.109 -.109Z")}
 ctx.restore();front.restore()
}
function paintWorld(time){
 if(low&&!sheet)return;
 const silk=$("silk").getContext("2d"),under=$("glints").getContext("2d");
 silk.clearRect(0,0,innerWidth,innerHeight);
 if(low)$("flat").getContext("2d").clearRect(0,0,innerWidth,innerHeight);
 for(const a of actors){
  if(low)poseFlat(a,time);else pose(a,time);
  crest(under,silk,a,time);
 }
 if(!low){
   const id=view==="fight"?stage.dataset.map:null;
   if(arenaLights&&id!==lastArenaLight){
     const look=arenaLook[id];lastArenaLight=id;
     const [hemi,key,rim]=arenaLights;
     hemi.color.set(look?.key??0xffeed4);hemi.groundColor.set(look?.ground??0x9392bb);
     key.color.set(look?.key??0xffdfb4);rim.color.set(look?.rim??0xffdfb4);
   }
   renderer.render(scene,cam)
 }
}
const frameInfo={"rest":[[0,-0.9158,1.8228,0.3019,0.9567,1.2172,1.3307,0.0497,1.444,0.0285,1.3604],[1,-0.9155,1.8217,0.3103,0.9637,1.2281,1.3317,0.0518,1.4419,0.0302,1.3585],[2,-0.9148,1.8193,0.3188,0.9655,1.2425,1.3181,0.0568,1.4371,0.0341,1.354],[3,-0.9141,1.8164,0.3234,0.9607,1.2537,1.2956,0.0623,1.4315,0.0386,1.349],[4,-0.9135,1.8144,0.3225,0.9513,1.2569,1.2745,0.0663,1.4275,0.0418,1.3453],[5,-0.9135,1.8142,0.3162,0.9421,1.2505,1.2655,0.0666,1.4272,0.042,1.3451],[6,-0.914,1.8161,0.3074,0.9378,1.2374,1.2733,0.063,1.4309,0.0391,1.3484],[7,-0.9147,1.8189,0.3006,0.94,1.2241,1.2933,0.0575,1.4363,0.0347,1.3534],[8,-0.9154,1.8215,0.2987,0.9475,1.2162,1.316,0.0523,1.4414,0.0306,1.358],[9,-0.9158,1.8228,0.3022,0.9571,1.2175,1.3311,0.0497,1.444,0.0285,1.3604]],"step":[[10,-0.9575,1.7193,-0.3151,0.9363,0.5488,0.465,0.3078,1.241,0.235,1.204],[11,-0.8864,1.7084,-0.3117,0.9095,0.5522,0.4382,0.3106,1.218,0.2388,1.1776],[12,-0.878,1.7085,-0.2937,0.8877,0.5702,0.4164,0.317,1.2308,0.2451,1.1893],[13,-0.9311,1.7156,-0.2845,0.9135,0.5794,0.4423,0.3253,1.2595,0.2519,1.2205],[14,-0.9885,1.7737,-0.2934,0.9476,0.5705,0.4764,0.3269,1.2598,0.2528,1.2227],[15,-0.8904,1.7137,-0.3091,0.941,0.5549,0.4698,0.3183,1.2319,0.2451,1.1932],[16,-0.889,1.7081,-0.3154,0.8944,0.5485,0.4231,0.3052,1.219,0.2335,1.1779],[17,-0.8838,1.7053,-0.3106,0.871,0.5534,0.3998,0.2989,1.2404,0.2274,1.2001],[18,-0.9862,1.7473,-0.3105,0.8979,0.5534,0.4267,0.3018,1.2621,0.2293,1.2249],[19,-0.9877,1.7428,-0.3151,0.9321,0.5489,0.4609,0.3067,1.25,0.2338,1.2135]],"slide":[[20,-0.9575,1.7093,-0.3151,0.9263,0.5488,0.455,0.3078,1.231,0.235,1.194],[21,-0.8583,1.6005,-0.3028,0.8873,0.5611,0.416,0.3729,1.0698,0.2944,1.0485],[22,-0.8437,1.5094,-0.2816,0.8793,0.5823,0.4081,0.4203,0.9629,0.3383,0.9586],[23,-0.9589,1.4907,-0.2634,0.9251,0.6005,0.4538,0.4389,0.8984,0.3572,0.9087],[24,-0.9405,1.4673,-0.2506,0.9456,0.6133,0.4744,0.4372,0.8495,0.3563,0.8645],[25,-0.8414,1.4482,-0.2752,0.8968,0.5887,0.4256,0.4235,0.8545,0.3422,0.8625],[26,-0.8598,1.5108,-0.3139,0.8393,0.5501,0.368,0.3949,0.9572,0.3144,0.9531],[27,-0.9602,1.6231,-0.3181,0.8626,0.5459,0.3914,0.3575,1.1119,0.2793,1.0941],[28,-0.9877,1.7328,-0.3151,0.9221,0.5489,0.4509,0.3067,1.24,0.2338,1.2035]],"cut":[[29,-0.9158,1.8228,0.3098,0.9754,1.2394,1.3042,0.0497,1.444,0.0285,1.3604],[30,-0.9111,1.8228,0.3313,1.0485,1.0743,1.6967,0.0363,1.4441,0.017,1.36],[31,-0.904,1.8224,0.3372,1.146,0.8028,2.0152,0.0171,1.444,0.0004,1.3592],[32,-0.8952,1.8219,0.3227,1.252,0.4806,2.2253,-0.0052,1.4435,-0.0188,1.358],[33,-0.8859,1.8213,0.2922,1.3486,0.1686,2.3268,-0.028,1.4426,-0.0384,1.3565],[34,-0.8768,1.8208,0.2529,1.4256,-0.0904,2.3499,-0.0497,1.4413,-0.0573,1.3546],[35,-0.8681,1.8204,0.2108,1.4789,-0.2789,2.3347,-0.0696,1.4396,-0.0745,1.3525],[36,-0.8609,1.8201,0.1755,1.5055,-0.3901,2.3132,-0.0873,1.4377,-0.09,1.3502],[37,-0.8598,1.82,0.1829,1.4935,-0.3942,2.293,-0.1029,1.4355,-0.1038,1.3478],[38,-0.8548,1.8196,0.2052,1.4559,-0.3165,2.2926,-0.1104,1.4336,-0.1104,1.3458],[39,-0.8342,1.8179,0.2584,1.4022,-0.1314,2.308,-0.0876,1.4306,-0.0893,1.3429],[40,-0.7865,1.8106,0.3676,1.3223,0.199,2.2938,0.0006,1.4182,-0.0089,1.3316],[41,-0.7346,1.7882,0.4825,1.1949,0.6259,2.1705,0.2315,1.3794,0.1998,1.298],[42,-0.611,1.7463,0.5196,1.1396,1.0327,1.9816,0.4613,1.2969,0.4163,1.2219],[43,-0.5418,1.7245,0.6394,1.0733,1.4857,1.5793,0.5548,1.2512,0.5078,1.1792],[44,-0.5112,1.7203,0.7715,0.9524,1.7572,0.9775,0.5711,1.2426,0.524,1.1713],[45,-0.5112,1.7192,0.7251,0.835,1.6606,0.5233,0.5724,1.2405,0.5252,1.1692],[46,-0.5112,1.7175,0.67,0.7189,1.4437,0.1077,0.5744,1.237,0.5273,1.1657],[47,-0.5112,1.7164,0.607,0.6757,1.1268,-0.1622,0.5757,1.2348,0.5286,1.1635],[48,-0.5355,1.7401,0.5442,0.7066,0.8551,-0.2291,0.4967,1.2811,0.4525,1.2054],[49,-0.6731,1.7876,0.4265,0.8014,0.7374,-0.1343,0.2889,1.3743,0.2629,1.2918],[50,-0.7766,1.8111,0.3483,0.8618,0.6592,-0.0739,0.1698,1.4209,0.1487,1.3373],[51,-0.8688,1.8206,0.3033,0.9142,0.6142,-0.0215,0.0809,1.4398,0.0597,1.3562],[52,-0.9158,1.8228,0.3002,0.9541,0.6111,0.0184,0.0497,1.444,0.0285,1.3604],[53,-0.9158,1.8228,0.3135,0.9779,0.6244,0.0422,0.0497,1.444,0.0285,1.3604],[54,-0.9158,1.8228,0.3264,0.9584,0.6373,0.0227,0.0497,1.444,0.0285,1.3604]],"guard":[[55,-0.8631,1.7872,0.4841,0.9953,0.9968,1.8403,0.2222,1.4091,0.1819,1.3357],[56,-0.8631,1.7867,0.4848,0.9949,0.9975,1.8399,0.2229,1.4082,0.1824,1.3349],[57,-0.8501,1.753,0.5377,0.976,1.0504,1.821,0.3004,1.3548,0.2476,1.2942]],"lift":[[58,-0.8631,1.7872,0.2687,1.4265,0.9387,2.1537,0.2222,1.4091,0.1819,1.3357],[59,-0.8631,1.7869,0.2687,1.4265,0.9387,2.1537,0.2225,1.4087,0.1821,1.3353],[60,-0.8556,1.754,0.2268,1.3985,0.8968,2.1257,0.2993,1.3567,0.2467,1.2959]],"stun":[[61,-0.9952,1.7884,0.0772,1.5525,-0.4559,2.3848,-0.2645,1.4203,-0.2669,1.3341],[62,-0.9458,1.8176,0.1457,1.594,-0.3874,2.4263,-0.1597,1.4353,-0.1685,1.3496],[63,-0.9292,1.8444,0.2039,1.6319,-0.3292,2.4642,-0.0529,1.4416,-0.0684,1.3568],[64,-0.9151,1.8669,0.2486,1.6631,-0.2845,2.4954,0.0546,1.4392,0.0324,1.356]],"fall":[[65,-0.9158,1.8228,-0.041,0.8618,0.8229,0.3906,0.0497,1.444,0.0285,1.3604],[66,-0.9735,1.7999,-0.1636,0.8468,0.791,0.7006,-0.1579,1.436,-0.1668,1.3503],[67,-1.0582,1.7609,-0.2827,0.8141,0.6831,0.8074,-0.362,1.3981,-0.3584,1.3119],[68,-1.1475,1.7068,-0.3956,0.7644,0.561,0.8972,-0.5582,1.331,-0.5423,1.2463],[69,-1.2546,1.6396,-0.4999,0.6987,0.4275,0.9685,-0.7424,1.2363,-0.7146,1.1547],[70,-1.3644,1.5604,-0.5935,0.6187,0.2852,1.0196,-0.9108,1.1161,-0.8716,1.0394],[71,-1.4677,1.4736,-0.6743,0.526,0.1372,1.0497,-1.0599,0.973,-1.0102,0.9027],[72,-1.5623,1.4037,-0.7407,0.4228,-0.0133,1.0582,-1.1867,0.8101,-1.1275,0.7475],[73,-1.6458,1.3282,-0.7913,0.3111,-0.1634,1.0449,-1.2886,0.6308,-1.2211,0.5772],[74,-1.7168,1.2498,-0.8251,0.1935,-0.3099,1.0103,-1.3634,0.4388,-1.2891,0.3954],[75,-1.7736,1.168,-0.8416,0.0724,-0.4498,0.9551,-1.4099,0.2383,-1.3302,0.2058],[76,-1.7729,1.168,-0.8401,0.0725,-0.4483,0.9552,-1.4086,0.2393,-1.3291,0.2066]],"dress":[[77,-1.0046,1.8228,-0.2494,0.8618,0.6145,0.3906,0.0117,1.444,0.0081,1.3604],[78,-0.9964,1.8209,-0.235,0.8571,0.6289,0.3859,0.0178,1.4403,0.0122,1.357],[79,-0.9839,1.8171,-0.2205,0.8476,0.6434,0.3764,0.0263,1.4329,0.0184,1.3503],[80,-0.974,1.8142,-0.2083,0.8405,0.6557,0.3692,0.0333,1.4272,0.0235,1.3451],[81,-0.969,1.8149,-0.2007,0.8421,0.6632,0.3709,0.0345,1.4286,0.024,1.3463],[82,-0.969,1.8184,-0.1989,0.8509,0.6651,0.3796,0.0304,1.4355,0.0202,1.3526],[83,-0.9726,1.8219,-0.2023,0.8596,0.6616,0.3883,0.0251,1.4422,0.0158,1.3588],[84,-0.978,1.8224,-0.2098,0.8609,0.6541,0.3896,0.0226,1.4432,0.0142,1.3597],[85,-0.9845,1.8194,-0.2202,0.8532,0.6438,0.382,0.0237,1.4373,0.0161,1.3543],[86,-0.9929,1.8156,-0.2328,0.8439,0.6311,0.3726,0.0242,1.4299,0.0177,1.3476],[87,-0.999,1.814,-0.2467,0.8399,0.6172,0.3687,0.021,1.4268,0.0165,1.3447],[88,-1.0039,1.8162,-0.2603,0.8454,0.6037,0.3742,0.0139,1.4312,0.0116,1.3487],[89,-1.0083,1.8201,-0.2717,0.855,0.5922,0.3837,0.0064,1.4387,0.006,1.3555],[90,-1.0118,1.8227,-0.28,0.8615,0.5839,0.3903,0.0014,1.4437,0.0024,1.3602],[91,-1.0127,1.8214,-0.2847,0.8583,0.5792,0.3871,0.0002,1.4413,0.0021,1.3579],[92,-1.0116,1.8177,-0.2861,0.8491,0.5778,0.3778,0.0016,1.434,0.0039,1.3513]]};

const textures = [];
function actor(dir, i, skin) {
  if(low)return flatActor(dir,i,skin);
  let m = clone(source.scene), skinDef = skins[skin], belt = skinDef[2], blade = m.getObjectByName("Blade"), mount = blade.parent;
  m.traverse((o) => {
    if (o.isMesh) {
      if (["Blade", "Guard", "Collar", "Grip", "Pommel"].includes(o.name)) o.visible = false;
      let mat = o.material;
      if (mat.name === "Body") {
        o.material = mat.clone();
        if (skin) {
          o.material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nfloat lum=dot(diffuseColor.rgb, vec3(.299,.587,.114));vec3 cloth=vec3(" + new T.Color(skinDef[1]).toArray().join(",") + ");vec3 sash=vec3(" + new T.Color(belt).toArray().join(",") + ");diffuseColor.rgb = diffuseColor.r>diffuseColor.b*1.5 ? sash*(lum*3.8+.12) : cloth*min(1.5,pow(lum,.68)*" + (skin === 1 ? "3.7" : "3.5") + "+.028);");
          };
          o.material.customProgramCacheKey = () => skin + "-coat";
        }
      } else if (mat.name === "sash" || mat.name === "sash_dark" || mat.name === "Buzz") {
        o.material = mat.clone();
        o.material.color.set(mat.name === "Buzz" ? skin === 1 ? "#27394f" : skin ? "#332b3a" : "#b4c8e0" : belt);
      }
    }
  });
  if (!textures[i]) {
    let tex = new T.TextureLoader().load(sprites[i]);
    tex.colorSpace = T.SRGBColorSpace;
    textures[i] = tex;
  }
  const sw = new T.Mesh(new T.PlaneGeometry(0.47, 1.26), new T.MeshBasicMaterial({ map: textures[i], side: T.DoubleSide, transparent: true, alphaTest: 0.19, depthWrite: true }));
  scene.add(m, sw);
  let mixer = new T.AnimationMixer(m), clips = {};
  for (let clip of source.animations) {
    let action = mixer.clipAction(clip);
    action.play();
    action.paused = true;
    action.weight = 0;
    clips[clip.name] = action;
  }
  let a = { m, i, skin, head:m.getObjectByName("mixamorigHead"),dir, mount, mixer, clips, sw, x: -dir * 1.37, st: "rest", t: 0, dur: 0, cool: 0, combo: 0, trail: [], tint: catalog[i].col, spine: m.getObjectByName("mixamorigSpine"), upper: m.getObjectByName("mixamorigRightArm"), fore: m.getObjectByName("mixamorigRightForeArm"), hand: m.getObjectByName("mixamorigRightHand") };
  return a;
}
function releaseActors() {
  for (let a of actors) {
    if(!a.m)continue;
    scene.remove(a.m, a.sw);
    a.sw.geometry.dispose();
    a.sw.material.dispose();
    a.m.traverse((o) => {
      if (o.isMesh && ["Body", "sash", "sash_dark", "Buzz"].includes(o.material.name)) o.material.dispose();
    });
    a.mixer.stopAllAction();
  }
  actors = [];
}
function pose(a, t) {
  let { m, dir: d, st: s, dur, clips, sw } = a, u = clamp(a.t / dur || 0, 0, 1), atk = s === "cut", guard = s === "guard" || s === "bind" || s === "lift", lean = guard ? 1 : s === "wind" ? 0.7 : 0, ss = s === "slide", progress = atk ? a.t / a.at : 0;
  let swing = atk ? Math.min(1, progress * 1.7) : 0, phase = atk ? progress <= 1 ? 0.035 + 0.32 * progress : 0.355 + 0.62 * (a.t - a.at) / (dur - a.at || 1) : 0;
  for (let c of Object.values(clips)) c.weight = 0;
  clips.Idle.weight = 1 - swing;
  clips.Idle.time = t % 2.63;
  clips.Slash.weight = swing;
  clips.Slash.time = phase * 1.665;
  if (ss || s === "step") {
    clips.Idle.weight = 0;
    clips.Run.weight = 1;
    clips.Run.time = u * 0.58;
  }
  a.mixer.update(0);
  let fall = s === "fall" ? Math.min(1, u * 1.1) : 0;
  m.position.set(a.x, ss ? -0.12 * Math.sin(PI * u) : 0.01, 0);
  m.rotation.order = "ZYX";
  m.rotation.set(0, d * (view === "dress" ? 0.45 + 0.22 * Math.sin(t * 0.78) : 1.22), (fall * 1.45 + (s === "stun" ? 0.22 * (1 - u) : 0) - 0.062 * lean) * d);
  if (a.spine) {
    a.spine.rotation.x += ss ? 0.62 * Math.sin(u * PI) : guard ? 0.22 : 0;
  }
  m.updateMatrixWorld(true);
  let pivot = a.mount.getWorldPosition(new V()), q = a.mount.getWorldQuaternion(new T.Quaternion()), tip = new V(0, 1, 0).applyQuaternion(q);
  const ready=s==="rest"&&view!=="dress";
  if (guard || s === "stun" || s === "wind" || ready || atk) {
    let bend = s === "lift" || s === "stun" ? 0.22 : 0.66;
    let pt = new V(a.x + d * bend, s === "stun" ? 1.76 : s === "lift" ? 1.47 : s === "wind" ? 1.37 : 0.95, 0.22);
    if(ready)pt.set(a.x+d*.46,.91+.025*Math.sin(t*2.4),.23);
    if(atk){
      const hit=Math.min(1,progress);
      let reach=hit<.46?.43-hit*.67:.12+Math.pow((hit-.46)/.54,1.7)*.68;
      let high=.96+Math.sin(hit*PI)*.55;
      if(progress>1){const f=clamp((a.t-a.at)/.33,0,1);reach-=.36*f;high-=.26*Math.sin(f*PI)}
      pt.set(a.x+d*reach,high,.2)
    }
    if (a.upper && a.fore && a.hand) for (let j = 0; j < 4; j++) for (let b of [a.fore, a.upper]) {
      let base = b.getWorldPosition(new V()), p1 = a.hand.getWorldPosition(new V()).sub(base).normalize(), p2 = pt.clone().sub(base).normalize(), pq = b.parent.getWorldQuaternion(new T.Quaternion()), delta = new T.Quaternion().setFromUnitVectors(p1, p2);
      b.quaternion.premultiply(pq.clone().invert().multiply(delta).multiply(pq));
      b.updateMatrixWorld(true);
    }
    pivot = a.mount.getWorldPosition(new V());
    tip.set(d * (s === "stun" ? -0.57 : s === "lift" ? 0.82 : s === "wind" ? -0.66 : 0.54), 0.89, 0.06).normalize();
    if(s==="bind"){
      const cross=(actors[0].x+actors[1].x)/2;
      tip.set(cross-pivot.x,1.26-pivot.y,0.025).normalize();
    }
    if(ready)tip.set(d*.93,.35+.03*Math.cos(t*2.4),.05).normalize();
  }
  if(atk){
    let ang = progress<.52 ? mix(.34,2.2,Math.sin(PI*.5*progress/.52)):progress<=1?mix(2.2,.1,Math.pow((progress-.52)/.48,2)):mix(.1,-1.25,Math.min(1,(progress-1)*3.8));
    tip.set(d * Math.cos(ang), Math.sin(ang), 0.09).normalize();
  } else if (!fall && !ready && !guard && s!=="stun" && s!=="wind") {
    tip.set(d * 0.88, -0.48, 0.11).normalize();
  }
  sw.position.copy(pivot).addScaledVector(tip, 0.38);
  sw.rotation.z = Math.atan2(-tip.x, tip.y);
  sw.position.z += 0.16;
  if (view === "dress") sw.position.z = Math.max(sw.position.z, 0.35);
  if(a.head){const hd=a.head.getWorldPosition(new V()); a.hx=hd.x;a.hy=hd.y;}
  let p = pivot.clone().addScaledVector(tip, 0.99);
  a.tip = [sx(p.x),sy(p.y)];
  a.base = [sx(pivot.x),sy(pivot.y)];
}
function startState(a, st, dur = 0) {
  Object.assign(a, { st, t:0, dur, move:0, skill:false, canLift:false });
  a.trail=[];
  if(st!=="rest") a.buffer=null;
  if(st!=="rest" && st!=="lift") a.riposte=0;
}
function attack(a,skill=false,combo=0) {
  const w=catalog[a.i];
  const momentum=(!skill&&a.st==="step")?Math.max(0,a.dur-a.t):0;
  const fast=!skill && !combo && a.riposte>0;
  const time=skill?w.time:fast?.22:combo?.36:.43;
  const multi=skill && (a.i===3 || a.i===7);
  startState(a,"cut",time+(multi?.85:.38));
  Object.assign(a,{at:time,momentum,skill,combo,reach:skill?w.reach:1.83,hit:0,
    when:time,multi,queued:false,decided:false,counter:fast});
  if(skill)a.cool=w.cd;
  tone(fast?330:150,time,fast?900:460,.04,"triangle");
}
function control(action,side=0){
  if(!game || game.over || layer.innerHTML || (side&&!game.duo))return;
  commandBlade(actors[side],actors[1-side],action);
}
function commandBlade(p,b,action,allowQueue=true){
  if(p.st==="bind"){
    if(!p.canLift)return;
    if(action==="guard"){
      startState(p,"lift",.19);
      p.riposte=.43;
      startState(b,"stun",.44);
      game.ai=.75;
      game.freeze=.052;
      steel(1.22);
      burst(sx((p.x+b.x)/2),sy(1.26),p.tint,28);
    }else if(action==="back"){
      startState(p,"slide",.34);
      startState(b,"rest");
      game.ai=.58;
    }
    return;
  }
  if(p.st==="cut" && action==="cut" && !p.skill && p.combo<2 && p.t>=p.at*.58){
    p.queued=true;
    return;
  }
  if(p.st!=="rest" && p.st!=="step"){
    // Keep only the last intent. A queued attack may not skip a recovery.
    if(allowQueue && (p.dur-p.t<=.125 || (p.st==="lift"&&action==="cut"))){
      p.buffer={action,ttl:p.st==="lift"?.21:.13};
    }
    return;
  }
  if(action==="guard")startState(p,"guard",.33);
  if(action==="back")startState(p,"slide",.34);
  if(action==="go" && p.st!=="step")startState(p,"step",.23);
  if(action==="cut")attack(p);
  if(action==="skill"){
    if(p.cool>0){
      if(allowQueue&&p.cool<=.125)p.buffer={action,ttl:.13};
      return;
    }
    attack(p,true);
    tone(270,.58,960,.05);
  }
}
function contact(a,o){
  const r=Math.abs(a.x-o.x);
  whoosh(.15,1100,.19);
  tone(500,.15,63,.09,"triangle");
  if(r>a.reach+1e-7){
    if(a.dir===1 && !game.duo && !game.trial)game.whiffAt=game.clock;
    return;
  }
  if(o.st==="guard" && o.t<.265){
    game.freeze=.043;
    steel();
    burst(sx((a.x+o.x)/2),sy(1.26),a.tint,18);burst(sx((a.x+o.x)/2),sy(1.26),"#fff3cb",11);
    if(a.skill && a.i===6){
      o.x=clamp(o.x+a.dir*.67,-world/2+.52,world/2-.52);
      startState(o,"stun",.39);
      return;
    }
    if((a.multi && a.hit===1) || (a.queued && a.combo<2) || (game.trial && o.dir<0)){
      startState(o,"rest");
      return;
    }
    startState(o,"bind",.57);
    startState(a,"bind",.57);
    o.canLift=true;
    const mid=clamp((o.x+a.x)/2,-world/2+1.39,world/2-1.39);
    o.x=mid+a.dir*.85;
    a.x=mid-a.dir*.85;
    if(!game.duo && o.dir<0)game.botLift=.16+Math.random()*.20;
    return;
  }
  if(o.st==="cut" && Math.abs(o.when-o.t)<.078 && r<=o.reach+1e-7){
    steel();
    game.freeze=.055;
    burst(sx((a.x+o.x)/2),sy(1.22),a.tint,15);burst(sx((a.x+o.x)/2),sy(1.22),o.tint,16);
    startState(a,"stun",.25);
    startState(o,"stun",.25);
    game.ai=.31+Math.random()*.4;
    return;
  }
  finish(a,o);
}
function rivalThink(g,p,b,dt){
  const n=clamp(g.level??1,0,2);
  const rand=Math.random;
  const gap=b.x-p.x;
  if(!g.botReady){
    g.botReady=true;
    g.ai=[1.06,.69,.47][n]+rand()*.69;
  }
  g.ai-=dt;
  if(b.st==="bind" && b.canLift && !g.trial && b.t>=g.botLift){
    g.botLift=Infinity;
    if(rand()<[.29,.56,.82][n]){
      commandBlade(b,p,"guard");
      g.ai=[.36,.265,.195][n]+rand()*.065;
    }else if(rand()<.42)commandBlade(b,p,"back");
    return;
  }
  if(b.st!=="rest" && b.st!=="step")return;
  // Punish the visible recovery of a missed swing instead of walking into the next one.
  if(!g.trial && g.whiffAt!=null && g.clock-g.whiffAt>=[.24,.14,.085][n]){
    g.whiffAt=null;
    if(gap<2.43 && p.st==="cut" && p.when===Infinity && rand()<[.13,.69,.94][n]){
      g.ai=0;
      if(gap<=1.83){
        attack(b);
        g.ai=1.1+rand()*.4;
        return;
      }
    }
  }
  // A visible wind-up must last long enough to recognize before the bot can respond.
  if(p.st==="cut" && p.when>p.t && p.when<Infinity && gap<=p.reach+.22){
    if(!p.decided && p.t>=[.245,.183,.128][n] && p.when-p.t<=.212){
      p.decided=true;
      const dodge=!g.trial && b.x<world/2-.82 && gap+3.8*(p.when-p.t)>p.reach+.06;
      const roll=rand();
      if(dodge && roll<[.055,.135,.195][n]){
        commandBlade(b,p,"back");
        g.ai=.36+rand()*.18;
        return;
      }
      if(roll<(g.trial?.32:[.31,.56,.765][n])){
        commandBlade(b,p,"guard");
        g.ai=.42+rand()*.26;
        return;
      }
    }
    if(!p.decided)return;
  }
  if(g.trial || g.ai>0 || b.st!=="rest")return;
  if(g.chapter>=0 && b.i && !b.riposte && b.cool<=0){
    const reach=[0,0,2.70,1.7,0,2.04,0,2.9][b.i];
    if(gap<=reach && (g.specialUsed!==true || rand()<.47)){
      attack(b,true);g.ai=b.dur+.48;g.specialUsed=true;return;
    }
  }
  if(gap>1.8){
    if(n>0 && gap<2.37 && p.st==="cut" && p.when<Infinity && p.t>.085 && p.when-p.t<.28 && p.reach<gap)return;
    commandBlade(b,p,"go");
    g.ai=.155+rand()*.125;
    return;
  }
  if(gap<1.38 && b.x<world/2-.95 && !b.riposte && rand()<[.04,.12,.17][n]){
    commandBlade(b,p,"back");
    g.ai=.34+rand()*.21;
    return;
  }
  const fastCut=!b.riposte && gap<1.43 && b.cool<=0 && b.i===0 && rand()<[0,.19,.37][n];
  attack(b,fastCut);
  if(!b.counter && !fastCut){
    b.at=b.when=[.55,.415,.355][n]+rand()*.105;
    b.dur=b.at+.38;
    b.multi=rand()<[.12,.32,.48][n];
  }
  g.ai=b.dur+(b.multi?.46:0)+[.46,.23,.06][n]+rand()*.38;
}
function simulate(dt){
  const g=game,[p,b]=actors;
  g.clock+=dt;
  if(g.over){
    for(const a of actors){
      a.t=Math.min(a.dur,a.t+dt);
      if(a.st!=="fall" && a.t>=a.dur)startState(a,"rest");
    }
    return;
  }
  if(!g.duo)rivalThink(g,p,b,dt);
  // Integrate both fighters before testing a hit. Weight partial steps at motion boundaries.
  for(const a of actors){
    const t0=a.t;
    a.t+=dt;
    a.cool=Math.max(0,(a.cool||0)-dt);
    a.riposte=Math.max(0,(a.riposte||0)-dt);
    if(a.buffer && (a.buffer.ttl-=dt)<0)a.buffer=null;
    const overlap=(lo,hi)=>Math.max(0,Math.min(a.t,hi)-Math.max(t0,lo));
    if(a.st==="step")a.x+=a.dir*2.26*overlap(0,a.dur);
    if(a.st==="slide")a.x-=a.dir*3.8*overlap(0,a.dur);
    if(a.st==="cut"&&a.momentum)a.x+=a.dir*2.26*overlap(0,a.momentum);
    if(a.st==="cut"&&a.skill){
      if(a.i===5)a.x-=a.dir*3.6*overlap(0,.22);
      if(a.i===2||a.i===5||a.i===7)a.x+=a.dir*4.4*overlap(a.at-.24,a.at);
      if(a.i===1)a.x-=a.dir*3.5*overlap(a.at+.18,a.at+.38);
    }
    a.x=clamp(a.x,-world/2+.52,world/2-.52);
  }
  if(b.x-p.x<1.19){
    const mid=clamp((p.x+b.x)/2,-world/2+1.12,world/2-1.12);
    p.x=mid-.595;b.x=mid+.595;
  }
  for(const a of actors){
    if(a.st!=="cut" || !(a.t+1e-8>=a.when))continue;
    a.hit++;
    contact(a,a===p?b:p);
    if(g.over)return;
    if(a.st!=="cut")continue;
    if(a.multi && a.hit===1){
      a.t=Math.max(0,a.t-a.when);a.at=.46;a.when=.46;a.dur=.84;
      a.trail=[];a.decided=false;
    }else a.when=Infinity;
  }
  for(const a of actors){
    if(a.st==="cut" && a.queued && a.t+1e-8>=a.at+.1)attack(a,false,a.combo+1);
    if(a.st!=="rest" && a.st!=="fall" && a.t+1e-8>=a.dur){
      if(a.st==="bind"){
        a.x=clamp(a.x-a.dir*.28,-world/2+.52,world/2-.52);
        g.ai=.42;
      }
      startState(a,"rest");
    }
    if(a.buffer && a.st==="rest" && (a.buffer.action!=="skill" || a.cool<=0)){
      const next=a.buffer.action;
      a.buffer=null;
      commandBlade(a,a===p?b:p,next,false);
    }
  }
}

let retryMatch, carry=0;
function finish(a,o){
 const g=game;if(!g||g.over)return;
 g.over=true;
 const won=a.dir===1;
 g.score[won?0:1]++;const complete=g.trial||g.score.some(n=>n===2);
 g.complete=complete;
 startState(o,'fall',.64);
 const x=sx(o.x),y=sy(1.14);
 g.impact={x,y,d:a.dir,age:0,col:a.tint};
 g.freeze=reduce?0:.105;
 burst(x,y,a.tint,52);burst(x,y,"#ffdd94",34);
 tone(140,.48,32,.22);tone(2710,.68,1500,.026);whoosh(.33,1300,.23);
 const reward=complete&&!g.trial&&!g.duo&&won?(g.chapter>=0?chapterReward(g.chapter):grantVictory(g.level)):0;
 const seq=token;
 setTimeout(()=>{
  if(seq!==token||game!==g)return;
  for(const a of actors)if(a.st==="fall")a.t=.64;
  paintWorld(g.clock);showResult(won,complete,reward);
 },reduce?750:1320)
}
async function fight(i,duo=false,trial=false,score=[0,0],chapter=-1){
 stopModal();const seq=++token;
 retryMatch=()=>fight(i,duo,trial,score,chapter);
 const opponent=trials[chapter];
 stage.dataset.map=opponent?.arena||arenas[state.arena][0];
 game=null;view="fight";stage.className=duo?"fight dual":"fight";
 surfaces();screen.innerHTML='<div class="loading"></div>'+btn("home","Trang chính","leave");
 try{await prep()}catch{if(seq===token)loadFailed();return}
 if(seq!==token)return;
 releaseActors();
 const foeSkin=opponent?.skin??(state.skin===1?0:1);
 actors=[actor(1,i,state.skin),actor(-1,duo?i:(opponent?.blade||0),foeSkin===state.skin?(state.skin===1?0:1):foeSkin)];
 actors[1].local=duo;
 if(trial){actors[0].x=-.7;actors[1].x=.7}
 game={i,duo,trial,score,chapter,level:opponent?.level??state.level,round:score[0]+score[1]+1,ai:1,clock:0,over:false};
 carry=0;resize();duelHUD();paintWorld(0);last=performance.now();
 tone(290,.24,170,.067);
}
function hitEffect(f,g,dt){
 const r=g.impact;if(!r||reduce)return;
 r.age+=dt;
 const t=r.age/.31;if(t>=1)return;
 f.save();f.translate(r.x,r.y);f.scale(r.d,1);f.rotate(-.35);
 f.globalAlpha=(1-t)*.9;f.fillStyle="#fff4d3";f.shadowColor=r.col;f.shadowBlur=12;
 const m=Math.max(innerWidth,innerHeight)*.59;
 for(const [z,h] of [[0,9],[15,2],[-17,1.8]]){
  f.beginPath();f.moveTo(-m*(1-t),z);f.lineTo(0,z-h*(1-t));f.lineTo(m*(.5+t),z);f.lineTo(0,z+h*(1-t));f.fill();
 }
 f.restore()
}
function tick(dt){
 const g=game,step=1/120;
 carry=Math.min(.18,carry+dt);
 while(carry>=step){
  if(g.freeze>0)g.freeze-=step;
  else simulate(g.over&&g.impact?.age<.44&&!reduce?step*.32:step);
  carry-=step
 }
 cameraFit(dt);paintWorld(g.clock);
 for(let j=0;j<(g.duo?2:1);j++){
   const a=actors[j],s=j?"2":"",skill=$("bskill"+s),guard=$("bguard"+s);
   let name=a.cool>0?a.cool.toFixed(1)+" s":"Tuyệt kỹ";
   if(skill.textContent!==name)skill.textContent=name;
   skill.nextSibling.style.setProperty("--cd",100*a.cool/catalog[a.i].cd+"%");
   const lift=a.st==="bind"&&a.canLift;
   if(guard.textContent!==(lift?"Hất":"Đỡ"))guard.textContent=lift?"Hất":"Đỡ";
   guard.parentNode.classList.toggle("lift",lift);
   const strike=$("bcut"+s);
   const action=a.riposte>0?"Phản":"Chém";
   if(strike.textContent!==action)strike.textContent=action;
   strike.parentNode.classList.toggle("lift",a.riposte>0);
 }
}
function whoosh(d=.14,freq=820,vol=.09){
 if(!ac||!state.audio)return;
 const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),v=b.getChannelData(0);
 for(let n=0;n<v.length;n++)v[n]=(Math.random()-.5)*2;
 const o=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
 o.buffer=b;f.type="bandpass";f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(125,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+d*.21);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(f);f.connect(g);g.connect(ac.destination);o.start(t)
}

let sparks = [], motes = Array.from({ length: 56 }, () => [Math.random(), Math.random(), Math.random()]), last = 0;
function burst(x, y, c, count) {
  for (let i = 0; i < count; i++) {
    let rad = Math.random() * PI * 2, s = 60 + Math.random() * 510;
    sparks.push({ x, y, c, dx: s * Math.cos(rad), dy: s * Math.sin(rad), life: 0.25 + 0.49 * Math.random() });
  }
}
async function dress() {
  let seq = ++token;
  game = null;
  view = "dress";
  stage.className = "dress";
  retryMatch=dress;surfaces();
  let w = catalog[pick];
  screen.innerHTML = `<div class="outfit"><h2>${skins[state.skin][0]}</h2><p>${w.rank} &nbsp; / &nbsp; ${w.name}</p></div><div class="dyes"><div class="row">${skins.map(([s, c, d], i) => `<button data-act="tint" data-i="${i}" style="--cloth:${c};--belt:${d}" class="swatch ${state.skin === i ? "on" : ""}" aria-label="${s}" title="${s}"></button>`).join("")}</div><div class="pairs">${btn("vault", "Kiếm các", "paint")}${paint("trial", "Thử chiêu", pick)}</div></div>`;
  try {
    await prep();
  } catch (e) {
    if(seq===token)loadFailed();
    return;
  }
  if (seq !== token) return;
  releaseActors();
  let a = actor(1, pick, state.skin);
  actors = [a];
  a.x = -0.19;
  resize();
}
function mark(f, a, x, y, k) {
  let u = clamp(a.t / a.at, 0, 1.4), z = a.i;
  if (u > 1.36) return;
  if(z>=4&&drawLegacyRare(f,{weapon:z,dir:a.dir,x,y,scale:k,progress:u,reduce,low,chain:a.chain,reach:catalog[z].reach,blade:[a.base,a.tip]}))return;
  if (reduce) return;
  f.save();
  f.translate(x, y);
  f.scale(k * a.dir, k);
  f.globalAlpha = 0.8 * Math.min(1, u * 4, (1.36 - u) * 3);
  f.shadowColor = a.tint;
  f.shadowBlur = 9;
  f.lineCap = "round";
  function stroke(col, width, build) {
    f.strokeStyle = col;
    f.lineWidth = width;
    f.beginPath();
    build();
    f.stroke();
  }
  if (z === 7) {
    const head = -0.75 + u * 2.7, yy = (t) => -1.28 - 0.37 * Math.sin(t * 3 + u * 2) + 0.18 * t;
    for (let j = 0; j < 7; j++) {
      let ramp = f.createLinearGradient(head - 2.45, 0, head, 0);
      ramp.addColorStop(0, "#36fcf800");
      ramp.addColorStop(0.53, "#10ccbe9e");
      ramp.addColorStop(1, ["#066865", "#17a7a2", "#9cfee6", "#fffce0", "#ffdf91", "#92ffe0", "#fff3b2"][j]);
      stroke(ramp, [0.116, 0.09, 0.052, 0.021, 9e-3, 0.012, 6e-3][j], () => {
        for (let n = 0; n <= 54; n++) {
          let t = head - 2.45 + 2.45 * n / 54, py = yy(t) + (j - 2) * 0.038 * Math.sin(n * 0.15) * Math.sin(n * 0.058);
          f.lineTo(t, py);
        }
      });
    }
    f.translate(head, yy(head));
    f.rotate(Math.atan(0.18 - 1.11 * Math.cos(head * 3 + u * 2)));
    f.fillStyle = "#e5fff1";
    f.beginPath();
    f.moveTo(-0.24, -0.16);
    f.lineTo(0.02, -0.08);
    f.lineTo(0.21, -0.01);
    f.lineTo(0.18, 0.047);
    f.lineTo(-0.055, 0.09);
    f.lineTo(-0.21, 0.18);
    f.lineTo(-0.1, 0.01);
    f.fill();
    stroke("#07645f", 0.023, () => {
      f.moveTo(-0.06, -0.045);
      f.lineTo(0.034, -0.017);
    });
    for (let d of [-1, 1]) stroke("#ffda81", 0.014, () => {
      f.moveTo(-0.03, d * 0.063);
      f.quadraticCurveTo(-0.26, d * 0.22, -0.37, d * 0.19);
      f.moveTo(-0.18, d * 0.144);
      f.lineTo(-0.22, d * 0.237);
      f.moveTo(0.17, d * 0.03);
      f.bezierCurveTo(0.03, d * 0.23, -0.36, d * 0.02, -0.56, d * 0.33);
    });
  } else if (z === 5 || z === 3) {
    for (let j = 0; j < 3; j++) stroke(j === 1 ? "#fff9e4" : a.tint, 8e-3 + 0.011 * j, () => f.arc(0.03, -1.06, 0.81 + j * 0.083, -PI * 0.88 + u * 2 + j * 0.37, PI * 0.11 + u * 2 + j * 0.17));
  } else if (z === 4 || z === 1) {
    for (let j = 0; j < 8; j++) {
      f.save();
      f.translate(0.08, -0.96);
      f.rotate(j * 0.2 - 1.15 + 0.35 * u);
      let q = (0.25 + u) * (0.65 + 0.27 * Math.sin(j * 0.48));
      f.fillStyle = a.tint + "66";
      stroke(j % 2 ? a.tint : "#fffac9", 9e-3, () => {
        f.moveTo(0, 0);
        f.quadraticCurveTo(-q * 0.58, 0.18, -q * 1.46, -0.27);
        f.quadraticCurveTo(-q * 0.48, -0.05, 0, 0);
        f.fill();
      });
      f.restore();
    }
  } else if (z === 6) {
    for (let j = -5; j <= 5; j++) stroke(j % 2 ? "#ffe68a" : a.tint, 0.018, () => {
      f.moveTo(0, -0.05);
      f.lineTo(j * 0.18, -0.02);
      f.lineTo(j * 0.15, -0.28 * u);
      f.lineTo(j * 0.18, -0.21 * u);
      f.lineTo(j * 0.195, -u * (1 + Math.sin(j * 8) * 0.47));
    });
  } else {
    for (let j = 0; j < 5; j++) stroke(a.tint, 0.01 + j * 2e-3, () => {
      f.moveTo(-1.32 + j * 0.1, -0.29 - j * 0.23);
      f.quadraticCurveTo(-0.24, -0.4 - j * 0.23, u * 0.69, -0.34 - j * 0.2);
    });
  }
  f.restore();
}
function loop(ts) {
  requestAnimationFrame(loop);
  if(document.hidden)return;
  const idle=!game&&!sparks.length&&view!=="dress"&&(reduce||!["banner","journey"].includes(view));
  if(idle&&loop.wasIdle)return;
  loop.wasIdle=idle;
  let dt = clamp((ts - last) * 1e-3, 0, 0.13);
  last = ts;
  const w = innerWidth, h = innerHeight, ctx = $("glints").getContext("2d"), f = $("fx").getContext("2d");
  ctx.clearRect(0, 0, w, h);
  f.clearRect(0, 0, w, h);
  if (!reduce && view==="banner") for (let [x, y, s] of motes) {
    let u = x * w + Math.sin(ts * 5e-4 + y * 13) * 23, v = (1 + (y - ts * 45e-6 * (s + 0.3)) % 1) % 1 * h;
    ctx.fillStyle = "rgba(255,224,146," + (0.35 + 0.28 * Math.sin(ts / 720 + x * 12)) + ")";
    ctx.beginPath();
    ctx.arc(u, v, s * 1.95, 0, 2 * PI);
    ctx.fill();
  }
  if(!reduce&&(view==="fight"||view==="journey"))wind(ctx,game,ts,w,h);
  if (view === "dress" && actors.length === 1) {
    let a = actors[0];
    paintWorld(ts*.001);
  }
  if (game && view === "fight") {
    if (layer.innerHTML) {if(!game.pausedFrame){paintWorld(game.clock);game.pausedFrame=true}else {const silk=$("silk").getContext("2d");silk.clearRect(0,0,w,h);for(const a of actors)crest(ctx,silk,a,game.clock)}return;}
    game.pausedFrame=false;
    tick(dt); hitEffect(f,game,dt);
    for (let a of actors) {
      let x = sx(a.x),y = ground * h;
      f.fillStyle = "#00122261";
      f.beginPath();
      f.ellipse(x, y, w / span * 0.47, w / span * 0.064, 0, 0, PI * 2);
      f.fill();
      if(!a.tip)continue;
      if(!reduce&&a.i===7&&!game.over&&a.st==="rest"){
        const u=(ts*.00048+(a.dir<0?.44:0))%1;
        f.save();f.translate(mix(a.base[0],a.tip[0],u),mix(a.base[1],a.tip[1],u));
        f.globalAlpha=Math.sin(u*PI);f.shadowBlur=10;f.shadowColor=a.tint;f.fillStyle="#eaffff";f.rotate(.26);
        f.fillRect(-7,-.72,14,1.44);f.fillRect(-.6,-7,1.2,14);f.restore();
      }
      if(a.st==="bind"&&a.canLift){
        const cx=sx((actors[0].x+actors[1].x)/2),cy=sy(1.26);
        if(!reduce&&Math.random()<.29)burst(cx,cy,a.tint,2);
        const light=f.createRadialGradient(cx,cy,0,cx,cy,21);
        light.addColorStop(0,"#fffef7");light.addColorStop(.16,"#ffce5f");light.addColorStop(1,"#ff942400");
        f.fillStyle=light;f.fillRect(cx-22,cy-22,44,44);
      }
      if (a.skill && a.st === "cut") mark(ctx, a, x, y, w / span);
      if (!game.over && a.st === "cut" && a.t < a.at) {
        f.fillStyle = a === actors[0] ? "#45ddcb" : "#fa7645";
        f.beginPath();
        f.arc(x, y - 1.92 * w / span, 6, 0, PI * 2);
        f.fill();
        f.beginPath();
        f.lineWidth = 2;
        f.strokeStyle = "#fff3c9";
        f.arc(x, y - 1.92 * w / span, 12, -PI / 2, -PI / 2 + 2 * PI * a.t / a.at);
        f.stroke();
      }
      if (a.st === "cut" && a.t >= a.at * 0.47 && a.t < a.at + 0.25) {
        let l = a.trail;
        l.push([...a.tip, ...a.base]);
        if(l.length>Math.max(3,Math.round(.117/Math.max(dt,.008))))l.shift();
        f.save();
        f.globalCompositeOperation = "lighter";
        f.shadowColor = a.tint;
        f.shadowBlur = a.skill ? 19 : 6;
        for (let k = 1; k < l.length; k++) {
          let [x1, y1, bx, by] = l[k - 1], [x2, y2, b2, yb] = l[k];
          f.fillStyle = a.tint;
          f.globalAlpha = (a.skill ? 0.28 : 0.2) * k / l.length;
          f.beginPath();
          f.moveTo(x1, y1);
          f.lineTo(x2, y2);
          f.lineTo(b2, yb);
          f.lineTo(bx, by);
          f.fill();
          f.strokeStyle = a.skill ? a.tint : "#fff4cb";
          f.lineWidth = a.skill ? 5 : 2;
          f.beginPath();
          f.moveTo(x1, y1);
          f.lineTo(x2, y2);
          f.stroke();
        }
        f.restore();
        if(a.skill&&!reduce&&!game.over&&a.t<a.at+.1)burst(...a.tip,a.tint,2);
      }
    }
  }
  sparks = sparks.filter((s) => s.life > 0);
  for (let s of sparks) {
    s.life -= dt;
    s.x += s.dx * dt;
    s.y += s.dy * dt;
    s.dy += dt * 480;
    f.globalAlpha = clamp(s.life * 2, 0, 1);
    f.strokeStyle = s.c;
    f.lineWidth = 2;
    f.beginPath();
    f.moveTo(s.x, s.y);
    f.lineTo(s.x - s.dx * 0.035, s.y - s.dy * 0.035);
    f.stroke();
  }
  f.globalAlpha = 1;
}
function handle(a, i) {
  if(["sound","add","gift","swap","equip","tint","mapSelect","level","pull","modes","journey","challenge","history","vault","banner"].includes(a)&&syncProgress())hud();
  switch (a) {
    case "sound":
      state.audio = !state.audio;
      save();
      break;
    case "zone":{
      layer.querySelector(".pan").dataset.zone=i;
      layer.querySelectorAll(".zones button").forEach((b,j)=>b.classList.toggle("active",i===j));
      break;
    }
    case "turn":turnRoom(i);break;
    case "zoom":zoom(i);break;
    case "feature":{
      const pos=screen.querySelector(".lineup").scrollLeft;feature=i;banner();
      screen.querySelector(".lineup").scrollLeft=pos;
      screen.querySelector(".chosen")?.focus({preventScroll:true});break;
    }
    case "find":feature=i;go("banner");break;
    case "journey":pathGate();break;
    case "gate":pathGate(i);break;
    case "challenge":if(i<=state.cleared&&i>=0&&i<5)location.assign("dau-may.html?ai="+i);break;
    case "mapSelect":if(!Number.isInteger(i)||i<0||i>=arenas.length)break;state.arena=i;save();layer.querySelectorAll(".mapPick button").forEach((b,j)=>b.classList.toggle("chosen",j===i));break;
    case "level":state.level=i;save();layer.querySelectorAll(".levels button").forEach((b,j)=>b.classList.toggle("chosen",j===i));break;
    case "retry":retryMatch();break;
    case "next":if(game?.over&&!game.complete)fight(game.i,game.duo,game.trial,game.score.slice(),game.chapter);break;
    case "modes":modes();break;
    case "duo":location.assign("dau-may.html?doi=1");break;
    case "pause":pause();break;
    case "fight": location.assign("dau-may.html"); break;
    case "home":
    case "banner":
    case "vault":
      go(a);
      break;
    case "gift":
      gift();
      break;
    case "add":claim();break;
    case "swap":
      if (state.shards >= 10) {
        state.shards -= 10;
        state.tickets += 5;
        save();
        if (view === "vault") vault();
        stopModal();
      }
      break;
    case "close":
      if (game?.over) go("home");
      else stopModal();
      break;
    case "rules":
      rules();
      break;
    case "history":
      history();
      break;
    case "pull":
      pull(i);
      break;
    case "preview":
      pull(0);
      break;
    case "skip":
      reveal();
      break;
    case "summary":
      reveal(true);
      break;
    case "inspect":
      pick = i;
      if(view==="vault"&&!layer.innerHTML){vault();screen.querySelector(".chosen")?.focus({preventScroll:true})}
      else go("vault");
      break;
    case "tint":
      state.skin = i;
      save();
      dress();
      break;
    case "equip":
      if (state.count[i]) {
        state.equipped = i;
        save();
        vault();
      }
      break;
    case "again":
      stopModal();fight(game.i,game.duo,game.trial,[0,0],game.chapter);break;
    case "trial":
      stopModal();
      location.assign("dau-may.html?thu="+i);
      break;
    case "bladeHelp": {
      help(1);
      const item=layer.querySelectorAll(".guideitem")[i];
      if(item){item.classList.add("currentBlade");item.scrollIntoView({block:"nearest"});}
      break;
    }
    case "help":
      if(!game?.over)help(i||0);
      break;
    default:control(a,i);
  }
}
function pause(){
  if(!game){if(view==="fight")go("home");return}if(game.over)return;
  modal("Tạm dừng",'<div class="pausemenu">'+paint("close","Tiếp tục")+btn("again","Đấu lại","paint")+btn("help","Thông tin game","paint")+btn("home","Trang chính","paint")+'</div>');
}
document.addEventListener("pointerdown",e=>{
  const b=e.target.closest(".bar [data-act]");
  if(!b||layer.innerHTML||e.button!==0)return;
  e.preventDefault();click();handle(b.dataset.act,+b.dataset.i);
});
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-act]");
  if (b?.closest(".bar")&&e.detail!==0)return;
  if (!b || layer.innerHTML && !layer.contains(b)) return;
  click();
  handle(b.dataset.act, +b.dataset.i);
});
document.addEventListener("keydown", (e) => {
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.repeat){if(e.key==="Enter"||e.key===" ")e.preventDefault();return}
  if(e.key==="Tab"&&layer.firstElementChild){
    const focusables=[...layer.querySelectorAll("button:not(:disabled), a[href], [tabindex='0']")].filter(el=>el.getClientRects().length);
    const i=focusables.indexOf(document.activeElement);
    if(i<0||(e.shiftKey?i===0:i===focusables.length-1)){
      e.preventDefault();
      focusables[e.shiftKey?focusables.length-1:0]?.focus();
    }
    return;
  }
  if(!layer.innerHTML&&["ArrowLeft","ArrowRight"].includes(e.key)&&(view==="vault"||view==="banner")){
    e.preventDefault();const next=((view==="banner"?feature:pick)+(e.key==="ArrowRight"?1:7))%8;
    handle(view==="banner"?"feature":"inspect",next);screen.querySelector(".chosen")?.scrollIntoView({block:"nearest",inline:"nearest"});return;
  }
  if(e.key==="Enter"&&layer.querySelector(".nt-result")){e.preventDefault();handle(game.complete?"again":"next");return}
  if (e.key === "Escape") {
    if (layer.querySelector(".ritual")) reveal();
    else if (layer.innerHTML) handle("close");
    else if (view === "dress") go("vault");
    else if (game && !game.over) pause();
    else if (!game && view!=="home")go("home");
    return;
  }
  if (game && !layer.innerHTML) {
    let a = { KeyA: "back", KeyD: "go", KeyJ: "cut", KeyK: "guard", KeyL: "skill", Space: "back" }[e.code];
    let a2=game.duo&&({ArrowRight:"back",ArrowLeft:"go",ArrowUp:"cut",ArrowDown:"guard",Slash:"skill",Numpad0:"skill"})[e.code];
    if(a||a2){
      e.preventDefault();
      click();
      control(a||a2,a2?1:0);
    }
  }
});
function restoreLobby(){
  if(!syncProgress())return;
  hud();
  if(view==="banner")banner();
  if(view==="vault")vault();
  if(view==="journey"&&!layer.firstElementChild)pathGate();
  const name=layer.querySelector(".pane")?.getAttribute("aria-label");
  if(name==="Túi Linh Quả")gift();
  if(name==="Vào trận")modes();
  if(name==="Lịch sử")history();
}
window.addEventListener("pageshow",restoreLobby);
window.addEventListener("storage",e=>{
  if(e.key!==key&&e.key!==null)return;
  if(e.newValue===null&&!unsaved){Object.assign(state,normalizeProgress(readProgress()));hud();if(view==="vault")vault();if(view==="banner")banner();return}
  restoreLobby();
});
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden)restoreLobby();
  else if(!layer.innerHTML)pause();
});
function temporarySword(i){
  const c=document.createElement("canvas");c.width=200;c.height=420;
  const f=c.getContext("2d");f.fillStyle=catalog[i].col;f.fill(new Path2D("M100 0L114 50L111 308L158 292L145 324L107 330L107 416H93V330L55 324L42 292L89 308L86 50Z"));
  f.fillStyle="#081622";f.fillRect(93,330,14,77);f.fillStyle="#fff";f.fillRect(97,37,3,265);return c.toDataURL();
}
// One transparent orthographic plate per blade. Sample only the drawn sword.
// The tilt correction aligns the sword's hilt and tip with the rig's hand axis.
const readySwords=Promise.all(renders.map(async (url,i)=>{
 const im=new Image();im.src=url;
 try{
  await im.decode();
  const c=document.createElement("canvas");c.width=286;c.height=768;
  const f=c.getContext("2d");
  f.translate(143,616);f.rotate(-Math.PI/2-.118);f.scale(.391,.44);f.translate(-443,-245);
  f.beginPath();f.moveTo(0,0);f.lineTo(2100,0);f.lineTo(2100,500);f.lineTo(1300,379);f.lineTo(0,370);f.closePath();f.clip();
  f.drawImage(im,0,0);sprites[i]=c.toDataURL();
 }catch{ /* keep the local fallback when offline */ }
 const item=new Image();item.src=sprites[i];blades[i]=item;
 await item.decode();
})).then(()=>{ if(!layer.innerHTML&&view==="journey")pathGate(+screen.querySelector(".trailmap .active")?.dataset.i||0) });

function duelHUD() {
  const {duo, trial, score, round, i} = game;
  stage.style.setProperty("--flash",catalog[i].col);
  const portraits = [duo ? "Người 1" : skins[state.skin][0], duo ? "Người 2" : (trials[game.chapter]?.rival||"Ảnh Vệ")];
  const marks = side => trial ? "" : `<span class="nt-marks" aria-label="${score[side]} hiệp thắng">${[0,1].map(n=>`<i class="${score[side] > n ? "filled" : ""}"></i>`).join("")}</span>`;
  const badge = side => `<div class="nt-name nt-side${side}"><strong>${portraits[side]}<small style="color:${catalog[actors[side].i].col}">${catalog[actors[side].i].name}</small></strong>${marks(side)}</div>`;
  const actions = [
    ["back", "A", "→", "Né", '<path d="M10 6l-6 6 6 6M18 6l-6 6 6 6"/>'],
    ["go", "D", "←", "Tiến", '<path d="M4 12h15m-6-6 6 6-6 6"/>'],
    ["cut", "J", "↑", "Chém", '<path d="M7 14L18 3l3-.2-.2 3-11 11M4 12l8 8m-4-4-5 5"/>'],
    ["guard", "K", "↓", "Đỡ", '<path d="M12 2l8 4v6q-1 6-8 10-7-4-8-10V6Z M12 6v12"/>'],
    ["skill", "L", "/", "Tuyệt kỹ", '<path d="M12 2l3 7 6 3-6 3-3 7-3-7-6-3 6-3Z M19 3v4m-2-2h4"/>']
  ];
  const controls = side => {
    const buttons = actions.map(([action, key1, key2, label, path]) => {
      const content = '<kbd>'+(side ? key2 : key1)+'</kbd>'+svg(path)+'<span id="b'+action+(side ? "2" : "")+'">'+label+'</span><i></i>';
      return btn(action, content, 'nt-input', side);
    }).join("");
    return `<div class="bar nt-controls nt-side${side} ${side ? "second" : "first"}" role="group" aria-label="${portraits[side]}">${buttons}</div>`;
  };
  screen.innerHTML = `<div class="nt-head">${badge(0)}${badge(1)}</div>
    <div class="nt-round">${trial ? catalog[i].name : "Hiệp "+round}</div>
    ${controls(0)}${duo ? controls(1) : ""}`;
}

function showResult(won, complete, reward) {
  const {duo, trial, score, round} = game;
  const winner = duo ? (won ? "Người 1" : "Người 2") : won ? skins[state.skin][0] : (trials[game.chapter]?.rival||"Ảnh Vệ");
  const title = game.trial?"Thử chiêu":game.chapter===4&&complete&&won?"Phá đảo":duo || !complete ? winner+" thắng" : won ? "Chiến thắng" : "Thất bại";
  const tally = trial ? "" : `<div class="nt-tally" aria-label="${score[0]} trên ${score[1]}"><b class="nt-side0">${score[0]}</b><em>–</em><b class="nt-side1">${score[1]}</b></div>`;
  const actions = complete
    ? game.chapter>=0 ? (won&&game.chapter<4?paint("gate","Ải tiếp",game.chapter+1):paint("again","Đấu lại"))+btn("gate","Vượt ải","paint",game.chapter) : paint("again","Đấu lại")+btn("vault","Đổi kiếm","paint")
    : paint("next","Hiệp "+(round+1));
  layer.innerHTML = `<section class="nt-result" role="dialog" aria-modal="true" aria-labelledby="nt-outcome">
    <div class="nt-verdict nt-side${won ? 0 : 1}">
      <h2 id="nt-outcome">${title}</h2>${tally}
      ${reward > 0 ? '<span class="nt-payout">'+ticket+' +'+reward+'</span>' : ''}
    </div>
    <div class="nt-options">${actions}${btn("home","Trang chính","paint")}</div>
  </section>`;
}

const trials=[
 {name:arenas[0][1],rival:"Mộc An",blade:0,skin:2,level:0,arena:"dojo",bonus:15},
 {name:arenas[1][1],rival:"Phi Yến",blade:2,skin:5,level:0,arena:"bamboo",bonus:20},
 {name:arenas[2][1],rival:"Tử Vân",blade:5,skin:3,level:1,arena:"lake",bonus:25},
 {name:arenas[3][1],rival:"Hồng Liên",blade:3,skin:4,level:1,arena:"bell",bonus:30},
 {name:arenas[4][1],rival:"Bạch Long",blade:7,skin:1,level:2,arena:"veranda",bonus:50}
];
function pathGate(id){
 const n=clamp(id??state.cleared,0,Math.min(state.cleared,4)),chapter=trials[n],w=catalog[chapter.blade];
 go("journey");
 stage.dataset.map=chapter.arena;
 const seal=n<state.cleared?"✓":ticket+" "+chapter.bonus;
 screen.innerHTML=`<div class="road">
 <div class="trailmap">${trials.map((c,j)=>'<button data-act="gate" data-i="'+j+'" class="'+(j===n?'active ':'')+(j<state.cleared?'done':'')+'" '+(j>state.cleared?'disabled':'')+' aria-label="'+c.name+'"><span>'+(j<state.cleared&&n!==j?'✓':(j+1))+'</span></button>').join("")}</div>
 <h1>${chapter.name}</h1><div class="rivalName">${chapter.rival}</div>
 <div class="swordName">${pair(chapter.blade)}<span><b>${w.rank}</b>${w.name}</span></div>
 <div class="pairs">${paint("challenge","Khiêu chiến",n)}<span class="road-reward">${seal}</span></div>
 </div><div class="roadArt" aria-hidden="true"><i></i></div>`;
}
function chapterReward(id){
 if(id!==state.cleared)return 0;
 state.cleared++;state.tickets+=trials[id].bonus;
 state.wins++;save();return trials[id].bonus;
}
function wind(f,g,ts,w,h){
 if(reduce)return;
 const map=stage.dataset.map;
 drawArenaAir(f,map,ts,w,h);
 if(view==="fight")drawArenaWater(f,map,g,actors,sx,ground,w/span,w,h);
}

sprites=catalog.map((_,i)=>temporarySword(i));
resize();if(new URLSearchParams(location.search).has("vuot"))pathGate();else go("home");requestAnimationFrame(loop);
