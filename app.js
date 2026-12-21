{
  const KEY = 'frostborn-ficha-v1';
  const K = ['F', 'S', 'M', 'V'];
  const TABS = ['Identidade', 'Raça', 'Atributos', 'Ofícios', 'Magia', 'Equipamento', 'Níveis', 'História'];
  let s = FBC.blank(), tab = 0, pdfBytes = null;

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const $ = id => document.getElementById(id);
  const money = n => (Math.round(n * 2) / 2).toString().replace('.', ',');

  function load(d) {
    if (d && d.s) { s = Object.assign(FBC.blank(), d.s); tab = d.tab | 0; return; }
    try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); s = Object.assign(FBC.blank(), o.s); tab = o.tab | 0; } } catch (e) { }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ s, tab })); } catch (e) { } }
  window.claude?.hot?.snapshot?.(() => ({ s, tab }));

  // ---------- Telas ----------
  const field = (k, label, ph, type) => `<label class="fld"><span>${label}</span><input id="f-${k}" data-k="${k}" type="${type || 'text'}" value="${esc(s[k])}" placeholder="${esc(ph || '')}"></label>`;
  const area = (k, label, ph) => `<label class="fld"><span>${label}</span><textarea id="f-${k}" data-k="${k}" rows="4" placeholder="${esc(ph || '')}">${esc(s[k])}</textarea></label>`;
  const pick = (on, act, v, title, desc, extra) => `<button class="opt${on ? ' on' : ''}" data-a="${act}" data-v="${esc(v)}"><b>${title}</b>${desc ? `<small>${desc}</small>` : ''}${extra || ''}</button>`;

  function vIdent() {
    let lv = ''; for (let i = 0; i <= 10; i++) lv += `<option value="${i}"${s.nivel == i ? ' selected' : ''}>Nível ${i}${i === 0 ? ' (início padrão)' : ''}</option>`;
    return `<h2>Quem é você no Inverno?</h2><p class="lead">Só o nome é importante agora. O resto pode ficar em branco.</p>
    <div class="grid2">${field('nome', 'Nome do personagem', 'Ex.: Brianna Ossofrio')}${field('jogador', 'Jogador')}
    ${field('idade', 'Idade')}${field('origem', 'Origem / vila')}${field('faccao', 'Facção', 'Ex.: Braseiros, Germinantes')}
    <label class="fld"><span>Nível inicial</span><select id="f-nivel" data-k="nivel" data-n="1">${lv}</select></label></div>
    ${field('aparencia', 'Aparência', 'Ex.: alta, cicatriz no queixo')}
    <p class="tip">Todo personagem começa no nível 0, a menos que o Mestre diga outra coisa. Cada sessão sobrevivida dá 1 Marca; 3 Marcas = 1 nível.</p>`;
  }

  function vRaca() {
    const r = FBC.race(s), c = FBC.compute(s);
    let h = `<h2>Raça</h2><p class="lead">Escolha o povo. Ele define seus atributos iniciais, uma Raiz (vantagem) e uma Maldição do Frio.</p><div class="opts">`;
    FB.RACAS.forEach(x => { h += pick(x.id === s.raca, 'raca', x.id, esc(x.n), esc(x.d)); });
    h += `</div>`;
    if (r.opts === 'livre') {
      const sel = (k, lbl) => `<label class="fld"><span>${lbl}</span><select id="f-${k}" data-k="${k}">${K.map(a => `<option value="${a}"${s[k] === a ? ' selected' : ''}>${FB.ATTR[a]}</option>`).join('')}</select></label>`;
      h += `<h3>Bônus de atributo</h3><div class="grid2">${sel('hMain', 'Atributo principal (+2)')}${sel('hSec', 'Atributo secundário (+1)')}</div>`;
    } else if (r.opts && r.opts.length > 1) {
      h += `<h3>Bônus de atributo</h3><div class="opts">` + r.opts.map((p, i) => pick((s.par | 0) === i, 'par', i, `+2 ${FB.ATTR[p[0]]}, +1 ${FB.ATTR[p[1]]}`)).join('') + `</div>`;
    } else if (r.opts) {
      h += `<p class="tip">Bônus fixo: +2 ${FB.ATTR[r.opts[0][0]]}, +1 ${FB.ATTR[r.opts[0][1]]}.</p>`;
    }
    if (r.raizes.length) {
      h += `<h3>Raiz (escolha uma)</h3><div class="opts">` + r.raizes.map((z, i) => pick((s.raiz | 0) === i, 'raiz', i, esc(z.n), esc(z.d))).join('') + `</div>`;
      if (c.raiz && c.raiz.sopro) h += `<div class="seg">${['Gelo', 'Fogo'].map(t => `<button class="${s.sopro === t ? 'on' : ''}" data-a="sopro" data-v="${t}">Sopro de ${t}</button>`).join('')}</div>`;
      h += `<div class="curse"><b>Maldição do Frio (obrigatória)</b><p>${esc(r.mald)}</p></div>`;
    }
    return h;
  }

  function vAttr() {
    const c = FBC.compute(s);
    const rows = K.map(k => {
      const p = s.pts[k] | 0, v = c.crea[k];
      const canUp = c.left > 0 && v < 4, canDn = v > -1 && (p > 0 || c.neg > -2);
      return `<div class="attr"><div><b>${FB.ATTR[k]}</b><small>${FB.ATTR_HINT[k]}</small></div>
      <div class="step"><button data-a="pt" data-v="${k}-" ${canDn ? '' : 'disabled'} aria-label="Diminuir ${FB.ATTR[k]}">−</button><output>${FBC.sg(v)}</output><button data-a="pt" data-v="${k}+" ${canUp ? '' : 'disabled'} aria-label="Aumentar ${FB.ATTR[k]}">+</button></div></div>`;
    }).join('');
    return `<h2>Atributos</h2><p class="lead">Você tem <b class="big">${c.left}</b> ponto(s) para distribuir.</p>
    <div class="attrs">${rows}</div>
    <p class="tip">Os valores já incluem a raça. Nenhum atributo começa acima de +4 ou abaixo de -1. Você pode tirar até 2 pontos de um atributo para usar em outro. Todo teste é 3D6 + atributo (+3 se um ofício ajudar).</p>
    <div class="row"><button class="ghost" data-a="auto">Distribuir para mim</button><button class="ghost" data-a="zero">Zerar pontos</button></div>`;
  }

  function ofSel(k, cats, label) {
    const groups = {};
    FB.OFICIOS.forEach(o => { if (cats.indexOf(o.cat) >= 0) (groups[o.cat] = groups[o.cat] || []).push(o); });
    let o = `<option value="">Escolha…</option>`;
    Object.keys(groups).forEach(g => { o += `<optgroup label="${g}">` + groups[g].map(x => `<option value="${esc(x.n)}"${s[k] === x.n ? ' selected' : ''}>${esc(x.n)}${x.m ? ` (+${x.m} moedas)` : ''}</option>`).join('') + `</optgroup>`; });
    if (k === 'ofL') o += `<option value="__outro"${s.ofL === '__outro' ? ' selected' : ''}>Outro (escrever)</option>`;
    const cur = s[k] && s[k] !== '__outro' ? FBC.find(FB.OFICIOS, s[k]) : null;
    return `<label class="fld"><span>${label}</span><select id="f-${k}" data-k="${k}">${o}</select></label>${cur ? `<p class="hint">${cur.n === 'Guerreiro' ? esc(cur.b) : '+3 para: ' + esc(cur.b)}${cur.m ? ` · +${cur.m} moedas` : ''}</p>` : ''}`;
  }

  function vOficios() {
    return `<h2>Ofícios</h2><p class="lead">Três profissões. Quando uma delas se aplica a um teste, você ganha +3. Os ofícios do livro básico também dão moedas iniciais.</p>
    ${ofSel('ofS', ['Sobrevivência'], '1. Ofício de Sobrevivência')}
    ${ofSel('ofM', ['Mão'], '2. Ofício de Mão')}
    ${ofSel('ofL', ['Sobrevivência', 'Mão', 'Social', 'Guerra', 'Mágico'], '3. Ofício livre (pode ser mágico)')}
    ${s.ofL === '__outro' ? field('ofLx', 'Nome do ofício', 'Combine com o Mestre') : ''}
    ${vGuer()}
    <p class="tip">Quer usar magia? Escolha um ofício <b>Mágico</b> no terceiro espaço: cada um abre um caminho de magia. Você não precisa de ofício de armas para lutar com elas. Não dá para somar 2 ofícios no mesmo teste.</p>
    <p class="tip"><b>Especialista:</b> ofício mágico + ofício mundano que combina (ex.: Curandeiro + Esfolador) dá +3 uma vez só, mas com um efeito mais forte, a critério do Mestre.</p>`;
  }

  function vGuer() {
    const c = FBC.compute(s);
    if (!c.guer) return '';
    const g = s.guer || {};
    let h = `<h3>Bônus do Guerreiro</h3><div class="seg">` + FB.GUERREIRO.map(o => `<button class="${g.t === o[0] ? 'on' : ''}" data-a="guer" data-v="${o[0]}">${o[1]}</button>`).join('') + `</div>`;
    if (g.t === 'rd') h += `<div class="seg">` + ['Leve', 'Média', 'Pesada'].map(t => `<button class="${g.v === t ? 'on' : ''}" data-a="guerv" data-v="${t}">Armadura ${t}</button>`).join('') + `</div><p class="hint">Vale quando você estiver usando armadura desse tipo.</p>`;
    if (g.t === 'fav') h += `<label class="fld"><span>Arma favorita</span><select id="f-guerv" data-guerv="1"><option value="">Escolha…</option>${FB.ARMAS.map(w => `<option${g.v === w.n ? ' selected' : ''}>${esc(w.n)}</option>`).join('')}</select></label>`;
    return h;
  }

  function vMagia() {
    const c = FBC.compute(s);
    if (!c.cam) {
      return `<h2>Magia</h2><p class="lead">Seu personagem não usa magia. Toda magia cobra um preço, e muitos povos temem quem a usa. Para virar conjurador, escolha um caminho:</p><div class="opts">` +
        Object.keys(FB.CAMINHOS).map(id => { const p = FB.CAMINHOS[id]; return pick(false, 'caminho', p.of, esc(p.n), `Ofício ${esc(p.of)} · conjura com ${FB.ATTR[p.a]} · custo: ${esc(p.custo)}`); }).join('') + `</div><p class="tip">Isso coloca o ofício mágico no seu terceiro espaço de ofício.</p>`;
    }
    const p = c.cam, chosen = c.magias.map(m => m[0]);
    let list = '';
    for (let ci = 1; ci <= 5; ci++) {
      const ms = p.mag.filter(m => m[1] === ci);
      const lock = ci > c.circ;
      list += `<h3>Círculo ${ci} · Dificuldade ${13 + ci}${lock ? ` <small class="lock">a partir do nível ${[0, 0, 3, 5, 7, 9][ci]}</small>` : ''}</h3><div class="spells${lock ? ' locked' : ''}">` +
        ms.map(m => { const on = chosen.indexOf(m[0]) >= 0, full = !on && chosen.length >= c.magLimit;
          return `<button class="spell${on ? ' on' : ''}" data-a="magia" data-v="${esc(m[0])}" ${lock || full ? 'disabled' : ''}><b>${esc(m[0])}</b><small>${esc(m[4])}</small><i>${esc(m[3])} · custo ${esc(m[2])}</i></button>`; }).join('') + `</div>`;
    }
    return `<h2>${esc(p.n)}</h2><p class="lead">Escolhidas <b class="big">${chosen.length}/${c.magLimit}</b> magias. Conjurar: 3D6 + ${FB.ATTR[p.a]} (${FBC.sg(c.fin[p.a])}) + 3 contra a Dificuldade.</p>
    <div class="curse"><b>Preço: ${esc(p.custo)}</b><p>${esc(p.regra)} Marca visível: ${esc(p.marca)}.</p></div>
    ${c.magLimit === 0 ? '<p class="tip">Com MENTE 0 ou menor você começa sem magias; aprende depois subindo de nível.</p>' : '<p class="tip">No início você conhece magias de Círculo 1 iguais à sua MENTE (máx. 3). Cada nível pode dar mais uma.</p>'}
    ${list}<p class="row"><button class="ghost" data-a="caminho" data-v="">Desistir da magia</button></p>`;
  }

  function vEquip() {
    const c = FBC.compute(s), r = c.race;
    let h = `<h2>Equipamento</h2><div class="purse"><span>Moedas</span><b class="${c.resto < 0 ? 'neg' : ''}">${money(c.resto)}</b><small>de ${c.moedas} · 1 moeda = 2 peles</small></div>`;
    h += `<h3>Armas <small>(máx. 6)</small></h3><div class="list">`;
    ['Leve', 'Média', 'Pesada', 'Distância'].forEach(g => {
      h += `<p class="grp">${g === 'Leve' ? 'Leves (SANGUE)' : g === 'Média' ? 'Médias (FERRO ou SANGUE)' : g === 'Pesada' ? 'Pesadas (FERRO, 2 mãos)' : 'À distância (SANGUE)'}</p>`;
      FB.ARMAS.filter(w => w.g === g).forEach(w => {
        const on = s.armas.indexOf(w.n) >= 0;
        const a = w.at === 'FS' ? (c.fin.F >= c.fin.S ? 'F' : 'S') : (w.at || 'S');
        const dano = w.at ? w.d + FBC.sg(c.fin[a]) : w.d;
        h += `<button class="line${on ? ' on' : ''}" data-a="arma" data-v="${esc(w.n)}" ${!on && s.armas.length >= 6 ? 'disabled' : ''}><span><b>${esc(w.n)}</b><small>Dano ${esc(dano)} · ${esc(w.p)}</small></span><em>${w.$ ? money(w.$) : 'grátis'}</em></button>`;
      });
    });
    h += `</div><h3>Armadura${c.armMult > 1 ? ` <small>(sob medida: custa ${c.armMult}x para ${esc(r.n)})</small>` : ''}</h3><div class="list">`;
    FB.ARMADURAS.forEach(a => {
      const on = s.armadura === a.n, bad = a.f > c.fin.F;
      h += `<button class="line${on ? ' on' : ''}" data-a="armadura" data-v="${esc(a.n)}"><span><b>${esc(a.n)}</b><small>${a.def || a.rd ? `${a.c} · Defesas +${a.def} · RD ${a.rd}` : 'Defesas e RD 0'}${a.nt ? ' · ' + esc(a.nt) : ''}${bad ? ` · <span class="neg">exige FERRO ${a.f}</span>` : ''}</small></span><em>${a.$ ? money(a.$ * c.armMult) : '—'}</em></button>`;
    });
    h += `</div><label class="chk"><input type="checkbox" id="f-roupa" data-k="roupa"${s.roupa ? ' checked' : ''}> <span><b>Traje de Couro/Lã</b> (roupa quente, ${money(c.armMult)} moeda). Sem ela, todo teste contra frio é com desvantagem.</span></label>`;
    h += `<h3>Escudo</h3><div class="list">`;
    FB.ESCUDOS.forEach(e => {
      const on = s.escudo === e.n;
      h += `<button class="line${on ? ' on' : ''}" data-a="escudo" data-v="${esc(e.n)}"><span><b>${esc(e.n)}</b><small>${e.def ? `Defesas +${e.def} · RD ${e.rd}` : 'Mãos livres'}${e.nt ? ' · ' + esc(e.nt) : ''}</small></span><em>${e.$ ? money(e.$) : '—'}</em></button>`;
    });
    h += `</div><h3>Itens</h3><p class="tip">Recomendado para sobreviver: mochila, pederneira, lenha, comida e tochas. Mochila: até ${c.mLim} tipos e ${c.mLim} unidades. Agora: ${c.mTipos} tipos, ${c.mUn} unidades.</p><div class="list">`;
    FB.ITENS.forEach(it => {
      const q = s.itens[it.n] | 0;
      h += `<div class="line item${q ? ' on' : ''}"><span><b>${esc(it.n)}</b><small>${esc(it.nt)} · ${money(it.$)} moeda(s)</small></span><div class="step sm"><button data-a="item" data-v="${esc(it.n)}|-" ${q ? '' : 'disabled'} aria-label="Remover ${esc(it.n)}">−</button><output>${q}</output><button data-a="item" data-v="${esc(it.n)}|+" aria-label="Adicionar ${esc(it.n)}">+</button></div></div>`;
    });
    return h + `</div>`;
  }

  function vNiveis() {
    const c = FBC.compute(s), r = c.race;
    if (!c.nivel) return `<h2>Níveis</h2><p class="lead">Seu personagem está no nível 0, o começo padrão. Não há nada para escolher aqui.</p>
      <p class="tip">Se o Mestre pediu um personagem mais experiente, mude o nível na aba Identidade. Cada nível dá +25 moedas iniciais e um benefício. A Vida sobe o valor de FERRO a cada nível.</p>`;
    let h = `<h2>Níveis 1 a ${c.nivel}</h2><p class="lead">Escolha um benefício por nível.</p>`;
    for (let L = 1; L <= c.nivel; L++) {
      const ch = s.lv[L - 1] || {}, opts = [];
      if (L % 2 === 0) opts.push(['attr', '+1 em atributo']);
      opts.push(['oficio', 'Novo ofício']);
      if (c.cam) opts.push(['magia', 'Nova magia']);
      if (r.id === 'meiogigante' && L >= 3) opts.push(['forma', 'Forma de Gigante']);
      h += `<div class="lvl"><b>Nível ${L}</b><div class="seg">` + opts.map(o => `<button class="${ch.t === o[0] ? 'on' : ''}" data-a="lvt" data-v="${L}|${o[0]}">${o[1]}</button>`).join('') + `</div>`;
      if (ch.t === 'attr') h += `<div class="seg">` + K.map(k => `<button class="${ch.v === k ? 'on' : ''}" data-a="lvv" data-v="${L}|${k}">${FB.ATTR[k]}</button>`).join('') + `</div>`;
      if (ch.t === 'oficio') h += `<select id="f-lv${L}" data-lv="${L}"><option value="">Qual ofício?</option>${FB.OFICIOS.filter(o => !o.cam).map(o => `<option${ch.v === o.n ? ' selected' : ''}>${esc(o.n)}</option>`).join('')}</select>`;
      const e = c.evo[L - 1]; h += `<small>Vida máxima: ${e ? e.vida : ''}</small></div>`;
    }
    return h + `<p class="tip">+1 em atributo só nos níveis pares. Máximo de 6 ofícios. Círculos de magia: 2 no nível 3, 3 no 5, 4 no 7, 5 no 9.</p>`;
  }

  function vHist() {
    return `<h2>História</h2><p class="lead">Opcional, mas ajuda o Mestre.</p>
    ${area('historia', 'História, personalidade, medos e objetivo', 'De onde veio, o que perdeu, o que quer')}
    ${area('relacoes', 'Dívidas, promessas, aliados e inimigos')}
    ${area('perdas', 'Memórias queimadas / perdas permanentes')}
    ${area('notas', 'Notas de sessão')}
    <button class="cta wide" data-a="pdf">Baixar ficha em PDF</button>`;
  }

  const VIEWS = [vIdent, vRaca, vAttr, vOficios, vMagia, vEquip, vNiveis, vHist];

  function render() {
    $('tabs').innerHTML = TABS.map((t, i) => `<button class="${i === tab ? 'on' : ''}" data-a="tab" data-v="${i}" ${i === tab ? 'aria-current="page"' : ''}><i>${i + 1}</i>${t}</button>`).join('');
    $('pane').innerHTML = VIEWS[tab]() + `<div class="nav">${tab ? `<button class="ghost" data-a="tab" data-v="${tab - 1}">← ${TABS[tab - 1]}</button>` : '<span></span>'}${tab < 7 ? `<button class="cta" data-a="tab" data-v="${tab + 1}">${TABS[tab + 1]} →</button>` : ''}</div>`;
    summary(); save();
    const on = $('tabs').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function summary() {
    const c = FBC.compute(s), r = c.race;
    const st = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
    $('sheet').innerHTML = `<p class="who">${esc(s.nome || 'Sem nome')}</p><p class="sub">${esc(r.id === 'nenhuma' ? 'Sobrevivente' : r.n)} · nível ${c.nivel}${c.cam ? ' · ' + esc(c.cam.n) : ''}</p>
      <div class="att">${K.map(k => st(FB.ATTR[k], FBC.sg(c.fin[k]))).join('')}</div>
      <div class="stats">${st('Vida', c.vida)}${st('Defesas', c.defesas)}${st('RD', c.rd)}${st('Iniciativa', FBC.sg(c.ini))}${st('Sombrio', c.piso)}${st('Moedas', money(c.resto))}</div>
      ${c.ofs.length ? `<p class="ofs">${c.ofs.map(o => esc(o.n)).join(' · ')}</p>` : ''}
      ${c.warn.length ? `<ul class="warn">${c.warn.slice(0, 5).map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="ok">Ficha completa.</p>'}`;
    $('mini').innerHTML = `<span>Vida <b>${c.vida}</b></span><span>Def <b>${c.defesas}</b></span><span>RD <b>${c.rd}</b></span><span>$ <b>${money(c.resto)}</b></span>`;
  }

  // ---------- Ações ----------
  function autoPts() {
    const c = FBC.compute(s); let left = 8;
    s.pts = { F: 0, S: 0, M: 0, V: 0 };
    const order = K.slice().sort((a, b) => c.base[b] - c.base[a]);
    for (const k of order.slice(0, 2)) { const add = Math.min(left, 4 - c.base[k]); s.pts[k] += add; left -= add; }
    let i = 2; while (left > 0 && i < 40) { const k = order[2 + (i % 2)]; if (c.base[k] + s.pts[k] < 4) { s.pts[k]++; left--; } i++; }
  }

  const ACT = {
    tab: v => { tab = +v; scrollTo({ top: 0 }); },
    raca: v => { s.raca = v; s.par = 0; s.raiz = 0; s.pts = { F: 0, S: 0, M: 0, V: 0 }; },
    par: v => { s.par = +v; s.pts = { F: 0, S: 0, M: 0, V: 0 }; },
    raiz: v => { s.raiz = +v; },
    sopro: v => { s.sopro = v; },
    pt: v => { const k = v[0]; s.pts[k] = (s.pts[k] | 0) + (v[1] === '+' ? 1 : -1); },
    auto: autoPts,
    zero: () => { s.pts = { F: 0, S: 0, M: 0, V: 0 }; },
    caminho: v => { s.ofL = v; s.magias = []; },
    magia: v => { const i = s.magias.indexOf(v); if (i >= 0) s.magias.splice(i, 1); else s.magias.push(v); },
    arma: v => { const i = s.armas.indexOf(v); if (i >= 0) s.armas.splice(i, 1); else if (s.armas.length < 6) s.armas.push(v); },
    armadura: v => { s.armadura = v; },
    escudo: v => { s.escudo = v; },
    item: v => { const [n, d] = v.split('|'); const q = (s.itens[n] | 0) + (d === '+' ? 1 : -1); if (q > 0) s.itens[n] = q; else delete s.itens[n]; },
    lvt: v => { const [L, t] = v.split('|'); s.lv[L - 1] = { t, v: '' }; },
    guer: v => { s.guer = { t: v, v: '' }; },
    guerv: v => { s.guer.v = v; },
    lvv: v => { const [L, k] = v.split('|'); s.lv[L - 1].v = k; },
    pdf: () => { download(); return false; },
    reset: () => { $('confirm').hidden = false; return false; },
    resetYes: () => { s = FBC.blank(); tab = 0; $('confirm').hidden = true; },
    resetNo: () => { $('confirm').hidden = true; return false; }
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const fn = ACT[b.dataset.a]; if (!fn) return;
    if (fn(b.dataset.v) !== false) render();
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.k && t.type !== 'checkbox' && t.tagName !== 'SELECT') { s[t.dataset.k] = t.value; summary(); save(); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.lv) { s.lv[t.dataset.lv - 1].v = t.value; render(); return; }
    if (t.dataset.guerv) { s.guer.v = t.value; render(); return; }
    if (!t.dataset.k) return;
    if (t.type === 'checkbox') s[t.dataset.k] = t.checked;
    else if (t.tagName === 'SELECT') { s[t.dataset.k] = t.dataset.n ? +t.value : t.value; if (t.dataset.k === 'ofL') s.magias = []; }
    else return;
    if (t.dataset.k === 'hMain' || t.dataset.k === 'hSec') s.pts = { F: 0, S: 0, M: 0, V: 0 };
    render();
  });

  // ---------- PDF ----------
  function status(msg, bad) { const el = $('status'); el.textContent = msg; el.className = bad ? 'bad' : ''; el.hidden = !msg; clearTimeout(status.t); if (msg && !bad && !/Gerando/.test(msg)) status.t = setTimeout(() => { el.hidden = true; }, 5000); }
  async function download() {
    const c = FBC.compute(s);
    status('Gerando o PDF…');
    try {
      if (!window.PDFLib) throw new Error('lib');
      if (!pdfBytes) {
        try { const r = await fetch('ficha.pdf'); if (!r.ok) throw 0; pdfBytes = await r.arrayBuffer(); }
        catch (e) { if (!window.FICHA_B64) throw new Error('modelo'); pdfBytes = Uint8Array.from(atob(window.FICHA_B64), ch => ch.charCodeAt(0)).buffer; }
      }
      const out = await fillPdf(window.PDFLib, pdfBytes.slice(0), FBC.fields(s, c));
      const dl = window.claude ? await window.claude.use('downloads') : null;
      const nome = (s.nome || 'Personagem').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Personagem';
      const fname = 'Ficha Frostborn - ' + nome + '.pdf', blob = new Blob([out], { type: 'application/pdf' });
      if (dl) await dl.save({ filename: fname, data: blob });
      else {
        // Fora do Claude (site próprio): download normal do navegador
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      }
      status('Ficha baixada. O PDF continua editável.');
    } catch (err) {
      const code = err && err.code;
      if (code === 'declined') status('Download cancelado.');
      else if (code === 'host_unavailable') status('Este app não consegue salvar arquivos aqui. Abra no navegador ou no computador.', true);
      else status('Não foi possível gerar o PDF. Tente de novo.', true);
    }
  }

  function start(d) { load(d); render(); }
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
