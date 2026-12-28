(function () {
  const R = HATSU, C = CONTA, $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ler = (k, p) => { try { return JSON.parse(localStorage.getItem(k)) ?? p; } catch { return p; } }, gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const sa = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CHAVE = 'hl-hatsu.rascunho', FICHAS = 'hl-site.fichas';
  const fichas = () => (ler(FICHAS, []) || []).filter(f => f?.source && Array.isArray(f.items));
  const classe = f => f.items.find(i => i.type === 'class'), catDe = f => Object.entries(C.DONO).find(([, n]) => classe(f)?.name === n)?.[0] ?? null;
  const url = new URLSearchParams(location.search);
  let H = ler(CHAVE, null), aba = url.get('aba') === 'prontos' ? 'prontos' : 'montar', im = 0, it = -1, aviso = '', prontos = null, aberto = null, busca = '', filtro = '';
  let ficha = url.has('ficha') ? Number(url.get('ficha')) : -1;
  if (!H?.manifestacoes) { H = C.novo(); H.treinos = { apr: 1 }; }
  function daFicha() { const f = fichas()[ficha]; if (!f) { ficha = -1; return; } const c = catDe(f); if (c && c !== H.cat) { H.cat = c; H.treinos = { [c]: 1 }; } H.nivel = Number(classe(f)?.system.levels) || 1; }
  daFicha();

  const man = () => H.manifestacoes[im], peca = () => it < 0 ? man() : man().tecnicas[it];
  const op = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const LISTAS = { efeitos: [R.efeitos, 'Escolher efeito'], extras: [R.extras, 'Escolher extra'], falhas: [R.falhas, 'Escolher falha'], red: [R.redutores, 'Escolher redutor'], res: [R.restricoes, 'Escolher restrição'] };
  const seletorFicha = () => { const l = fichas(); return l.length ? `<label>Ficha que recebe o Hatsu<select data-ficha><option value="-1">Nenhuma por enquanto</option>${l.map((f, i) => `<option value="${i}"${i === ficha ? ' selected' : ''}>${esc(f.source.name)} · ${esc(classe(f)?.name || '')} ${classe(f)?.system.levels || 1}</option>`).join('')}</select></label>` : `<p class="nota">Você ainda não tem ficha neste aparelho. <a href="../">Crie um personagem</a> para guardar o Hatsu nele.</p>`; };

  const grauDe = p => p.tipo === 'focada' ? C.FOCADA[man().ordem - 1].grau : p.tipo === 'versatil' ? 2 : p.tipo === 'aux' ? 1 : p.grau;
  const itens = (p, k) => {
    const [tab, conv] = LISTAS[k];
    return `<ul class="lista">${p[k].map((x, i) => { const r = tab.find(y => y.id === x.id); if (!r) return ''; const custo = r.custo ?? r.reducao ?? r.pa;
      return `<li><div><b>${esc(r.nome)}${r.grave ? ' · juramento grave' : ''}</b><small>${esc(custo)}</small></div><label class="pa">PA <select data-pa="${k}:${i}" aria-label="PA de ${esc(r.nome)}">${(l => (l.includes(x.pa) ? l : [x.pa, ...l]).map(v => `<option${v === x.pa ? ' selected' : ''}>${v}</option>`).join(''))(C.precos(r, p, grauDe(p)))}</select></label><button class="x" data-tira="${k}:${i}" aria-label="Tirar ${esc(r.nome)}">×</button>${r.prol && p.tipo !== 'versatil' ? `<label class="check larga"><input type="checkbox" data-prol="${i}"${x.prol ? ' checked' : ''}> Fazer durar 1 minuto (+${r.prol} PA${p.tipo === 'focada' ? '; os 3 primeiros não pagam' : ''})</label>` : ''}${r.grave ? `<small class="larga">Conta como grave se: ${esc(r.grave)}</small>` : ''}</li>`; }).join('')}</ul><button data-abrir="${k}">+ ${conv}</button>`;
  };
  const afl = p => {
    const a = p.afl, L = (a?.linhas || []).map(id => R.aflicoes.find(x => x.id === id));
    if (!a) return `<p class="nota">Prender, assustar, envenenar, empurrar. O preço da linha compra os três degraus.</p><button data-abrir="afl">+ Escolher aflição</button>`;
    const pr = (k, t) => `<div class="chips">${R[t].map(x => x.id === 'junto-de-dano' || x.id === 'aflicao-dupla' ? '' : `<button data-afl="${k}:${x.id}" aria-pressed="${a[k].includes(x.id)}" title="${esc(x.texto)}">${esc(x.nome)}</button>`).join('')}</div>`;
    return `<ul class="lista">${L.map((x, i) => `<li><div><b>${esc(x.nome)} · ${x.pa} PA</b><small>Leve: ${esc(x.leve)}. Normal: ${esc(x.normal)}. Grave: ${esc(x.grave)}.</small></div><span></span><button class="x" data-tiraafl="${i}" aria-label="Tirar ${esc(x.nome)}">×</button></li>`).join('')}</ul>${L.length < 2 ? '<button data-abrir="afl">+ Segunda linha (Aflição Dupla)</button>' : ''}
      ${L.some(x => x.id === 'empurrao-ou-puxao') ? `<label>Distância, em blocos de 3 metros<input type="number" min="1" max="10" value="${a.metros || 1}" data-aflcampo="metros"></label>` : ''}
      <label>Defesa<select data-aflcampo="defesa">${op({ Fortitude: 'Fortitude', Reflexos: 'Reflexos', Vontade: 'Vontade' }, a.defesa)}</select></label>
      <label class="check"><input type="checkbox" data-aflcampo="propria"${a.propria ? ' checked' : ''}> Escada própria, misturando duas linhas (+1 PA)</label>
      <h3>Reforços</h3>${pr('reforcos', 'reforcos')}${a.reforcos.includes('assentada') ? `<label>Quanto a aflição fica<select data-aflcampo="assentada">${op({ 1: '1 hora (1 PA)', 2: '1 dia (2 PA)', 4: '30 dias (4 PA)', 6: 'sem prazo (6 PA)' }, a.assentada || 1)}</select></label>` : ''}
      ${p.tipo === 'versatil' ? '' : `<h3>Freios</h3>${pr('freios', 'freios')}`}`;
  };

  function montar() {
    const m = man(), p = peca(), ehMan = it < 0, k = C.conta(R, H, p, m), ger = C.geral(R, H), P = C.PROFS.find(x => x.id === H.prof), v = C.vagas(R, m), sub = R.subcategorias.find(x => x.id === m.sub), asp = R.aspectos.filter(a => a.cat === H.cat);
    const todas = H.manifestacoes.flatMap(x => [x, ...x.tecnicas].map(y => [y, C.conta(R, H, y, x)])), ruim = todas.filter(([, c]) => c.erros.length), pronto = !ger.length && !ruim.length;
    document.body.dataset.nen = H.cat;
    $('#tela').innerHTML = `${aviso ? `<p class="aviso" role="status">${esc(aviso)}</p>` : ''}<div class="duas"><div>
    <section><h2>A frase</h2><p class="nota">Diga o que o Hatsu faz em uma linha: “Eu colo a minha aura nas coisas.” Se precisar de “e também”, corte.</p>
      <div class="campos">${seletorFicha()}<label>Nome do Hatsu<input data-h="nome" value="${esc(H.nome)}" maxlength="60"></label></div><label>A frase<input data-h="frase" value="${esc(H.frase)}" maxlength="200"></label></section>
    <section><h2>Quem usa</h2><div class="campos"><label>Categoria<select data-h="cat"${ficha >= 0 && catDe(fichas()[ficha] || { items: [] }) ? ' disabled' : ''}>${op(C.DONO, H.cat)}</select></label><label>Nível<input type="number" min="1" max="20" data-h="nivel" value="${H.nivel}"${ficha >= 0 ? ' disabled' : ''}></label><label>Proficiência do Hatsu<select data-h="prof">${op(Object.fromEntries(C.PROFS.map(x => [x.id, `${x.nome}: ${x.man} ${x.man > 1 ? 'manifestações' : 'manifestação'}`])), H.prof)}</select></label></div>
      <details${ger.some(x => /treino/.test(x)) ? ' open' : ''}><summary>Treino de Categoria (o Mestre confirma)</summary><div class="campos">${Object.entries(C.CATS).map(([c, n]) => { const mx = C.maxTreino(H.cat, c); return `<label>${n} (até ${mx})<input type="number" min="0" max="${mx}" data-treino="${c}" value="${H.treinos[c] || 0}"${mx ? '' : ' disabled'}></label>`; }).join('')}</div></details>
      ${asp.map(a => `<h3>Aspecto Inato: ${esc(a.nome)}</h3><p class="nota">${esc(a.texto)}</p>`).join('')}
      ${H.cat === 'esp' ? `<label>Aspecto Inato escolhido<select data-h="aspecto"><option value="">Escolha</option>${R.aspectos.filter(a => a.cat !== 'esp').map(a => `<option${H.aspecto === a.nome ? ' selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>` : ''}</section>
    <div class="abas">${H.manifestacoes.map((x, i) => `<button data-man="${i}" aria-pressed="${i === im && it < 0}">${i + 1}ª ${esc(x.nome || 'manifestação')}</button>${i === im ? x.tecnicas.map((t, j) => `<button class="tec" data-tec="${j}" aria-pressed="${j === it}">${esc(t.nome || (t.tipo === 'aux' ? 'Auxiliar' : 'Técnica'))}</button>`).join('') : ''}`).join('')}${H.manifestacoes.length < P.man ? '<button data-novaman>+ Manifestação</button>' : ''}</div>
    <section><h2>${ehMan ? 'A manifestação' : p.tipo === 'aux' ? 'Técnica auxiliar' : 'Técnica comum'}</h2>
      ${ehMan ? `<div class="chips"><button data-modelo="focada" aria-pressed="${m.tipo === 'focada'}">Focada: um poder só, forte</button><button data-modelo="versatil" aria-pressed="${m.tipo === 'versatil'}">Versátil: um estilo com várias técnicas</button></div>` : ''}
      <div class="campos"><label>Nome<input data-p="nome" value="${esc(p.nome)}" maxlength="60"></label>
      ${p.tipo === 'comum' ? `<label>Grau<select data-p="grau">${op(Object.fromEntries([1, 2, 3, 4, 5].map(g => [g, `${g}º grau (${C.GRAUS[g].nv}º nível)`])), p.grau)}</select></label>` : `<label>Ativação<select data-p="acao">${op(p.tipo === 'aux' ? { 1: '◆ uma ação', r: '⟲ reação' } : Object.fromEntries(Object.entries(C.ACOES).map(([a, x]) => [a, `${x.nome}${x.pa ? ` (${x.pa > 0 ? '+' : '−'}${Math.abs(x.pa)} PA)` : ''}`])), p.acao)}</select></label>`}
      <label>Alcance<input data-p="alcance" value="${esc(p.alcance)}" placeholder="toque, 15 metros, pessoal" maxlength="60"></label><label>Duração<input data-p="duracao" value="${esc(p.duracao)}" placeholder="Instantânea" maxlength="60"></label></div>
      ${p.tipo === 'comum' ? `<p class="nota">${p.grau}º grau: até ${2 * p.grau} PA, linha de ${C.GRAUS[p.grau].linha} m, raio de ${C.GRAUS[p.grau].raio} m, cone de ${C.GRAUS[p.grau].cone} m.</p>` : ''}
      <label>O que acontece<textarea data-p="texto" maxlength="1200">${esc(p.texto)}</textarea></label></section>
    ${ehMan ? `<section><h2>Subcategoria</h2><p class="nota">A finalidade da manifestação. Cada uma dá desconto e cobra algo.</p>${sub ? `<ul class="lista"><li><div><b>${esc(sub.nome)}</b><small style="white-space:pre-line">${esc(sub.texto)}</small></div></li></ul>` : ''}${sub?.focada.length > 1 && m.tipo === 'focada' && !sub.ordem ? `<label>Desconto<select data-subpa>${op(Object.fromEntries(sub.focada.map(x => [x, `−${x} PA`])), m.subPa ?? sub.focada[0])}</select></label>` : ''}${sub?.versatil.length > 1 && m.tipo === 'versatil' ? `<label>Aumento do limite<select data-sublim>${op(Object.fromEntries(sub.versatil.map(x => [x, `+${x} PA`])), m.subLim ?? sub.versatil[0])}</select></label>` : ''}<button data-abrir="sub">${sub ? 'Trocar' : '+ Escolher subcategoria'}</button>
      ${m.tipo === 'versatil' ? `<h3>Comprar técnicas</h3><p class="nota">O limite de ativação começa em 8 PA. Cada compra baixa 1.</p><div class="campos"><label>Técnicas comuns<select data-compra="comuns">${op({ 0: 'nenhuma', 3: '3 (limite −1)', 6: '6 (limite −2)', 9: '9 (limite −3)' }, m.comuns)}</select></label><label>Auxiliares<select data-compra="aux">${op({ 0: 'nenhuma', 1: '1 (limite −1)', 2: '2 (limite −2)', 3: '3 (limite −3)', 4: '4 (limite −4)' }, m.aux)}</select></label></div>` : ''}</section>` : ''}
    <section><h2>Efeitos</h2>${itens(p, 'efeitos')}<h3>Extras</h3>${itens(p, 'extras')}</section>
    ${p.tipo === 'versatil' || p.tipo === 'aux' ? '' : `<section><h2>Dano</h2><p class="nota">Cada dado custa 1 PA.</p><div class="campos"><label>Dados<input type="number" min="0" max="36" data-p="dados" value="${p.dados}"></label><label>Como o dano chega<select data-p="entrega">${op(Object.fromEntries(Object.entries(C.ENTREGAS).map(([a, x]) => [a, `${x.nome} (d${x.d})`])), p.entrega)}</select></label><label>Tipo<select data-p="dano">${op(C.DANOS, p.dano)}</select></label>${p.entrega === 'golpe' ? `<label>Distância<select data-p="perto">${op({ true: 'corpo a corpo, com Força', false: 'à distância, com Destreza' }, p.perto)}</select></label>` : ''}</div></section>`}
    <section><h2>Aflição</h2>${afl(p)}</section>
    <section><h2>Descontos</h2>${p.tipo === 'versatil' ? '' : `<h3>Falhas</h3>${itens(p, 'falhas')}`}<h3>${p.tipo === 'versatil' ? 'Técnica Exaustiva' : 'Redutores'}</h3>${itens(p, 'red')}<h3>Restrições e juramentos</h3>${itens(p, 'res')}</section>
    ${m.tipo === 'versatil' ? `<div class="chips"><button data-novatec="comum"${m.tecnicas.filter(t => t.tipo === 'comum').length >= v.comum ? ' disabled' : ''}>+ Técnica comum (${m.tecnicas.filter(t => t.tipo === 'comum').length} de ${v.comum})</button><button data-novatec="aux"${m.tecnicas.filter(t => t.tipo === 'aux').length >= v.aux ? ' disabled' : ''}>+ Auxiliar (${m.tecnicas.filter(t => t.tipo === 'aux').length} de ${v.aux})</button></div>` : ''}
    ${!ehMan ? '<button data-apagatec>Apagar esta técnica</button>' : im > 0 ? '<button data-apagaman>Apagar esta manifestação</button>' : ''}
    </div><aside class="conta"><small>${esc(p.nome || (ehMan ? 'Manifestação' : 'Técnica'))} custa</small><div class="total">${k.custo} PA</div><small>${p.tipo === 'focada' ? `${k.bruto} de ${k.limite} PA antes dos descontos` : `limite de ${k.limite} PA`}${k.dados ? ` · ${k.dados}d${k.faces}` : ''}</small>
      <dl>${k.detalhe.map(([n, x]) => `<div><dt>${n}</dt><dd>${x > 0 ? '+' : '−'}${Math.abs(x)}</dd></div>`).join('')}</dl>
      ${k.grave ? '<small>Tem juramento que pode valer como grave: o efeito sobe um degrau.</small>' : ''}
      ${k.avisos.map(x => `<small>${esc(x)}</small>`).join('')}${k.erros.length || ger.length ? `<ul class="erros">${[...k.erros, ...ger].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ruim.length ? `<ul class="erros"><li>Falta acertar: ${esc(ruim.map(([x]) => x.nome || 'sem nome').join(', '))}.</li></ul>` : '<p class="ok">A conta fecha.</p>'}
      <button class="forte" data-guardar${pronto && ficha >= 0 ? '' : ' disabled'}>Colocar na ficha</button>${pronto && ficha < 0 ? '<small>Escolha a ficha lá em cima.</small>' : ''}
      <button data-zerar>Começar outro</button><p class="nota">O Mestre confere três coisas: a conta fecha, cada efeito cabe na frase e a restrição atrapalha de verdade.</p></aside></div>`;
  }

  async function telaProntos() {
    if (!prontos) { $('#tela').innerHTML = '<p>Abrindo o Grimório…</p>'; try { const r = await fetch('prontos.json'); if (!r.ok) throw 0; prontos = await r.json(); } catch { $('#tela').innerHTML = '<p>Não consegui abrir o Grimório. Recarregue a página.</p>'; return; } if (aba !== 'prontos') return; }
    const f = fichas()[ficha], dono = f && catDe(f), h = aberto && prontos.find(x => x.id === aberto);
    document.body.dataset.nen = (h?.cats[0]) || 'none';
    if (h) {
      const outra = dono && h.cats.length && !h.cats.includes(dono);
      $('#tela').innerHTML = `${aviso ? `<p class="aviso" role="status">${esc(aviso)}</p>` : ''}<button data-voltar>← Todos os Hatsus</button><div class="duas" style="margin-top:18px"><article class="texto"><h2>${esc(h.nome)}</h2>${limpo(h.html)}</article><aside class="conta"><small>${esc(h.cab)}</small><p>${h.itens.length} habilidades entram na ficha: ${esc(h.itens.map(x => x.name).join(', '))}.</p>${seletorFicha()}${f && nivelProf(h.prof) > (Number(classe(f)?.system.levels) || 1) ? `<ul class="erros"><li>Proficiência ${esc(h.prof)}: por este nível, ${esc(f.source.name)} ainda não teria tudo o que está aqui. Combine com o Mestre o que já funciona.</li></ul>` : ''}${outra ? `<ul class="erros"><li>Este Hatsu é de ${esc(h.cats.map(c => C.CATS[c]).join(' e '))}, e a ficha é de ${esc(C.DONO[dono])}. Combine com o Mestre.</li></ul>` : ''}<button class="forte" data-importar${f ? '' : ' disabled'}>Colocar na ficha</button></aside></div>`;
      return;
    }
    const l = prontos.filter(x => (!filtro || x.cats.includes(filtro)) && (!busca || sa(x.nome + x.cab).includes(sa(busca))));
    $('#tela').innerHTML = `${aviso ? `<p class="aviso" role="status">${esc(aviso)}</p>` : ''}<h2>Grimório dos Hatsus</h2><p class="nota">${prontos.length} Hatsus prontos. Abra um para ler e colocar na sua ficha.</p><label>Buscar<input type="search" data-busca value="${esc(busca)}"></label><div class="chips"><button data-filtro="" aria-pressed="${!filtro}">Todos</button>${Object.entries(C.CATS).map(([c, n]) => `<button data-filtro="${c}" aria-pressed="${filtro === c}">${n}</button>`).join('')}</div><div class="cartoes">${l.map(x => `<button class="cartao" data-pronto="${x.id}"><b>${esc(x.nome)}</b><small>${esc(x.cab)}</small></button>`).join('') || '<p>Nenhum com esse nome.</p>'}</div>`;
  }
  /** Texto do Grimório: só as marcas de formatação passam. */
  function limpo(h) {
    const d = new DOMParser().parseFromString(h.replace(/@UUID\[[^\]]+\]\{([^}]*)\}/g, '$1').replace(/\[\[\/r(?:oll)? ([^\]]+)\]\](?:\{[^}]*\})?/g, '$1'), 'text/html');
    d.querySelectorAll('script,style,iframe,img,link,object,form').forEach(x => x.remove());
    d.querySelectorAll('*').forEach(x => [...x.attributes].forEach(a => x.removeAttribute(a.name)));
    return d.body.innerHTML;
  }
  const nivelProf = p => ({ Excelente: 5, Genial: 7, Ultimato: 10 }[p] || 1);
  const temHatsu = i => i.flags?.['hunter-system']?.hatsu;
  function colocar(nome, docs) {
    const l = ler(FICHAS, []), reais = l.filter(f => f?.source && Array.isArray(f.items)), f = reais[ficha];
    if (!f) return;
    const antigos = [...new Set(f.items.filter(temHatsu).map(i => i.flags.world?.hatsuDe || i.name))];
    if (antigos.length && !confirm(`${f.source.name} já tem: ${antigos.join(', ')}. Trocar pelo novo?`)) return;
    f.items = [...f.items.filter(i => !temHatsu(i)), ...docs.map(d => ({ ...JSON.parse(JSON.stringify(d)), _id: C.novoId() }))];
    aviso = gravar(FICHAS, l) ? `${nome} está na ficha de ${f.source.name}. Ele sai no PDF e já vale no jogo.` : 'Este navegador não deixou guardar. Libere o armazenamento do site e tente de novo.';
    scrollTo(0, 0); desenhar();
  }

  // ---------- janela de escolha ----------
  function janela(tipo) {
    const p = peca(), dlg = $('#janela'); let q = '', gr = '', sel = null;
    const tab = tipo === 'sub' ? R.subcategorias : tipo === 'afl' ? R.aflicoes : LISTAS[tipo][0];
    const falta = x => {
      if (tipo === 'efeitos' && x.nivel) { const ok = (x.cats.length ? x.cats : Object.keys(C.CATS)).some(c => (man().ordem === 1 && c === H.cat && (H.treinos[c] || 0) >= 1) || (H.treinos[c] || 0) >= x.nivel); return ok ? '' : `Pede ${x.cats.map(c => C.CATS[c]).join(' ou ') || 'qualquer Categoria'} no treino ${x.nivel}`; }
      if (tipo === 'red' && p.tipo === 'versatil' && !/^(tecnica-exaustiva|exaustao-insistente|letargia-constante)$/.test(x.id)) return 'Não vale em Versátil';
      if (tipo === 'sub' && x.semVersatil && man().tipo === 'versatil') return 'Não existe em Versátil';
      if (/^(extras|falhas|red|res)$/.test(tipo) && p[tipo].some(y => y.id === x.id)) return 'Já está na lista';
      return '';
    };
    const G = x => tipo === 'efeitos' ? x.grupo : tipo === 'afl' ? { basica: 'Básicas', avancada: 'Avançadas', efeito: 'De efeito' }[x.tipo] : '';
    const grupos = [...new Set(tab.map(G).filter(Boolean))];
    const corpo = () => { dlg.querySelector('.corpo').innerHTML = tab.filter(x => (!gr || G(x) === gr) && (!q || sa(x.nome + ' ' + (x.texto || '') + (x.grave || '')).includes(sa(q)))).map(x => { const f = falta(x); return `<button class="item" data-id="${x.id}" aria-pressed="${sel === x.id}"${f ? ' disabled' : ''}><b>${esc(x.nome)}${x.pa && tipo === 'afl' ? ` · ${x.pa} PA` : ''}</b><small>${esc(tipo === 'afl' ? `${x.defesa}. Leve: ${x.leve}. Normal: ${x.normal}. Grave: ${x.grave}.` : x.texto)}</small>${x.custo || x.reducao || (tipo !== 'afl' && x.pa) ? `<small><strong>Preço:</strong> ${esc(x.custo || x.reducao || x.pa)}${x.exige || x.serve ? `. <strong>Pede:</strong> ${esc(x.exige || x.serve)}` : ''}</small>` : ''}${f ? `<small class="falta">${esc(f)}</small>` : ''}</button>`; }).join('') || '<p>Nada com esse nome.</p>'; dlg.querySelector('[data-ok]').disabled = !sel; };
    dlg.innerHTML = `<div class="jan"><header><h2>${tipo === 'sub' ? 'Subcategoria' : tipo === 'afl' ? 'Aflição' : LISTAS[tipo][1]}</h2><input type="search" placeholder="Buscar pelo nome ou pelo texto" aria-label="Buscar">${grupos.length ? `<div class="chips">${['', ...grupos].map(g => `<button data-g="${esc(g)}">${esc(g || 'Todos')}</button>`).join('')}</div>` : ''}</header><div class="corpo"></div><footer><button data-sair>Cancelar</button><button class="forte" data-ok disabled>Escolher</button></footer></div>`;
    const fim = () => {
      const x = tab.find(y => y.id === sel); if (!x) return;
      if (tipo === 'sub') { man().sub = x.id; man().subPa = null; man().subLim = null; }
      else if (tipo === 'afl') { p.afl ??= { linhas: [], defesa: x.defesa.split(' ou ')[0], reforcos: [], freios: [] }; p.afl.linhas.push(x.id); }
      else p[tipo].push({ id: x.id, pa: C.precos(x, p, grauDe(p))[0] ?? 0 });
      dlg.close(); desenhar();
    };
    dlg.oninput = e => { if (e.target.type === 'search') { q = e.target.value; corpo(); } };
    dlg.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('sair' in b.dataset) dlg.close(); else if ('ok' in b.dataset) fim(); else if ('g' in b.dataset) { gr = b.dataset.g; corpo(); } else if (b.dataset.id) { if (sel === b.dataset.id) return fim(); sel = b.dataset.id; const y = dlg.querySelector('.corpo').scrollTop; corpo(); dlg.querySelector('.corpo').scrollTop = y; } };
    corpo(); dlg.showModal();
  }

  function desenhar(manter) {
    gravar(CHAVE, H);
    document.querySelectorAll('[data-aba]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
    const a = manter && document.activeElement, chave = a?.dataset && Object.entries(a.dataset)[0], pos = a?.selectionStart;
    aba === 'montar' ? montar() : telaProntos();
    if (chave) { const n = [...document.querySelectorAll(`#tela [data-${chave[0].replace(/[A-Z]/g, c => '-' + c.toLowerCase())}]`)].find(x => x.dataset[chave[0]] === chave[1]); n?.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch { } }
    aviso = '';
  }
  document.addEventListener('input', e => {
    const x = e.target, d = x.dataset, v = x.type === 'checkbox' ? x.checked : x.value; if (x.closest('dialog')) return;
    const n = (a, b) => Math.max(a, Math.min(b, Math.floor(Number(v)) || 0));
    if (d.busca !== undefined) { busca = v; return desenhar(true); }
    if (d.ficha !== undefined) { ficha = Number(v); daFicha(); return desenhar(); }
    if (d.h) { H[d.h] = d.h === 'nivel' ? n(1, 20) : v; if (d.h === 'cat') H.treinos = { [v]: 1 }; if (d.h === 'prof') { const q = C.PROFS.find(p => p.id === v).man; if (im >= q) { im = 0; it = -1; } } }
    else if (d.treino) H.treinos[d.treino] = n(0, C.maxTreino(H.cat, d.treino));
    else if (d.p) peca()[d.p] = d.p === 'grau' ? n(1, 5) : d.p === 'dados' ? n(0, 36) : d.p === 'perto' ? v === 'true' : v;
    else if (d.pa) { const [k, i] = d.pa.split(':'); peca()[k][i].pa = n(0, 60); }
    else if (d.prol !== undefined) peca().efeitos[d.prol].prol = v;
    else if (d.compra) man()[d.compra] = Number(v);
    else if (d.subpa !== undefined) man().subPa = Number(v);
    else if (d.sublim !== undefined) man().subLim = Number(v);
    else if (d.aflcampo) peca().afl[d.aflcampo] = d.aflcampo === 'metros' ? n(1, 10) : v;
    else return;
    desenhar(true);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('dialog')) return; const d = b.dataset, tem = k => k in d;
    const alterna = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
    if (tem('aba')) { aba = d.aba; aberto = null; }
    else if (tem('man')) { im = Number(d.man); it = -1; }
    else if (tem('tec')) it = Number(d.tec);
    else if (tem('modelo')) { const m = man(); if (m.tipo !== d.modelo) { if (m.tecnicas.length && !confirm('Focada não tem técnicas. Apagar as que você criou?')) return; m.tipo = d.modelo; m.tecnicas = []; m.dados = 0; m.comuns = m.aux = 0; if (m.tipo === 'versatil') { m.falhas = []; m.red = []; if (m.afl) m.afl.freios = []; } } }
    else if (tem('novaman')) { H.manifestacoes.push(C.novaMan(H.manifestacoes.length + 1)); im = H.manifestacoes.length - 1; it = -1; }
    else if (tem('apagaman')) { H.manifestacoes.splice(im, 1); H.manifestacoes.forEach((m, i) => { m.ordem = i + 1; }); im = 0; it = -1; }
    else if (tem('novatec')) { man().tecnicas.push(C.nova(d.novatec)); it = man().tecnicas.length - 1; }
    else if (tem('apagatec')) { man().tecnicas.splice(it, 1); it = -1; }
    else if (tem('abrir')) return janela(d.abrir);
    else if (tem('tira')) { const [k, i] = d.tira.split(':'); peca()[k].splice(Number(i), 1); }
    else if (tem('tiraafl')) { peca().afl.linhas.splice(Number(d.tiraafl), 1); if (!peca().afl.linhas.length) peca().afl = null; }
    else if (tem('afl')) { const [k, x] = d.afl.split(':'); peca().afl[k] = alterna(peca().afl[k], x); }
    else if (tem('guardar')) { daFicha(); if (C.geral(R, H).length || H.manifestacoes.some(m => [m, ...m.tecnicas].some(t => C.conta(R, H, t, m).erros.length))) return desenhar(); const a = H.cat === 'esp' ? R.aspectos.find(x => x.nome === H.aspecto) : R.aspectos.find(x => x.cat === H.cat); return colocar(H.nome, C.documentos(R, H, a)); }
    else if (tem('zerar')) { if (!confirm('Apagar este Hatsu e começar outro?')) return; H = C.novo(); H.treinos = { apr: 1 }; im = 0; it = -1; daFicha(); }
    else if (tem('filtro')) filtro = d.filtro;
    else if (tem('pronto')) { aberto = d.pronto; scrollTo(0, 0); }
    else if (tem('voltar')) aberto = null;
    else if (tem('importar')) { const h = prontos.find(x => x.id === aberto); return colocar(h.nome, h.itens); }
    else return;
    desenhar();
  });
  desenhar();
})();
