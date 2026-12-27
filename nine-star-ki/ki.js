
(function(){
var TYPES={"1": {"name": "White Water", "el": "Water", "tag": "The adaptable listener", "line": "Number 1 is the quiet, deep thinker of the nine.", "url": "/nine-star-ki/1-white-water/"}, "2": {"name": "Black Earth", "el": "Soil", "tag": "The caretaker", "line": "Number 2 is the nurturer.", "url": "/nine-star-ki/2-black-earth/"}, "3": {"name": "Green Thunder", "el": "Wood", "tag": "The starter", "line": "Number 3 is the spark.", "url": "/nine-star-ki/3-green-thunder/"}, "4": {"name": "Green Wind", "el": "Wood", "tag": "The connector", "line": "Number 4 is the gentle wind that carries seeds and messages.", "url": "/nine-star-ki/4-green-wind/"}, "5": {"name": "Yellow Earth", "el": "Center", "tag": "The center of the circle", "line": "Number 5 sits at the center of the nine-number map.", "url": "/nine-star-ki/5-yellow-earth/"}, "6": {"name": "White Heaven", "el": "Metal", "tag": "The principled leader", "line": "Number 6 is heaven, the number of order, duty, and high standards.", "url": "/nine-star-ki/6-white-heaven/"}, "7": {"name": "Red Lake", "el": "Metal", "tag": "The joyful communicator", "line": "Number 7 is the lake: reflective on the surface, lively underneath.", "url": "/nine-star-ki/7-red-lake/"}, "8": {"name": "White Mountain", "el": "Earth", "tag": "The builder at the turning point", "line": "Number 8 is the mountain.", "url": "/nine-star-ki/8-white-mountain/"}, "9": {"name": "Purple Fire", "el": "Fire", "tag": "The visionary", "line": "Number 9 is fire: bright, visible, and inspiring.", "url": "/nine-star-ki/9-purple-fire/"}};
var STARS={"character": {"1": "Inside, you feel things quietly and deeply. You process by turning ideas over, usually alone, and your first instinct is to sense the mood of a room before you act.", "2": "Inside, you are caring and steady. Your instinct is to help, to finish what others leave undone, and to keep the peace.", "3": "Inside, you are quick and spirited. New ideas light you up, and your first instinct is to act now and sort out the details afterward.", "4": "Inside, you are sensitive to people and atmosphere. You want everyone to get along, and you often weigh many sides before settling on one.", "5": "Inside, you feel intensely and all in. You hold strong views about how things should go, and you rarely do anything halfway.", "6": "Inside, you hold high standards. You feel responsible, you want to do the right thing, and your instinct is to take charge when things drift.", "7": "Inside, you are warm, playful, and drawn to enjoyment. You want life to feel good, and you meet people with charm and humor.", "8": "Inside, you are steady and determined. You change your mind slowly, and when you do, it tends to be for good.", "9": "Inside, you are vivid and passionate. You feel moods strongly, see through pretense quickly, and want your life to mean something."}, "energetic": {"1": "Others see someone calm, reserved, and a little mysterious. You listen more than you talk, and you rarely force your way into a conversation.", "2": "Others see someone dependable and modest. You come across as helpful, patient, and easy to approach.", "3": "Others see someone lively, direct, and quick off the mark. You bring energy into a room and speak before you have polished the thought.", "4": "Others see someone friendly, adaptable, and good with words. You smooth over tension and keep conversations moving.", "5": "Others see someone with presence. You draw attention without trying, and people expect you to take the lead.", "6": "Others see someone capable and composed. You come across as authoritative, principled, and serious about doing things properly.", "7": "Others see someone charming, relaxed, and fun to be around. You make people laugh and make social moments easy.", "8": "Others see someone solid and unhurried. You look like the person who can be counted on in a crisis.", "9": "Others see someone bright and expressive. You stand out, and your opinions and style are easy to notice."}};
function digitSum(n){return String(n).split("").reduce(function(a,b){return a+ +b},0)}
function reduce(n){while(n>9){n=digitSum(n)}return n}
function kiNumber(y,m,d){
  var early=(m<2)||(m===2&&d<4);
  var eff=early?y-1:y;
  var s=reduce(digitSum(eff));
  var k=reduce(11-s);
  return {k:k,eff:eff,early:early,s:s};
}
function monthIndex(m,d){var v=m*100+d;
  if(v>=1207)return 10;if(v>=1107)return 9;if(v>=1008)return 8;if(v>=908)return 7;if(v>=808)return 6;if(v>=707)return 5;
  if(v>=606)return 4;if(v>=506)return 3;if(v>=405)return 2;if(v>=306)return 1;if(v>=204)return 0;if(v>=106)return 11;return 10}
function mod9(n){return ((n%9)+9)%9}
var CUTS=[[2,4],[3,6],[4,5],[5,6],[6,6],[7,7],[8,8],[9,8],[10,8],[11,7],[12,7],[1,6]];
var MLAB=["Feb 4","Mar 6","Apr 5","May 6","Jun 6","Jul 7","Aug 8","Sep 8","Oct 8","Nov 7","Dec 7","Jan 6"];
function kiStars(y,m,d){
  var r=kiNumber(y,m,d),p=r.k,idx=monthIndex(m,d);
  var start=(p===1||p===4||p===7)?8:((p===2||p===5||p===8)?2:5);
  var c=mod9(start-1-idx)+1,e=mod9(p-c+4)+1;
  var t=Date.UTC(y,m-1,d),near=CUTS.some(function(x){return Math.abs(t-Date.UTC(y,x[0]-1,x[1]))<=86400000});
  return {p:p,c:c,e:e,eff:r.eff,early:r.early,idx:idx,near:near};
}
if(typeof module!=="undefined"&&module.exports){module.exports={kiNumber:kiNumber,kiStars:kiStars};}
if(typeof document==="undefined")return;
function $(i){return document.getElementById(i)}
function ev(n,p){try{if(typeof window.gtag==="function")window.gtag("event",n,p||{})}catch(e){}}
var PRICES={standard:26,deep:35},NAMES={standard:"Nine Star Ki Personal Report",deep:"Nine Star Ki Deep Dive"};
function item(t){return [{item_id:"ki_"+t,item_name:NAMES[t],price:PRICES[t],quantity:1}]}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function unlocked(){try{return localStorage.getItem("ki_stars_unlocked")==="1"}catch(e){return false}}
function starsHtml(s){
  var P=TYPES[s.p],C=TYPES[s.c],E=TYPES[s.e];
  return '<section class="card stars" id="stars" aria-live="polite"><h2 class="nm">Your three stars: '+s.p+'.'+s.c+'.'+s.e+'</h2>'
   +'<dl class="facts"><dt>Year star</dt><dd>'+s.p+' '+esc(P.name)+' ('+esc(P.el)+')</dd><dt>Month star</dt><dd>'+s.c+' '+esc(C.name)+' ('+esc(C.el)+')</dd><dt>Behavior star</dt><dd>'+s.e+' '+esc(E.name)+' ('+esc(E.el)+')</dd></dl>'
   +'<h3>Month star: your inner life</h3><p>'+esc(STARS.character[s.c])+'</p>'
   +'<h3>Behavior star: how you come across</h3><p>'+esc(STARS.energetic[s.e])+'</p>'
   +'<p class="note">Your birthday falls in the solar month that starts about '+MLAB[s.idx]+'.'+(s.near?' It is within a day of a month change, so if you were born near the turn your month star could be the neighboring one.':'')+' The behavior star is a Western addition worked out from your year and month stars. Treat all three as a lens for reflection.</p>'
   +'<p><a class="btn" href="#report" id="starsCta">Get the full guide to all three stars</a></p></section>';
}
function gateHtml(){
  return '<section class="card unlock" id="unlock"><h2 class="nm">Two more stars are waiting</h2><p>Your year number is your core. The same birth date also gives a month star, which shows how you feel inside, and a behavior star, which shows how you come across. Enter your email to see both, free.</p>'
   +'<form class="sub" id="unlockForm" novalidate><input type="email" aria-label="Email address" placeholder="you@example.com" autocomplete="email" required><button class="btn" type="submit">Show my other two stars</button></form>'
   +'<p class="msg" id="unlockMsg" role="status"></p><p class="note">Free. We send the occasional reading and you can unsubscribe at any time.</p></section>';
}
function renderStars(y,m,d){
  var out=$("out"),s=kiStars(y,m,d);
  if(unlocked()){out.insertAdjacentHTML("beforeend",starsHtml(s));ev("ki_stars_view",{method:"returning"});return}
  out.insertAdjacentHTML("beforeend",gateHtml());
  ev("ki_stars_gate",{ki_number:s.p});
  var f=$("unlockForm");
  f.addEventListener("submit",function(e){
    e.preventDefault();
    var msg=$("unlockMsg"),btn=f.querySelector("button"),em=f.querySelector("input[type=email]").value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){msg.textContent="Enter a valid email address.";return}
    msg.textContent="One moment...";btn.disabled=true;
    fetch("/api/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:em})})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
    .then(function(x){
      if(x.ok){ev("generate_lead",{method:"ki_stars_unlock"});try{localStorage.setItem("ki_stars_unlocked","1")}catch(e2){}$("unlock").outerHTML=starsHtml(s);var sc=$("starsCta");if(sc)sc.addEventListener("click",function(){ev("select_promotion",{promotion_name:"ki_stars_deep_dive"})})}
      else{msg.textContent=(x.j&&x.j.error)||"Something went wrong. Try again.";btn.disabled=false}
    }).catch(function(){msg.textContent="Network error. Try again.";btn.disabled=false});
  });
}
var form=$("kiForm");
if(form){
  var MN=["January","February","March","April","May","June","July","August","September","October","November","December"];
  $("m").innerHTML=MN.map(function(n,i){return '<option value="'+(i+1)+'">'+n+'</option>'}).join("");
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var m=+$("m").value,d=+$("d").value,y=+$("y").value;
    var err=$("err");err.textContent="";
    if(!y||y<1900||y>2100){err.textContent="Enter a four digit year between 1900 and 2100.";return}
    if(!d||d<1||d>new Date(y,m,0).getDate()){err.textContent="Enter a valid day for that month.";return}
    var r=kiNumber(y,m,d),t=TYPES[r.k];
    ev("ki_calculate",{ki_number:r.k,ki_type:t.name,early_year:r.early?"yes":"no"});
    if($("rm")){$("rm").value=m;$("rd").value=d;$("ry").value=y;}
    var note=r.early?"Your birthday is before Feb 4, so the calculation uses "+r.eff+", the previous Ki year.":"Your birthday is on or after Feb 4, so the calculation uses "+r.eff+".";
    var how="11 minus "+r.s+(11-r.s>9?", reduced to "+r.k+".":", giving "+r.k+".");
    $("out").innerHTML='<section class="card res" aria-live="polite"><div class="big"><div class="num">'+r.k+'</div><div><h2 class="nm">'+esc(t.name)+'</h2><span class="chip">'+esc(t.el)+'</span></div></div><p>'+esc(t.tag)+'. '+esc(t.line)+'</p><p><a class="btn" href="'+esc(t.url)+'">Read the full '+esc(t.name)+' profile</a> <a class="btn" href="#report">Get my personal report</a></p><p class="note">'+esc(note)+' Year digits reduce to '+r.s+'. '+esc(how)+'</p><p class="note">The exact cutoff is the solar new year (Feb 3 to 5). This tool uses Feb 4.</p></section>';
    renderStars(y,m,d);
    $("out").scrollIntoView({behavior:"smooth",block:"start"});
  });
}
(function(){
  if(!/\/nine-star-ki\/thanks\/?$/.test(location.pathname))return;
  var q=new URLSearchParams(location.search),t=q.get("tier")==="deep"?"deep":"standard",sid=q.get("sid")||"";
  if(!/^cs_(test_|live_)?[A-Za-z0-9]{10,}$/.test(sid))return;
  var key="ki_purchase_"+sid;
  try{if(localStorage.getItem(key))return;localStorage.setItem(key,"1")}catch(e){}
  ev("purchase",{transaction_id:sid,currency:"USD",value:PRICES[t],items:item(t)});
})();
var rf=$("reportForm");
if(rf){
  var MN2=["January","February","March","April","May","June","July","August","September","October","November","December"];
  $("rm").innerHTML=MN2.map(function(n,i){return '<option value="'+(i+1)+'">'+n+'</option>'}).join("");
  var tb=$("tierBtn");
  Array.prototype.forEach.call(rf.querySelectorAll("input[name=tier]"),function(r){
    r.addEventListener("change",function(){ev("select_item",{item_list_name:"ki_reports",items:item(r.value==="deep"?"deep":"standard")});if(tb)tb.textContent=r.value==="deep"?"Get my Deep Dive, $35":"Get my report, $26"});
  });
  rf.addEventListener("submit",function(e){
    e.preventDefault();
    var msg=$("rmsg"),btn=rf.querySelector("button");
    var y=+$("ry").value,m=+$("rm").value,d=+$("rd").value,em=$("re").value.trim(),nm=$("rn").value.trim();
    if(!y||y<1900||y>2100){msg.textContent="Enter a four digit birth year.";return}
    if(!d||d<1||d>new Date(y,m,0).getDate()){msg.textContent="Enter a valid birth day.";return}
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){msg.textContent="Enter a valid email address.";return}
    msg.textContent="Starting secure checkout...";btn.disabled=true;
    var tr=rf.querySelector("input[name=tier]:checked"),tier=tr&&tr.value==="deep"?"deep":"standard";
    fetch("/api/ki-checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({year:y,month:m,day:d,email:em,name:nm,tier:tier})})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
    .then(function(x){if(x.ok&&x.j.url){ev("begin_checkout",{currency:"USD",value:PRICES[tier],items:item(tier),transport_type:"beacon"});setTimeout(function(){window.location.href=x.j.url},150)}else{msg.textContent=(x.j&&x.j.error)||"Something went wrong. Try again.";btn.disabled=false}})
    .catch(function(){msg.textContent="Network error. Try again.";btn.disabled=false});
  });
}
var forms=document.querySelectorAll("form.sub");
Array.prototype.forEach.call(forms,function(f){
  f.addEventListener("submit",function(e){
    e.preventDefault();
    var msg=f.querySelector(".msg"),em=f.querySelector("input[type=email]").value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){msg.textContent="Enter a valid email address.";return}
    msg.textContent="Sending...";
    fetch("/api/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:em})})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
    .then(function(x){msg.textContent=x.ok?"You are on the list. Check your inbox.":(x.j&&x.j.error)||"Something went wrong. Try again.";if(x.ok){ev("generate_lead",{method:"ki_newsletter"});f.reset()}})
    .catch(function(){msg.textContent="Network error. Try again."});
  });
});
})();
