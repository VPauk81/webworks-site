/*
  Эмблема WebWorks — «Глобус с орбитой».
  Ставится везде, где есть атрибут data-emblem (шапка, подвал, заставка),
  и в значок вкладки браузера.
*/
(() => {
  const DEFS = `
    <linearGradient id="em-gLT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8ff5c"/><stop offset="1" stop-color="#5cffc8"/></linearGradient>
    <linearGradient id="em-gRain" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8ff5c"/><stop offset=".35" stop-color="#5cffc8"/><stop offset=".7" stop-color="#7c5cff"/><stop offset="1" stop-color="#ff6bcb"/></linearGradient>
    <linearGradient id="em-gVio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2150"/><stop offset="1" stop-color="#110f22"/></linearGradient>
    <radialGradient id="em-gCore" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#3b2f7a"/><stop offset="1" stop-color="#0f0d1e"/></radialGradient>
    <radialGradient id="em-gGlobe" cx=".38" cy=".32" r=".78"><stop offset="0" stop-color="#5a46d6"/><stop offset=".55" stop-color="#241a63"/><stop offset="1" stop-color="#0c0a1f"/></radialGradient>
    <radialGradient id="em-gSheen" cx=".78" cy=".85" r=".6"><stop offset="0" stop-color="#ff6bcb" stop-opacity=".55"/><stop offset="1" stop-color="#ff6bcb" stop-opacity="0"/></radialGradient>
    <radialGradient id="em-gTeal" cx=".2" cy=".25" r=".5"><stop offset="0" stop-color="#5cffc8" stop-opacity=".35"/><stop offset="1" stop-color="#5cffc8" stop-opacity="0"/></radialGradient>
    <linearGradient id="em-gW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ffe4"/><stop offset=".45" stop-color="#b8ff5c"/><stop offset="1" stop-color="#5cffc8"/></linearGradient>
    <linearGradient id="em-gLand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8ff7a"/><stop offset=".5" stop-color="#5cffc8"/><stop offset="1" stop-color="#2fb98f"/></linearGradient>
    <radialGradient id="em-gShade" cx=".36" cy=".32" r=".72"><stop offset=".45" stop-color="#0c0a1f" stop-opacity="0"/><stop offset="1" stop-color="#0c0a1f" stop-opacity=".62"/></radialGradient>
    <linearGradient id="em-gVP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#ff6bcb"/></linearGradient>`;

  /* ---- вращающийся глобус с настоящими материками ---- */
  const R = 18.5, C = 32, NM = 12, D2R = Math.PI / 180;
  // упрощённые контуры материков: [долгота, широта] через запятую
  const LANDS = [
    // Африка
    "-17,21 -16,28 -10,30 -6,36 10,37 11,33 20,31 25,32 32,31 34,28 38,18 43,12 51,12 51,10 45,2 41,-2 40,-10 40,-16 35,-24 33,-29 28,-33 20,-35 18,-32 15,-27 12,-17 13,-10 12,-5 9,-1 9,4 5,5 -2,5 -8,4 -13,8 -17,14",
    "44,-13 50,-15 47,-25 44,-22",
    // Евразия
    "-9,37 -9,43 -2,44 -5,48 2,51 8,54 9,57 5,58 5,62 14,68 20,70 28,71 32,69 40,67 44,68 60,69 70,73 80,73 100,77 112,74 130,71 140,72 160,70 170,70 180,66 178,64 165,60 162,56 156,51 143,59 135,55 141,48 132,43 129,40 127,35 126,38 122,40 121,37 122,31 120,26 116,23 110,21 108,16 109,12 105,9 103,10 100,13 99,8 103,1 101,3 98,8 98,16 94,16 92,22 88,22 80,15 77,8 73,16 72,21 67,25 61,25 57,26 56,24 59,22 52,16 45,13 43,15 39,22 35,28 34,31 36,35 30,36 27,37 26,40 23,40 23,37 21,38 19,42 14,45 16,42 18,40 16,38 15,40 12,42 10,44 7,44 3,43 0,39 -2,37 -6,36",
    "-5,50 1,51 2,53 -2,56 -3,58 -6,58 -5,55 -3,54 -5,52",
    "-10,52 -6,52 -6,55 -8,55",
    "130,31 135,34 140,35 142,40 141,45 140,42 136,37 131,34",
    "109,1 117,7 119,1 116,-4 110,-3",
    "95,5 104,-2 106,-6 102,-4 98,1",
    "131,-1 141,-3 150,-10 141,-9 137,-5",
    // Австралия
    "114,-22 114,-34 118,-35 124,-33 132,-31 138,-35 141,-38 147,-39 150,-37 153,-31 153,-25 146,-19 142,-11 136,-12 136,-15 130,-12 126,-14 122,-18",
    // Северная Америка
    "-168,66 -162,70 -150,71 -140,70 -128,70 -115,68 -100,68 -95,72 -85,70 -80,63 -90,57 -82,52 -78,58 -72,62 -65,60 -60,55 -56,52 -60,47 -66,44 -70,42 -74,40 -76,35 -81,31 -80,25 -83,29 -89,30 -94,29 -97,26 -97,21 -94,18 -90,21 -87,21 -88,16 -83,15 -83,10 -79,9 -78,8 -80,7 -85,10 -88,13 -92,15 -96,16 -105,20 -106,23 -110,24 -112,29 -114,31 -117,32 -121,35 -124,40 -124,46 -125,49 -130,54 -135,58 -140,60 -148,60 -152,58 -158,57 -163,55 -165,62",
    // Гренландия
    "-73,78 -60,82 -30,83 -20,80 -20,72 -25,70 -40,65 -44,60 -50,62 -53,67 -55,72 -65,76",
    // Южная Америка
    "-77,8 -72,12 -63,11 -60,8 -52,5 -50,0 -44,-2 -35,-5 -35,-9 -39,-15 -41,-22 -48,-26 -49,-29 -53,-34 -58,-35 -57,-38 -62,-39 -65,-42 -65,-47 -68,-50 -69,-52 -68,-55 -72,-54 -75,-48 -74,-42 -73,-37 -71,-30 -70,-18 -76,-14 -81,-6 -80,-2 -80,1 -77,4",
    // Антарктида
    "-180,-70 -150,-75 -120,-72 -90,-72 -60,-64 -30,-72 0,-70 30,-69 60,-67 90,-66 120,-66 150,-69 180,-70 180,-90 -180,-90"
  ].map(str => str.split(" ").map(p => p.split(",").map(Number)));
  // ортографическая проекция с обрезкой по горизонту шара (видимая полусфера z > 0)
  const P2 = (x, y) => (C + R * x).toFixed(1) + " " + (C - R * y).toFixed(1);
  const TAU = Math.PI * 2, wrapA = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  // спрятанный участок ведём по краю шара туда же, куда «поворачивает» спрятанная часть контура
  const rimArc = (ex, en) => {
    const angs = [Math.atan2(ex.y, ex.x), ...ex.hid, Math.atan2(en.y, en.x)];
    let net = 0;
    for (let k = 1; k < angs.length; k++) net += wrapA(angs[k] - angs[k - 1]);
    const ccw = net > 0, sweepAng = Math.min(Math.abs(net), TAU - .001);
    return `A${R} ${R} 0 ${sweepAng > Math.PI ? 1 : 0} ${ccw ? 0 : 1} ` + P2(en.x, en.y);
  };
  const landD = (th) => {
    let d = "";
    for (const poly of LANDS) {
      const v = poly.map(([lo, la]) => {
        const r = lo * D2R + th, p = la * D2R;
        return [Math.cos(p) * Math.sin(r), Math.sin(p), Math.cos(p) * Math.cos(r)];
      });
      // Сазерленд–Ходжмен по плоскости z = 0; у точки выхода запоминаем углы спрятанных вершин
      const out = [], pre = [];
      let cur = null;
      for (let k = 0; k < v.length; k++) {
        const a = v[k], b = v[(k + 1) % v.length], ina = a[2] > 0, inb = b[2] > 0;
        if (ina !== inb) {
          const t = a[2] / (a[2] - b[2]);
          const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, n = Math.hypot(x, y) || 1;
          const pt = { x: x / n, y: y / n, exit: ina, hid: [] };
          out.push(pt);
          cur = ina ? pt : null;
        }
        if (inb) out.push({ x: b[0], y: b[1] });
        else if (Math.hypot(b[0], b[1]) > 1e-6) (cur ? cur.hid : pre).push(Math.atan2(b[1], b[0]));
      }
      if (out.length < 3) continue;
      if (cur) cur.hid.push(...pre);                    // спрятанные вершины в начале — продолжение последнего выхода
      let path = "";
      out.forEach((pt, k) => {
        const prev = out[(k - 1 + out.length) % out.length];
        if (!path) path = "M" + P2(pt.x, pt.y);
        else path += prev.exit ? rimArc(prev, pt) : "L" + P2(pt.x, pt.y);
      });
      const last = out[out.length - 1];
      if (last.exit) path += rimArc(last, out[0]);
      d += path + "Z";
    }
    return d || "M0 0";
  };
  const merD = (lon) => {
    const rx = Math.abs(R * Math.sin(lon)), sweep = Math.sin(lon) > 0 ? 1 : 0;
    return rx < .3 ? `M${C} ${C - R}V${C + R}` : `M${C} ${C - R}A${rx.toFixed(2)} ${R} 0 0 ${sweep} ${C} ${C + R}`;
  };
  const merOp = (lon) => { const v = Math.cos(lon); return v > 0 ? Math.min(1, v * 1.7).toFixed(2) : "0"; };
  const MERS = (th) => Array.from({ length: NM }, (_, i) => {
    const lon = th + i * Math.PI * 2 / NM;
    return `<path d="${merD(lon)}" opacity="${merOp(lon)}"/>`;
  }).join("");
  const build = (th) => EMBLEM_T.replace("%MER%", MERS(th)).replace("%LAND%", landD(th));

  const EMBLEM_T = `
      <g transform="translate(0 3.5) rotate(-24 32 32)">
        <path class="em-flow" d="M3 32 A29 6.5 0 0 1 61 32" fill="none" stroke="url(#em-gRain)" stroke-width="1.3" stroke-opacity=".55" stroke-dasharray="4.5 3" stroke-linecap="round"/>
      </g>
      <g transform="translate(0 3.5) rotate(24 32 32)">
        <path d="M3 32 A29 6.5 0 0 1 61 32" fill="none" stroke="url(#em-gVP)" stroke-width="1.6" stroke-opacity=".5"/>
        <g><circle r="2.3" fill="#ff6bcb"/><circle r="5" fill="#ff6bcb" opacity=".2"/>
          <animateMotion dur="8s" repeatCount="indefinite" path="M61 32 A29 6.5 0 1 0 3 32 A29 6.5 0 1 0 61 32"/>
          <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;.46;.54;.96;1" dur="8s" repeatCount="indefinite"/></g>
      </g>
      <circle cx="32" cy="32" r="18.5" fill="url(#em-gGlobe)"/>
      <circle cx="32" cy="32" r="18.5" fill="url(#em-gSheen)"/>
      <circle cx="32" cy="32" r="18.5" fill="url(#em-gTeal)"/>
      <path class="em-land" d="%LAND%" fill="url(#em-gLand)"/>
      <circle cx="32" cy="32" r="18.5" fill="url(#em-gShade)"/>
      <g fill="none" stroke="url(#em-gRain)" stroke-opacity=".32" stroke-width=".9">
        <g class="em-mer">%MER%</g>
        <path d="M13.5 32h37M16 23h32M16 41h32"/>
      </g>
      <ellipse cx="25.5" cy="22.5" rx="6.5" ry="3.6" fill="#fff" opacity=".14" transform="rotate(-32 25.5 22.5)"/>
      <circle cx="32" cy="32" r="18.5" fill="none" stroke="url(#em-gRain)" stroke-width="2.4"/>
      <path d="M23 26 26.6 38.5 32 29.5 37.4 38.5 41 26" fill="none" stroke="#0b0b10" stroke-opacity=".45" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M23 26 26.6 38.5 32 29.5 37.4 38.5 41 26" fill="none" stroke="url(#em-gW)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <g transform="translate(0 3.5) rotate(24 32 32)">
        <path d="M61 32 A29 6.5 0 0 1 3 32" fill="none" stroke="url(#em-gVP)" stroke-width="1.8"/>
        <g><circle r="2.3" fill="#ff6bcb"/><circle r="5" fill="#ff6bcb" opacity=".2"/>
          <animateMotion dur="8s" repeatCount="indefinite" path="M61 32 A29 6.5 0 1 0 3 32 A29 6.5 0 1 0 61 32"/>
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.46;.54;.96;1" dur="8s" repeatCount="indefinite"/></g>
      </g>
      <g transform="translate(0 3.5) rotate(-24 32 32)">
        <path class="em-flow" d="M61 32 A29 6.5 0 0 1 3 32" fill="none" stroke="url(#em-gRain)" stroke-width="1.5" stroke-dasharray="4.5 3" stroke-linecap="round"/>
        <g>
          <circle r="6" fill="#b8ff5c" opacity=".22"/><circle r="3" fill="#b8ff5c"/><circle r="1.2" fill="#fff"/>
          <animateMotion dur="6s" repeatCount="indefinite" path="M61 32 A29 6.5 0 1 1 3 32 A29 6.5 0 1 1 61 32"/>
          <animate attributeName="opacity" values="1;1;.12;.12;1" keyTimes="0;.46;.54;.96;1" dur="6s" repeatCount="indefinite"/>
        </g>
      </g>
      <g fill="#fff">
        <path class="em-pulse" d="M0 -3.2 .9 -.9 3.2 0 .9 .9 0 3.2 -.9 .9 -3.2 0 -.9 -.9Z" transform="translate(9 11) scale(.8)"/>
        <path class="em-pulse" style="animation-delay:-.6s" d="M0 -3.2 .9 -.9 3.2 0 .9 .9 0 3.2 -.9 .9 -3.2 0 -.9 -.9Z" transform="translate(56 9) scale(.6)" fill="#5cffc8"/>
        <path class="em-pulse" style="animation-delay:-1.2s" d="M0 -3.2 .9 -.9 3.2 0 .9 .9 0 3.2 -.9 .9 -3.2 0 -.9 -.9Z" transform="translate(55 55) scale(.7)" fill="#ff6bcb"/>
      </g>`;

  // общие градиенты — один раз на страницу
  const defsHost = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  defsHost.setAttribute("width", "0"); defsHost.setAttribute("height", "0");
  defsHost.setAttribute("aria-hidden", "true");
  defsHost.style.position = "absolute";
  defsHost.innerHTML = `<defs>${DEFS}</defs>`;
  document.body.prepend(defsHost);

  const TH0 = -18 * D2R;                     // старт: Европа и Африка смотрят на нас
  const hosts = [...document.querySelectorAll("[data-emblem]")];
  hosts.forEach(el => { el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${build(TH0)}</svg>`; });

  // вращение: ~30 кадров/с, оборот за 16 секунд; только видимые эмблемы
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    const parts = hosts.map(el => ({
      el, vis: true,
      land: el.querySelector(".em-land"),
      mer: [...el.querySelectorAll(".em-mer path")]
    }));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(ens => ens.forEach(en => {
        const p = parts.find(x => x.el === en.target); if (p) p.vis = en.isIntersecting;
      }));
      parts.forEach(p => io.observe(p.el));
    }
    let last = 0;
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (now - last < 33 || document.hidden) return;
      last = now;
      const th = TH0 + now / 16000 * Math.PI * 2;
      let ld = null;
      parts.forEach(p => {
        if (!p.vis || !p.land || !p.land.isConnected) return;
        p.land.setAttribute("d", ld || (ld = landD(th)));
        p.mer.forEach((m, i) => {
          const lon = th + i * Math.PI * 2 / NM, op = merOp(lon);
          if (op !== "0") m.setAttribute("d", merD(lon));
          m.setAttribute("opacity", op);
        });
      });
    };
    requestAnimationFrame(tick);
  }

  // значок вкладки браузера
  const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${DEFS}</defs>${build(TH0)}</svg>`;
  const link = document.getElementById("favicon");
  if (link) link.href = "data:image/svg+xml," + encodeURIComponent(fav.replace(/\s+/g, " "));

  // убираем следы пробного режима
  try { localStorage.removeItem("ww_emblem"); localStorage.removeItem("ww_emblem2"); } catch (e) {}
})();
