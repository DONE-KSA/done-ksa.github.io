/* Kitchen countertop drawing (top view, to scale) — taken from the Makarem sales calculator (kitchen-plan.js),
   kitchen part only. plan = {shape:"straight"|"L"|"U"|"pieces", corner, sides:[cm], depth, edge, walls, wallH, cutouts:[{side,kind,from,w,d}]} */
(function(){
  var NAMES = {sink: "مجلى", gas: "غاز"};
  var SHAPES = {straight: "مستقيم", L: "حرف L", U: "حرف U", pieces: "قطع منفصلة"};
  var esc = function(s){ return String(s==null? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
  var n = function(v){ return Math.round(v*10)/10; };
  // A saved plan comes from the database: keep only well-formed stone fields (colours, numbers, a known photo path)
  // so nothing written into an order can end up as code inside the drawing.
  var HEX = /^#[0-9a-f]{6}$/i;
  function cleanStone(s){
    if(!s || typeof s!=="object" || !HEX.test(s.base)) return null;
    var num = function(v){ v = +v; return isFinite(v) && v > 0 ? v : 0; };
    var out = {base: s.base, vein: HEX.test(s.vein)? s.vein : "#8c8a86",
      tex: ["marble","stone","terrazzo","wood","plain"].indexOf(s.tex) >= 0 ? s.tex : "plain",
      gloss: s.gloss===true, name: String(s.name||"").slice(0, 60)};
    if(typeof s.img==="string" && /^\/img\/items\/[A-Za-z0-9.\-]+\.jpg$/.test(s.img)){
      out.img = s.img; out.code = String(s.code||"").replace(/[^A-Za-z0-9.\-]/g, "").slice(0, 40);
      out.iw = num(s.iw); out.ih = num(s.ih);
      out.tile = Array.isArray(s.tile) && s.tile.length===2 && num(s.tile[0]) && num(s.tile[1]) ? [num(s.tile[0]), num(s.tile[1])] : null;
    }
    return out;
  }
  function norm(p){
    var sides = Array.isArray(p.sides) && p.sides.length ? p.sides.map(Number) : [Number(p.length)||0];
    var shape = SHAPES[p.shape] ? p.shape : "straight";
    return {shape: shape, corner: p.corner==="right"? "right" : "left", sides: sides, depth: +p.depth||62, edge: +p.edge||5,
      walls: !!p.walls, wallH: p.wallH||60,
      cutouts: (p.cutouts||[]).map(function(c){ return {side: Math.max(0, Math.min(sides.length-1, +c.side||0)), kind: c.kind==="gas"? "gas" : "sink", from: +c.from||0, w: +c.w||0, d: +c.d||0}; }),
      stone: cleanStone(p.stone)};
  }
  // the item's own photo (img/items/<code>.jpg), laid on the top at the real slab size; colour from the description underneath
  function kitchenStoneFor(code, desc, slab){
    var im = window.ITEM_IMAGES && code && window.ITEM_IMAGES[code], st = kitchenStone(desc);
    if(!im) return st;
    st = st || {base: "#e9e3d9", tex: "plain", vein: "#8c8a86", gloss: false, name: ""};
    var t = (slab||[]).map(Number).filter(function(v){ return v > 0; }).sort(function(a,b){ return b-a; });
    return Object.assign({}, st, {img: "/img/items/" + code + ".jpg", code: code, iw: im[0], ih: im[1], tile: t.length===2? t : null});
  }
  /* Approximate stone look from the item description (colour words + marble / stone / wood words).
     Saved into the plan, so old orders keep the look they were quoted with. null = no colour word found. */
  function kitchenStone(desc){
    var d = " " + String(desc||"").toUpperCase().replace(/[\s\/\-\.,()]+/g, " ") + " ";
    var has = function(list){ return list.some(function(w){ return d.indexOf(" " + w + " ") >= 0; }); };
    var dark = has(["DARK","دارك","غامق"]), light = has(["LIGHT","لايت","فاتح"]);
    var c = null, name = "";
    if(has(["BLACK","NERO","NEGRO","بلاك","اسود","أسود","MARQUINA","ماركوينا"])){ c = "#2c2c2e"; name = "أسود"; }
    else if(has(["ANTHRACITE","GRAPHITE","GRAFITO","ASPHALT","فحمي","انثراسيت"])){ c = "#4b4d51"; name = "رمادي غامق"; }
    else if(has(["EMPERADOR","امبرادور","MOKA","COFFEE","كوفي","NOCE","NOGAL","BROWN","MARRON","براون","بروان","بني"])){ c = dark? "#5e4332" : light? "#a08068" : "#7a5a43"; name = "بني"; }
    else if(has(["BLUE","AZUL","بلو"])){ c = "#6f8aa6"; name = "أزرق"; }
    else if(has(["GREEN","جرين","اخضر","أخضر"])){ c = "#7f9278"; name = "أخضر"; }
    else if(has(["GREY","GRAY","GRIS","GRIGIO","GRY","SILVER","جري","رمادي","CEMENT","CEMENTO","CONCRETE","سمنتي","اسمنتي","سمنت","ASH","SMOKE","FUME","SLATE"])){ c = dark? "#6e6f72" : light? "#c9c9c6" : "#a4a4a2"; name = dark? "رمادي غامق" : light? "رمادي فاتح" : "رمادي"; }
    else if(has(["TAUPE","توب"])){ c = "#b3a493"; name = "توب"; }
    else if(has(["TRAVERTINO","TRAVERTINE","ترافرتينو","ترفرتينو"])){ c = "#d6c19d"; name = "ترافرتينو"; }
    else if(has(["IVORY","AVORIO","ايفوري","BONE","PERLA","PEARL","بيرل","بيرلا","برل","MARFIL","مارفيل","مارفل"])){ c = "#ece2cc"; name = "عاجي"; }
    else if(has(["BEIGE","BEIG","BIEGE","بيج","CREMA","CREAM","كريما","كريم","SAND","ARENA","ساند","MIEL","بوتشينو"])){ c = dark? "#c4ab88" : light? "#e6d9c2" : "#d9c6a6"; name = "بيج"; }
    else if(has(["WHITE","WHIT","BLANCO","BIANCO","وايت","ابيض","أبيض","بلانكو","STATUARIO","SATUARIO","استتواريو","ستتواريو","ستواريو","CALACATTA","كالكتا","كالكاتا","CARRARA","ICE","ألاسكا","الاسكا"])){ c = "#f4f3f0"; name = "أبيض"; }
    var wood = has(["WOOD","OAK","ROBLE","HAYA","خشبي","وود"]);
    if(!c && wood){ c = "#b58a5f"; name = "خشبي"; }
    if(!c) return null;
    var tex = wood? "wood" : has(["MARBLE","ماربل","رخامي","مارمو","MARMI","MARMO","STATUARIO","SATUARIO","استتواريو","ستتواريو","ستواريو","CALACATTA","كالكتا","كالكاتا","CARRARA","VENATO","MARQUINA","ماركوينا","EMPERADOR","امبرادور","بريشيا","BRECCIA","ONYX","ONICE","ONIX","أونكس","اونكس","اونيكس"])? "marble"
      : has(["TERRAZZO","تيرازو"])? "terrazzo" : has(["STONE","ستون","ستوني","حجري","حجر","CEMENT","CEMENTO","CONCRETE","سمنتي","اسمنتي","سمنت","PIETRA","ROCK","SLATE","TRAVERTINO","TRAVERTINE","ترافرتينو"])? "stone" : "plain";
    var gold = has(["GOLD","GOLDEN","ORO","جولد","جولدن"]);
    var darkBase = parseInt(c.slice(1,3),16) < 110;
    if(tex==="marble") name += " رخامي";
    else if(tex==="stone") name += " حجري";
    else if(tex==="terrazzo") name += " تيرازو";
    return {base: c, tex: tex, vein: gold? "#b8955a" : darkBase? "#e9e6df" : "#8c8a86",
      gloss: has(["POLISHED","PULIDO","GLOSSY","BRILLO","SHINY","LUC","LAP","LAPPATO","POL","PUL","لميع","جلوسي","مجلي"]), name: name + (gold? " ذهبي" : "")};
  }
  // <defs> pattern for the stone look (ids are unique per drawing: several drawings can share a page)
  var stoneSeq = 0;
  function stoneDefs(st, fs){
    var id = "kst" + (++stoneSeq) + Math.random().toString(36).slice(2,6), b = st.base, v = st.vein, body = "";
    if(st.tex==="marble") body = '<path d="M-10 30 C 25 10, 45 55, 80 35 S 120 20, 150 45" fill="none" stroke="'+v+'" stroke-width="1.1" opacity=".55"/>'
      + '<path d="M-10 95 C 20 80, 55 120, 95 90 S 130 100, 150 85" fill="none" stroke="'+v+'" stroke-width=".6" opacity=".45"/>'
      + '<path d="M40 35 C 50 60, 35 80, 55 100" fill="none" stroke="'+v+'" stroke-width=".45" opacity=".4"/>'
      + '<path d="M95 0 C 100 20, 115 30, 110 55" fill="none" stroke="'+v+'" stroke-width=".4" opacity=".35"/>';
    else if(st.tex==="stone") body = [[12,18],[40,9],[66,30],[101,14],[121,40],[20,62],[52,77],[88,58],[115,88],[30,110],[72,118],[104,126],[8,128]].map(function(q,i){
      return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+(0.7 + (i%3)*0.45)+'" fill="'+v+'" opacity=".28"/>'; }).join("");
    else if(st.tex==="terrazzo") body = [[14,20,"#8c8a86"],[45,12,"#c9a27a"],[70,40,"#6d6b68"],[105,22,"#b5b2ac"],[25,70,"#c9a27a"],[60,90,"#8c8a86"],[98,75,"#6d6b68"],[120,110,"#c9a27a"],[35,118,"#b5b2ac"],[80,128,"#8c8a86"]].map(function(q,i){
      return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+(1.4 + (i%3)*0.9)+'" fill="'+q[2]+'" opacity=".6"/>'; }).join("");
    else if(st.tex==="wood") body = [8,19,33,41,56,70,79,93,108,117,131].map(function(y,i){
      return '<path d="M0 '+y+' C 40 '+(y+2)+', 90 '+(y-2)+', 140 '+y+'" fill="none" stroke="#7d5a3a" stroke-width="'+(0.4 + (i%2)*0.3)+'" opacity=".4"/>'; }).join("");
    if(st.img && /^\/img\/items\/[A-Za-z0-9.\-]+\.jpg$/.test(st.img)){
      // one photo = one slab (long side along the top); without a slab size, keep the photo's proportions at 120 cm
      var tw = st.tile? st.tile[0] : 120, th = st.tile? st.tile[1] : 120*(st.ih||1)/(st.iw||1);
      var href = (typeof location!=="undefined" && /^https?:/.test(location.protocol)? location.origin : "") + st.img;
      var rot = st.tile && (st.ih||0) > (st.iw||0);   // portrait photo of a landscape slab: turn it
      var pic = rot? '<image href="'+href+'" x="0" y="'+n(-tw)+'" width="'+n(th)+'" height="'+n(tw)+'" preserveAspectRatio="xMidYMid slice" transform="rotate(90)"/>'
        : '<image href="'+href+'" width="'+n(tw)+'" height="'+n(th)+'" preserveAspectRatio="xMidYMid slice"/>';
      return {id: id, gloss: "", defs: '<defs><pattern id="'+id+'" patternUnits="userSpaceOnUse" width="'+n(tw)+'" height="'+n(th)+'"><rect width="'+n(tw)+'" height="'+n(th)+'" fill="'+b+'"/>'+pic+'</pattern></defs>'};
    }
    var gloss = st.gloss? '<linearGradient id="'+id+'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".45" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity=".0"/></linearGradient>' : "";
    return {id: id, gloss: st.gloss? id+"g" : "", defs: '<defs><pattern id="'+id+'" patternUnits="userSpaceOnUse" width="140" height="140"><rect width="140" height="140" fill="'+b+'"/>'+body+'</pattern>'+gloss+'</defs>'};
  }
  // names of the sides, in the order of plan.sides
  function sideNames(p){
    p = norm(p);
    if(p.shape==="L") return p.corner==="right"? ["الضلع الخلفي","الضلع اليمين"] : ["الضلع الخلفي","الضلع اليسار"];
    if(p.shape==="U") return ["الضلع اليسار","الضلع الخلفي","الضلع اليمين"];
    if(p.shape==="pieces") return p.sides.map(function(_,i){ return "قطعة " + (i+1); });
    return ["السطح"];
  }
  // where each side sits: origin, direction along its length, and the inward direction (away from the wall)
  function layout(p){
    var D = p.depth, s = p.sides, out = [];
    if(p.shape==="U"){
      out.push({o:[0,0], d:[0,1], i:[1,0], len:s[0]});
      out.push({o:[0,0], d:[1,0], i:[0,1], len:s[1]});
      out.push({o:[s[1],0], d:[0,1], i:[-1,0], len:s[2]});
    } else if(p.shape==="L"){
      out.push({o:[0,0], d:[1,0], i:[0,1], len:s[0]});
      out.push(p.corner==="right"? {o:[s[0],0], d:[0,1], i:[-1,0], len:s[1]} : {o:[0,0], d:[0,1], i:[1,0], len:s[1]});
    } else if(p.shape==="pieces"){
      var x = 0, gap = Math.max(40, D*0.8);
      s.forEach(function(len){ out.push({o:[x,0], d:[1,0], i:[0,1], len:len}); x += len + gap; });
    } else out.push({o:[0,0], d:[1,0], i:[0,1], len:s[0]});
    return out;
  }
  function kitchenPlanIssues(p){
    p = norm(p); var out = [], names = sideNames(p);
    p.sides.forEach(function(len, i){ if(!(len > 0)) out.push("اكتب طول " + names[i] + "."); else if(len < p.depth) out.push("طول " + names[i] + " أقصر من عمق السطح."); });
    p.sides.forEach(function(len, si){
      var list = p.cutouts.filter(function(c){ return c.side===si; }).sort(function(a,b){ return a.from-b.from; });
      list.forEach(function(c){
        var nm = NAMES[c.kind]||"فتحة";
        if(!(c.w>0)) out.push("اكتب " + (c.kind==="gas"? "طول" : "عرض") + " فتحة ال" + nm + ".");
        else if(c.kind==="gas" && !(c.d>0)) out.push("اكتب عرض فتحة الغاز.");
        else if(c.kind==="gas" && c.d > p.depth - 6) out.push("عرض فتحة الغاز (" + c.d + " سم) كبير على عمق السطح " + p.depth + " سم.");
        else if(c.from<0 || c.from + c.w > len) out.push("فتحة ال" + nm + " طالعة برا " + names[si] + " (" + len + " سم).");
        // on an L/U the corner square belongs to both sides: a cutout there would cross the other side
        else if((p.shape==="L" || p.shape==="U") && cornerHit(p, si, c)) out.push("فتحة ال" + nm + " داخلة بالزاوية، بعّدها عن الزاوية.");
      });
      for(var i=1;i<list.length;i++) if(list[i].from < list[i-1].from + list[i-1].w) out.push("في فتحتين فوق بعض على " + names[si] + ".");
    });
    return out;
  }
  function cornerHit(p, si, c){
    var D = p.depth, len = p.sides[si], a = c.from, b = c.from + c.w;
    var corners = [];   // [start,end] ranges of this side that are a shared corner square
    if(p.shape==="U"){ if(si===0 || si===2) corners.push([0, D]); if(si===1){ corners.push([0, D]); corners.push([len - D, len]); } }
    if(p.shape==="L"){ if(si===1) corners.push([0, D]); if(si===0) corners.push(p.corner==="right"? [len - D, len] : [0, D]); }
    return corners.some(function(r){ return a < r[1] && b > r[0]; });
  }
  function kitchenPlanSvg(p0){
    var p = norm(p0), D = p.depth, E = p.edge, names = sideNames(p), sides = layout(p);
    var total = p.sides.reduce(function(a,b){ return a+(b||0); }, 0);
    var span = Math.max.apply(null, sides.map(function(s){ return Math.max(s.o[0] + s.d[0]*s.len, s.o[1] + s.d[1]*s.len, 100); }));
    var fs = Math.max(8, Math.min(22, span/18, D/3.6)), wallT = p.walls? Math.max(4, fs*0.6) : 0;
    var g = [], minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    var ext = function(x,y,r){ r = r||0; minX = Math.min(minX, x-r); maxX = Math.max(maxX, x+r); minY = Math.min(minY, y-r); maxY = Math.max(maxY, y+r); };
    var lineW = n(fs/14);
    // side-local (u along the side, v from the wall inward) -> page coordinates
    var at = function(s,u,v){ return [s.o[0] + s.d[0]*u + s.i[0]*v, s.o[1] + s.d[1]*u + s.i[1]*v]; };
    var rect = function(s,u1,u2,v1,v2,attrs){
      var a = at(s,u1,v1), b = at(s,u2,v2), x = Math.min(a[0],b[0]), y = Math.min(a[1],b[1]), w = Math.abs(b[0]-a[0]), h = Math.abs(b[1]-a[1]);
      ext(x,y); ext(x+w,y+h);
      g.push('<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" '+attrs+'/>');
    };
    var seg = function(a,b,attrs){ ext(a[0],a[1]); ext(b[0],b[1]); g.push('<line x1="'+n(a[0])+'" y1="'+n(a[1])+'" x2="'+n(b[0])+'" y2="'+n(b[1])+'" '+(attrs||'stroke="#7a6a5a" stroke-width="'+lineW+'"')+'/>'); };
    var label = function(s,u,v,txt,attrs,size,upright){
      var pt = at(s,u,v), vert = s.d[0]===0 && !upright, sz = size||fs, half = String(txt).length*sz*0.3;
      ext(pt[0], pt[1], vert? 0 : 0); if(vert){ ext(pt[0], pt[1]-half); ext(pt[0], pt[1]+half); ext(pt[0]-sz, pt[1]); ext(pt[0]+sz, pt[1]); }
      else { ext(pt[0]-half, pt[1]); ext(pt[0]+half, pt[1]); ext(pt[0], pt[1]-sz); }
      g.push('<text x="'+n(pt[0])+'" y="'+n(pt[1])+'" font-size="'+n(sz)+'" text-anchor="middle" dominant-baseline="middle" '+(attrs||'fill="#4a3b2e"')+(vert? ' transform="rotate(-90 '+n(pt[0])+' '+n(pt[1])+')"' : '')+'>'+esc(txt)+'</text>');
    };
    // dimension along a side, at distance v (negative = behind the wall)
    var dim = function(s,u1,u2,v,txt){
      if(u2-u1 < 0.5) return;
      seg(at(s,u1,v), at(s,u2,v)); seg(at(s,u1,v-fs*0.35), at(s,u1,v+fs*0.35)); seg(at(s,u2,v-fs*0.35), at(s,u2,v+fs*0.35));
      var small = (u2-u1) < String(txt).length*fs*0.6;
      label(s, (u1+u2)/2, small? v - fs*0.9 : v - fs*0.65, txt, null, small? fs*0.75 : fs);
    };
    // 1) stone
    var st = p.stone ? stoneDefs(p.stone, fs) : null, darkStone = st && parseInt(p.stone.base.slice(1,3),16) < 110;
    if(st) g.push(st.defs);
    sides.forEach(function(s){
      rect(s, 0, s.len, 0, D, 'fill="'+(st? "url(#"+st.id+")" : "#efe7dc")+'" stroke="#6d2023" stroke-width="'+n(fs/7)+'"');
      if(st && st.gloss) rect(s, 0, s.len, 0, D, 'fill="url(#'+st.gloss+')"');
    });
    // 2) walls and front edge
    sides.forEach(function(s){
      if(p.walls) rect(s, 0, s.len, -wallT, 0, 'fill="#b49f80"');
      seg(at(s,0,D-Math.min(E,D/6)), at(s,s.len,D-Math.min(E,D/6)), 'stroke="'+(darkStone? "#f0dccd" : "#6d2023")+'" stroke-width="'+lineW+'" stroke-dasharray="'+n(fs/2)+' '+n(fs/3)+'"');
    });
    // 3) cutouts
    p.cutouts.forEach(function(c){
      var s = sides[c.side]; if(!s || !(c.w>0)) return;
      var gas = c.kind==="gas" && c.d>0, cd = gas? Math.min(c.d, D - 4) : Math.min(D*0.7, c.kind==="gas"? 48 : 45), v1 = (D - cd)/2 - Math.min(E, D/6)/2;
      rect(s, c.from, c.from + c.w, v1, v1 + cd, 'rx="'+n(fs/3)+'" fill="#fff" stroke="#6d2023" stroke-width="'+n(fs/10)+'" stroke-dasharray="'+n(fs/2)+' '+n(fs/4)+'"');
      // name + size stay upright and inside the cutout, sized to fit it (bigger cutout = bigger text)
      var vert = s.d[0]===0, wide = vert? cd : c.w, tall = vert? c.w : cd;
      var sizeTxt = gas? c.w + "‎×‎" + c.d : c.w + " سم", chars = Math.max(3, String(sizeTxt).length);
      var sz = Math.max(3, Math.min(fs*1.1, wide*0.86/(chars*0.56), tall*0.8/2.3));
      var cu = c.from + c.w/2, cv = v1 + cd/2, off = function(k){ return vert? [cu + k*sz, cv] : [cu, cv + k*sz]; };
      var a1 = off(-0.6), a2 = off(0.62);
      label(s, a1[0], a1[1], NAMES[c.kind]||"فتحة", 'fill="#6d2023" font-weight="700"', sz, true);
      label(s, a2[0], a2[1], sizeTxt, 'fill="#6d2023"' + (gas? ' direction="ltr"' : ''), sz*0.95, true);
    });
    // 4) dimensions behind each side: the cutout chain, then the side's full length with its name
    sides.forEach(function(s, si){
      var base = -wallT - fs*1.4, cuts = p.cutouts.filter(function(c){ return c.side===si && c.w>0; }).sort(function(a,b){ return a.from-b.from; });
      var x = 0;
      cuts.forEach(function(c){ dim(s, x, c.from, base, n(c.from - x)); x = Math.max(x, c.from + c.w); });
      if(cuts.length) dim(s, x, s.len, base, n(s.len - x));
      dim(s, 0, s.len, base - (cuts.length? fs*2.2 : 0), (sides.length>1? names[si] + " " : "الطول ") + n(s.len) + " سم");
      if(p.walls) label(s, s.len/2, -wallT/2, "جدار " + p.wallH, 'fill="#fff" font-weight="700"', Math.min(fs*0.7, wallT*1.1));
    });
    // 5) footer: shape, depth, total
    var foot = "↓ الأمام · " + SHAPES[p.shape] + " · العمق " + D + " + حافة " + E + (p.walls? " · جدار " + p.wallH : "") + " · المجموع " + n(total) + " سم طولي" + (p.stone && p.stone.img? " · صورة الصنف " + p.stone.code : p.stone && p.stone.name? " · اللون: " + p.stone.name + " (تقريبي)" : "");
    var fy = maxY + fs*1.6, fx = (minX + maxX)/2;
    g.push('<text x="'+n(fx)+'" y="'+n(fy)+'" font-size="'+n(fs*0.8)+'" text-anchor="middle" fill="#8a7b6c">'+esc(foot)+'</text>');
    var fw = foot.length*fs*0.8*0.5; ext(fx - fw/2, fy); ext(fx + fw/2, fy + fs*0.4);
    var pad = fs*0.8, vx = minX - pad, vy = minY - pad, vw = maxX - minX + pad*2, vh = maxY - minY + pad*2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+n(vx)+' '+n(vy)+' '+n(vw)+' '+n(vh)+'" font-family="Tajawal,Tahoma,Arial,sans-serif" role="img" aria-label="رسم سطح المطبخ" style="width:100%;height:auto;display:block;max-height:520px">'
      + g.join("") + '</svg>';
  }
  function kitchenPlanText(p0){
    var p = norm(p0), names = sideNames(p), total = p.sides.reduce(function(a,b){ return a+(b||0); }, 0);
    var head = "رسم السطح (" + SHAPES[p.shape] + (p.shape==="L"? "، الزاوية " + (p.corner==="right"? "يمين" : "يسار") : "") + "): العمق " + p.depth + " سم + حافة " + p.edge + " سم" + (p.walls? "، جدار " + p.wallH + " سم" : "");
    var parts = [head];
    p.sides.forEach(function(len, si){
      parts.push(names[si] + ": " + n(len) + " سم");
      p.cutouts.filter(function(c){ return c.side===si && c.w>0; }).sort(function(a,b){ return a.from-b.from; }).forEach(function(c){
        var ref = (p.shape==="L" && si===1) || (p.shape==="U" && si!==1) ? "من الجدار الخلفي" : "من اليسار";
        parts.push("   فتحة " + (NAMES[c.kind]||"") + ": تبعد " + n(c.from) + " سم " + ref + (c.kind==="gas" && c.d>0? "، طولها " + n(c.w) + " سم وعرضها " + n(c.d) + " سم" : "، عرضها " + n(c.w) + " سم"));
      });
    });
    if(p.sides.length > 1) parts.push("المجموع: " + n(total) + " سم طولي");
    return parts.join("\n");
  }
  window.kitchenPlanSvg = kitchenPlanSvg;
  window.kitchenPlanText = kitchenPlanText;
  window.kitchenPlanIssues = kitchenPlanIssues;
  window.kitchenPlanSideNames = sideNames;
  window.KITCHEN_SHAPES = SHAPES;
})();
