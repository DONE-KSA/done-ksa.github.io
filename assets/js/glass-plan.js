/* DONE | تمّ — glass drawing (shower partition / shower doors top + front view, or a mirror), to scale.
   Taken from the Makarem sales calculator (kitchen-plan.js, glass part).
   plan = {kind:"glass", shape:"straight"|"L"|"U"|"flat", height, colour, acc, pieces:[{t:"fixed"|"hinged"|"sliding", w, side}]}
          or {kind:"glass", mirror:"rect"|"round", w, h}   (cm) */
(function(){
  var esc = function(s){ return String(s==null? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
  var n = function(v){ return Math.round(v*10)/10; };
  var GT = {fixed: "ثابت", hinged: "باب مفصلات", sliding: "باب سحاب"};
  var GSIDE = {front: "الواجهة", left: "الجنب اليسار", right: "الجنب اليمين"};
  var GSHAPE = {straight: "مستقيم بين جدارين", L: "زاوية L", U: "حرف U", flat: "لوح"};
  // "flat" = glass only (a partition panel or a door, no walls): front view only
  var glassKind = function(p){ var has = function(t){ return p.pieces.some(function(x){ return x.t===t; }); };
    return has("hinged")? "شاور أبواب مفصلات" : has("sliding")? "شاور أبواب سحاب" : "البارتشن"; };
  var GTINT = {"أسود": "#4a4f55", "أزرق": "#8dbbdc", "بني": "#a98f7f", "مغبش رش رمل": "#eef2f3", "ربيت": "#cfe6ee", "مع رسمة": "#e3f1f7"};
  function glassNorm(p){
    var num = function(v, lo, hi){ v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0; };
    if(p.mirror) return {kind: "glass", mirror: p.mirror==="round"? "round" : "rect", w: num(p.w, 0, 400), h: num(p.h, 0, 400)};
    return {kind: "glass", shape: GSHAPE.hasOwnProperty(p.shape)? p.shape : "straight", height: num(p.height, 0, 400) || 200,
      colour: String(p.colour||"").slice(0, 30), acc: ["فضي","أسود","ذهبي"].indexOf(p.acc) >= 0 ? p.acc : "",
      pieces: (Array.isArray(p.pieces)? p.pieces : []).slice(0, 16).map(function(x){
        return {t: GT.hasOwnProperty(x && x.t)? x.t : "fixed", w: num(x && x.w, 0, 400), side: GSIDE.hasOwnProperty(x && x.side)? x.side : "front"}; })};
  }
  function glassIssues(p0){
    var p = glassNorm(p0), out = [];
    if(p.mirror){ if(!(p.w > 0 && p.h > 0)) out.push("اكتب عرض وارتفاع المراية."); return out; }
    if(!p.pieces.length) out.push("ضيف قطعة للبارتشن.");
    p.pieces.forEach(function(x, i){
      if(!(x.w > 0)) out.push("اكتب عرض القطعة " + (i+1) + ".");
      else if(x.t==="fixed" && x.w > 100) out.push("القطعة " + (i+1) + ": الثابت أعرض من 100 سم، الأحسن تتقسم قطعتين.");
    });
    if(p.height < 200 || p.height > 300) out.push("الارتفاع بالجدول من 200 لـ 300 سم.");
    return out;
  }
  function glassSvg(p0){
    var p = glassNorm(p0), g = [], minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    var ext = function(x,y){ minX = Math.min(minX,x); maxX = Math.max(maxX,x); minY = Math.min(minY,y); maxY = Math.max(maxY,y); };
    var T = function(x,y,t,sz,a){ var half = String(t).length*sz*0.3; ext(x-half,y-sz*0.6); ext(x+half,y+sz*0.6);
      g.push('<text x="'+n(x)+'" y="'+n(y)+'" font-size="'+n(sz)+'" text-anchor="middle" dominant-baseline="middle" '+(a||'fill="#4a3b2e"')+'>'+esc(t)+'</text>'); };
    var L = function(x1,y1,x2,y2,a){ ext(x1,y1); ext(x2,y2); g.push('<line x1="'+n(x1)+'" y1="'+n(y1)+'" x2="'+n(x2)+'" y2="'+n(y2)+'" '+a+'/>'); };
    var R = function(x,y,w,h,a){ ext(x,y); ext(x+w,y+h); g.push('<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" '+a+'/>'); };
    var fin = function(){ var pad = 8; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+n(minX-pad)+' '+n(minY-pad)+' '+n(maxX-minX+pad*2)+' '+n(maxY-minY+pad*2)
      +'" font-family="Tajawal,Tahoma,Arial,sans-serif" role="img" aria-label="رسم الزجاج" style="width:100%;height:auto;display:block;max-height:560px">'+g.join("")+'</svg>'; };
    if(p.mirror){
      var W = p.w || 80, H = p.h || 100, fs = Math.max(6, Math.min(14, Math.max(W,H)/12)), st = 'fill="#e9eef1" stroke="#8c8a86" stroke-width="'+n(fs/8)+'"';
      if(p.mirror==="round"){ ext(0,0); ext(W,H); g.push('<ellipse cx="'+n(W/2)+'" cy="'+n(H/2)+'" rx="'+n(W/2)+'" ry="'+n(H/2)+'" '+st+'/>'); }
      else R(0, 0, W, H, st);
      g.push('<path d="M'+n(W*0.2)+' '+n(H*0.15)+' L'+n(W*0.35)+' '+n(H*0.05)+' M'+n(W*0.2)+' '+n(H*0.3)+' L'+n(W*0.5)+' '+n(H*0.08)+'" stroke="#fff" stroke-width="'+n(fs/5)+'"/>');
      var lw = 'stroke="#7a6a5a" stroke-width="'+n(fs/14)+'"';
      L(0, -fs*1.2, W, -fs*1.2, lw); T(W/2, -fs*1.9, "العرض " + n(W) + " سم", fs);
      L(W + fs*1.2, 0, W + fs*1.2, H, lw); T(W + fs*2.6, H/2, n(H), fs);
      T(W/2, H + fs*1.5, (p.mirror==="round"? "مراية دائري / بيضاوي" : "مراية مستطيل / مربع") + " · الارتفاع " + n(H) + " سم", fs*0.8, 'fill="#8a7b6c"');
      return fin();
    }
    var by = {front: [], left: [], right: []};
    p.pieces.forEach(function(x, i){ by[x.side].push({t: x.t, w: x.w || 0, i: i}); });
    if(p.shape==="straight"){ by.front = by.front.concat(by.left, by.right); by.left = []; by.right = []; }
    if(p.shape==="L" && by.left.length && by.right.length){ by.front = by.front.concat(by.left); by.left = []; }
    var sum = function(a){ return a.reduce(function(s,x){ return s + x.w; }, 0); };
    var F = sum(by.front) || 100, D = Math.max(sum(by.left), sum(by.right)) || 90;
    var fs = Math.max(7, Math.min(14, Math.max(F, D)/14)), wt = fs*0.9, glassW = n(fs*0.35);
    var wall = 'fill="#cbbda6"', flat = p.shape==="flat", fy = -fs*4.4, dimL = 'stroke="#7a6a5a" stroke-width="'+n(fs/14)+'"';
    if(!flat){
    // walls: always the back; a side wall where that side has no glass
    R(-wt, -wt, F + wt*2, wt, wall); T(F/2, -wt/2, "الجدار", Math.min(fs*0.75, wt*1.1), 'fill="#5a4630" font-weight="700"');
    if(!by.left.length) R(-wt, 0, wt, D, wall);
    if(!by.right.length) R(F, 0, wt, D, wall);
    if(p.shape==="straight"){ L(0, 0, F, 0, 'stroke="none"'); }
    var lbl = function(x){ return GT[x.t] + " " + n(x.w); };
    // a piece from A to B, outward normal o (outside the shower)
    var piece = function(x, ax, ay, bx, by2, ox, oy, lift){
      var dash = x.t==="fixed"? "" : ' stroke-dasharray="'+n(fs*0.6)+' '+n(fs*0.3)+'"';
      L(ax, ay, bx, by2, 'stroke="#3b8bb8" stroke-width="'+glassW+'" stroke-linecap="round"'+dash);
      if(x.t==="hinged" && x.w > 0){ var ex = ax + ox*x.w, ey = ay + oy*x.w, ux = (bx-ax)/x.w, uy = (by2-ay)/x.w, sweep = (ux*oy - uy*ox) > 0 ? 1 : 0;
        ext(ex, ey); g.push('<path d="M'+n(bx)+' '+n(by2)+' A'+n(x.w)+' '+n(x.w)+' 0 0 '+sweep+' '+n(ex)+' '+n(ey)+'" fill="none" stroke="#6d2023" stroke-width="'+n(fs/12)+'" stroke-dasharray="'+n(fs/3)+' '+n(fs/4)+'"/>');
        L(ax, ay, ex, ey, 'stroke="#6d2023" stroke-width="'+n(fs/12)+'" stroke-dasharray="'+n(fs/3)+' '+n(fs/4)+'"'); }
      if(x.t==="sliding"){ var ix = -ox*fs*0.45, iy = -oy*fs*0.45; L(ax+ix, ay+iy, bx+ix, by2+iy, 'stroke="#3b8bb8" stroke-width="'+n(glassW*0.6)+'" opacity=".7"'); }
      // side pieces: push the label out by half its own width so it never sits on the glass
      var half = ox ? lbl(x).length*fs*0.8*0.3 : 0;
      var mx = (ax+bx)/2 + ox*(fs*0.9 + half), my = (ay+by2)/2 + oy*fs*(1.3 + (lift||0));
      T(mx, my, lbl(x), fs*0.8, 'fill="#6d2023" font-weight="700"');
    };
    var x0 = 0; by.front.forEach(function(x, k){ x.k = k; piece(x, x0, D, x0 + x.w, D, 0, 1, x.k % 2 ? 1.1 : 0); x0 += x.w; });
    var y0 = D; by.left.forEach(function(x){ piece(x, 0, y0, 0, y0 - x.w, -1, 0); y0 -= x.w; });
    y0 = D; by.right.forEach(function(x){ piece(x, F, y0, F, y0 - x.w, 1, 0); y0 -= x.w; });
    var hasDoorFront = by.front.some(function(x){ return x.t==="hinged"; });
    fy = D + (hasDoorFront ? Math.max.apply(null, by.front.filter(function(x){ return x.t==="hinged"; }).map(function(x){ return x.w; })) : 0) + fs*(by.front.length > 1 ? 3.8 : 2.8);
    L(0, fy, F, fy, dimL); L(0, fy - fs*0.35, 0, fy + fs*0.35, dimL); L(F, fy - fs*0.35, F, fy + fs*0.35, dimL);
    T(F/2, fy + fs*0.9, "الواجهة " + n(sum(by.front)) + " سم", fs*0.9);
    T(F/2, fy + fs*2.3, "منظر من فوق · " + GSHAPE[p.shape] + " · القوس = فتحة الباب", fs*0.75, 'fill="#8a7b6c"');
    }
    // ---- front view, unfolded: left side, front, right side ----
    var H = p.height, row = by.left.slice().reverse().map(function(x){ return [x, "left"]; })
      .concat(by.front.map(function(x){ return [x, "front"]; }), by.right.map(function(x){ return [x, "right"]; }));
    var tint = GTINT[p.colour] || "#dcedf5", dark = p.colour==="أسود", vy = fy + fs*4.4, vx = 0, prev = "";
    row.forEach(function(r){ var x = r[0], w = x.w || 0;
      if(prev && prev !== r[1]) L(vx, vy - fs*0.6, vx, vy + H + fs*0.6, 'stroke="#6d2023" stroke-width="'+n(fs/10)+'" stroke-dasharray="'+n(fs/3)+' '+n(fs/4)+'"');
      prev = r[1];
      R(vx, vy, w, H, 'fill="'+tint+'" fill-opacity="'+(p.colour==="مغبش رش رمل"? 1 : .85)+'" stroke="#3b8bb8" stroke-width="'+n(fs/8)+'"'+(x.t==="fixed"? "" : ' stroke-dasharray="'+n(fs/2)+' '+n(fs/4)+'"'));
      if(x.t==="hinged"){ ext(vx + fs*0.9, vy + H*0.5); g.push('<rect x="'+n(vx + fs*0.6)+'" y="'+n(vy + H*0.42)+'" width="'+n(fs*0.5)+'" height="'+n(H*0.16)+'" rx="'+n(fs*0.2)+'" fill="#8d9399"/>'); }
      if(x.t==="sliding") T(vx + w/2, vy + H*0.62, "⟷", fs*1.4, 'fill="'+(dark? "#fff" : "#3b8bb8")+'"');
      T(vx + w/2, vy + H*0.42, GT[x.t], Math.min(fs*0.85, w/5), 'fill="'+(dark? "#fff" : "#6d2023")+'" font-weight="700"');
      T(vx + w/2, vy + H + fs*1.1, n(w), fs*0.85);
      if(!flat) T(vx + w/2, vy - fs*0.9, GSIDE[r[1]], fs*0.7, 'fill="#8a7b6c"');
      vx += w; });
    L(vx + fs*1.2, vy, vx + fs*1.2, vy + H, dimL); T(vx + fs*2.6, vy + H/2, n(H), fs*0.9);
    T(vx/2, vy + H + fs*2.6, (flat? "منظر من قدام" : "منظر من قدام (مفرود)") + " · الارتفاع " + n(H) + " سم" + (p.colour? " · زجاج " + p.colour + " 10 ملم" : "") + (p.acc? " · أكسسوارات " + p.acc : ""), fs*0.75, 'fill="#8a7b6c"');
    return fin();
  }
  function glassText(p0){
    var p = glassNorm(p0);
    if(p.mirror) return (p.mirror==="round"? "مراية دائري / بيضاوي " : "مراية مستطيل / مربع ") + n(p.w) + "×" + n(p.h) + " سم (عرض × ارتفاع)";
    var out = [(p.shape==="flat"? "رسم " + glassKind(p) + ": الارتفاع " : "رسم " + glassKind(p) + " (" + GSHAPE[p.shape] + "): الارتفاع ") + n(p.height) + " سم" + (p.colour? "، زجاج " + p.colour + " 10 ملم" : "") + (p.acc? "، أكسسوارات " + p.acc : "")];
    p.pieces.forEach(function(x, i){ out.push("   " + (i+1) + ". " + (p.shape==="straight" || p.shape==="flat"? "" : GSIDE[x.side] + ": ") + GT[x.t] + " " + n(x.w) + " سم"); });
    return out.join("\n");
  }
  window.glassPlanSvg = glassSvg;
  window.glassPlanText = glassText;
  window.glassPlanIssues = glassIssues;
})();
