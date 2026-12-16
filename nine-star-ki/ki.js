
(function(){
var TYPES={"1": {"name": "White Water", "el": "Water", "tag": "The adaptable listener", "line": "Number 1 is the quiet, deep thinker of the nine.", "url": "/nine-star-ki/1-white-water/"}, "2": {"name": "Black Earth", "el": "Soil", "tag": "The caretaker", "line": "Number 2 is the nurturer.", "url": "/nine-star-ki/2-black-earth/"}, "3": {"name": "Green Thunder", "el": "Wood", "tag": "The starter", "line": "Number 3 is the spark.", "url": "/nine-star-ki/3-green-thunder/"}, "4": {"name": "Green Wind", "el": "Wood", "tag": "The connector", "line": "Number 4 is the gentle wind that carries seeds and messages.", "url": "/nine-star-ki/4-green-wind/"}, "5": {"name": "Yellow Earth", "el": "Center", "tag": "The center of the circle", "line": "Number 5 sits at the center of the nine-number map.", "url": "/nine-star-ki/5-yellow-earth/"}, "6": {"name": "White Heaven", "el": "Metal", "tag": "The principled leader", "line": "Number 6 is heaven, the number of order, duty, and high standards.", "url": "/nine-star-ki/6-white-heaven/"}, "7": {"name": "Red Lake", "el": "Metal", "tag": "The joyful communicator", "line": "Number 7 is the lake: reflective on the surface, lively underneath.", "url": "/nine-star-ki/7-red-lake/"}, "8": {"name": "White Mountain", "el": "Earth", "tag": "The builder at the turning point", "line": "Number 8 is the mountain.", "url": "/nine-star-ki/8-white-mountain/"}, "9": {"name": "Purple Fire", "el": "Fire", "tag": "The visionary", "line": "Number 9 is fire: bright, visible, and inspiring.", "url": "/nine-star-ki/9-purple-fire/"}};
function digitSum(n){return String(n).split("").reduce(function(a,b){return a+ +b},0)}
function reduce(n){while(n>9){n=digitSum(n)}return n}
function kiNumber(y,m,d){
  var early=(m<2)||(m===2&&d<4);
  var eff=early?y-1:y;
  var s=reduce(digitSum(eff));
  var k=reduce(11-s);
  return {k:k,eff:eff,early:early,s:s};
}
if(typeof module!=="undefined"&&module.exports){module.exports={kiNumber:kiNumber};}
if(typeof document==="undefined")return;
function $(i){return document.getElementById(i)}
function ev(n,p){try{if(typeof window.gtag==="function")window.gtag("event",n,p||{})}catch(e){}}
var PRICES={standard:26,deep:35},NAMES={standard:"Nine Star Ki Personal Report",deep:"Nine Star Ki Deep Dive"};
function item(t){return [{item_id:"ki_"+t,item_name:NAMES[t],price:PRICES[t],quantity:1}]}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var form=$("kiForm");
if(form){
  var MN=["January","February","March","April","May","June","July","August","September","October","November","December"];
  $("m").innerHTML=MN.map(function(n,i){return '<option value="'+(i+1)+'">'+n+'</option>'}).join("");
  form.addEventListener("submit",function(ev){
    ev.preventDefault();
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
  rf.addEventListener("submit",function(ev){
    ev.preventDefault();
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
  f.addEventListener("submit",function(ev){
    ev.preventDefault();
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
