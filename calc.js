// Cálculos da ficha e mapeamento para os campos do PDF.
var FBC = (function () {
  var FB = (typeof module !== 'undefined') ? require('./data.js') : window.FB;
  var K = ['F', 'S', 'M', 'V'];

  function blank() {
    return {
      nome: '', jogador: '', idade: '', origem: '', faccao: '', aparencia: '',
      raca: 'humano', par: 0, hMain: 'F', hSec: 'S', raiz: 0, sopro: 'Gelo',
      pts: { F: 0, S: 0, M: 0, V: 0 },
      ofS: '', ofM: '', ofL: '', ofLx: '',
      nivel: 0, lv: [], magias: [], armas: [],
      armadura: 'Sem armadura', escudo: 'Sem escudo', roupa: true, itens: {}, guer: { t: '', v: '' },
      historia: '', relacoes: '', perdas: '', notas: ''
    };
  }

  function find(list, n) { for (var i = 0; i < list.length; i++) if (list[i].n === n) return list[i]; return null; }
  function race(s) { for (var i = 0; i < FB.RACAS.length; i++) if (FB.RACAS[i].id === s.raca) return FB.RACAS[i]; return FB.RACAS[1]; }
  function sg(n) { return (n >= 0 ? '+' : '') + n; }
  function oficio(n, custom) {
    if (!n) return null;
    if (n === '__outro') return custom ? { n: custom, cat: 'Livre', b: '', m: 0, cam: null } : null;
    return find(FB.OFICIOS, n);
  }

  function base(s) {
    var r = race(s), b = { F: 0, S: 0, M: 0, V: 0 }, p;
    if (!r.opts) return { F: 1, S: 1, M: 1, V: 1 };
    if (r.opts === 'livre') p = [s.hMain, s.hSec];
    else p = r.opts[Math.min(s.par || 0, r.opts.length - 1)];
    b[p[0]] += 2; if (p[1] !== p[0]) b[p[1]] += 1;
    return b;
  }

  function circ(n) { return n >= 9 ? 5 : n >= 7 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1; }

  function compute(s) {
    var c = { warn: [] }, r = race(s), b = base(s), i, L;
    c.race = r; c.raiz = r.raizes[s.raiz] || r.raizes[0] || null; c.base = b;
    c.crea = {}; c.spent = 0; c.neg = 0;
    K.forEach(function (k) { var p = s.pts[k] || 0; c.crea[k] = b[k] + p; c.spent += p; if (p < 0) c.neg += p; });
    c.left = 8 - c.spent;
    if (r.opts === 'livre' && s.hMain === s.hSec) c.warn.push('Humano: escolha atributos diferentes para o +2 e o +1.');
    if (c.left > 0) c.warn.push('Ainda faltam ' + c.left + ' ponto(s) de atributo para distribuir.');

    // Níveis
    c.nivel = Math.max(0, Math.min(10, s.nivel | 0));
    c.fin = Object.assign({}, c.crea); c.prog = { F: [], S: [], M: [], V: [] };
    c.vida = 2 * (c.crea.F + 10) + (r.vida || 0);
    c.vida0 = c.vida; c.evo = [];
    var ofs = [oficio(s.ofS), oficio(s.ofM), oficio(s.ofL, s.ofLx)];
    c.ofCriacao = ofs.slice();
    var extraMag = 0, forma = false;
    for (L = 1; L <= c.nivel; L++) {
      var ch = s.lv[L - 1] || {}, txt = '';
      if (ch.t === 'attr' && L % 2 === 0 && K.indexOf(ch.v) >= 0) { c.fin[ch.v]++; c.prog[ch.v].push(L); txt = '+1 ' + FB.ATTR[ch.v]; }
      else if (ch.t === 'oficio' && ch.v) { var o = oficio(ch.v); if (o) { ofs.push(o); txt = 'Novo ofício: ' + o.n; } }
      else if (ch.t === 'magia') { extraMag++; txt = 'Nova magia'; }
      else if (ch.t === 'forma' && r.id === 'meiogigante' && L >= 3 && !forma) { forma = true; txt = 'Forma de Gigante'; }
      if (!txt) c.warn.push('Escolha o benefício do nível ' + L + '.');
      c.vida += Math.max(0, c.fin.F);
      c.evo.push({ L: L, txt: txt, vida: c.vida });
    }
    c.forma = forma;
    c.ofs = ofs.filter(Boolean).slice(0, 6);

    // Magia
    c.magOf = null;
    c.ofs.forEach(function (o) { if (o.cam && !c.magOf) c.magOf = o; });
    var nMag = c.ofs.filter(function (o) { return o.cam; }).length;
    if (nMag > 1) c.warn.push('Só pode ter um ofício mágico.');
    c.cam = c.magOf ? FB.CAMINHOS[c.magOf.cam] : null;
    c.circ = circ(c.nivel);
    c.magLimit = c.cam ? Math.min(Math.max(c.crea.M, 0), 3) + extraMag : 0;
    c.magias = [];
    if (c.cam) {
      s.magias.forEach(function (n) {
        for (var j = 0; j < c.cam.mag.length; j++) {
          var m = c.cam.mag[j];
          if (m[0] === n && m[1] <= c.circ && c.magias.length < c.magLimit) c.magias.push(m);
        }
      });
      if (c.magias.length < c.magLimit) c.warn.push('Você ainda pode escolher ' + (c.magLimit - c.magias.length) + ' magia(s).');
    }

    // Dinheiro
    c.moedas = 25 + c.ofCriacao.reduce(function (a, o) { return a + (o ? o.m : 0); }, 0) + 25 * c.nivel;
    var mult = r.id === 'centauro' ? 3 : (r.id === 'diminuto' || r.id === 'meiogigante') ? 2 : 1;
    c.armMult = mult;
    c.armas = s.armas.map(function (n) { return find(FB.ARMAS, n); }).filter(Boolean);
    c.arm = find(FB.ARMADURAS, s.armadura) || FB.ARMADURAS[0];
    c.esc = find(FB.ESCUDOS, s.escudo) || FB.ESCUDOS[0];
    c.itens = [];
    Object.keys(s.itens).forEach(function (n) { var it = find(FB.ITENS, n), q = s.itens[n] | 0; if (it && q > 0) c.itens.push({ it: it, q: q }); });
    c.gasto = c.armas.reduce(function (a, w) { return a + w.$; }, 0) + c.arm.$ * mult + c.esc.$ + (s.roupa ? 1 * mult : 0) +
      c.itens.reduce(function (a, x) { return a + x.it.$ * x.q; }, 0);
    c.resto = Math.round((c.moedas - c.gasto) * 2) / 2;
    if (c.resto < 0) c.warn.push('Gastou ' + (-c.resto) + ' moeda(s) a mais do que tem.');

    // Defesas e RD
    var F = c.fin.F, S = c.fin.S;
    c.raceDef = (c.raiz && c.raiz.def) || 0;
    var sPart = c.arm.c === 'Leve' ? S : c.arm.c === 'Média' ? Math.floor(S / 2) : 0;
    var hasOf = function (n) { return c.ofs.some(function (o) { return o.n === n; }); };
    var g = hasOf('Guerreiro') ? (s.guer || {}) : {};
    c.guer = hasOf('Guerreiro') ? g : null;
    if (c.guer && !g.t) c.warn.push('Guerreiro: escolha o bônus de combate na aba Ofícios.');
    if (c.guer && (g.t === 'rd' || g.t === 'fav') && !g.v) c.warn.push('Guerreiro: escolha ' + (g.t === 'rd' ? 'o tipo de armadura.' : 'a arma favorita.'));
    c.gDef = g.t === 'def' ? 1 : 0;
    c.gRd = g.t === 'rd' && g.v && (c.arm.def || c.arm.$) && c.arm.c === g.v ? 2 : 0;
    c.defesas = 8 + sPart + c.arm.def + c.esc.def + c.raceDef + c.gDef;
    c.rdNat = (c.raiz && c.raiz.rd) || 0;
    c.rd = Math.min(6, c.rdNat + c.arm.rd + c.esc.rd) + c.gRd;
    if (c.arm.f > F) c.warn.push(c.arm.n + ' exige FERRO ' + c.arm.f + '.');
    if (c.esc.f > F && c.esc.n === 'Escudo Torre') c.warn.push('Escudo Torre exige FERRO 2.');
    var esp = c.armas.some(function (w) { return w.n === 'Espadão do Norte'; });
    if (esp && F < 3) c.warn.push('Espadão do Norte exige FERRO 3.');
    c.ini = S + ((hasOf('Soldado de Muralha') || hasOf('Arqueiro de Vigia')) ? 3 : 0) - (esp ? 1 : 0);
    c.desl = 9 + (r.desloc || 0) + (c.arm.n === 'Placas de Ferro' ? -3 : 0);
    c.deslTxt = (c.raiz && c.raiz.desl) ? '12 m neve / 15 m' : c.desl + ' m';
    c.rf = (c.raiz && c.raiz.rf) || 0;
    c.limiar = Math.floor(c.vida / 4);
    c.recup = 2 * F + c.fin.M;
    c.piso = r.piso || 0;
    c.sorrateiro = hasOf('Ladrão') || hasOf('Batedor');

    // Armas
    c.rows = c.armas.map(function (w) {
      var a = w.at === 'FS' ? (F >= S ? 'F' : 'S') : (w.at || 'S');
      var v = c.fin[a] - (r.id === 'diminuto' && w.g === 'Pesada' ? 2 : 0) + (g.t === 'atk' ? 1 : 0) + (g.t === 'fav' && g.v === w.n ? 3 : 0);
      var dano = w.at ? w.d + sg(c.fin[a]).replace('+0', '') : w.d;
      var mun = /Arco|Besta/.test(w.n) ? '20 ' + (/Besta/.test(w.n) ? 'virotes' : 'flechas') : '';
      return { w: w, atk: '3D6' + sg(v), atkN: v, dano: dano, attr: FB.ATTR[a], mun: mun };
    });

    // Carga
    c.temMochila = !!s.itens['Mochila de Couro'];
    var grandes = ['Mochila de Couro', 'Tenda de Couro', 'Saco de Dormir de Peles'];
    var peq = c.itens.filter(function (x) { return grandes.indexOf(x.it.n) < 0; });
    c.mTipos = peq.length; c.mUn = peq.reduce(function (a, x) { return a + x.q; }, 0);
    c.mLim = (c.raiz && c.raiz.desl) ? 30 : 10;
    c.corpo = c.armas.length + (c.arm.$ || c.arm.def ? 1 : 0) + (c.esc.def ? 1 : 0) + (c.temMochila ? 0 : c.mUn);
    c.corpoLim = F + 2;
    if (c.corpo > c.corpoLim) c.warn.push('Carga no corpo (' + c.corpo + ') passa do limite FERRO+2 (' + c.corpoLim + ')' + (c.temMochila ? '.' : '. Compre uma mochila.'));
    if (c.temMochila && (c.mTipos > c.mLim || c.mUn > c.mLim)) c.warn.push('Mochila cheia: ' + c.mTipos + ' tipos / ' + c.mUn + ' unidades (limite ' + c.mLim + ').');
    if (!s.roupa) c.warn.push('Sem roupa quente, todo teste de frio é com desvantagem.');
    return c;
  }

  function faixa(n) {
    if (n === 0) return '0 - Alma limpa. Nenhum efeito.';
    if (n === 1) return '1 - Marca leve, só narrativa.';
    if (n <= 5) return n + ' - Desvant. em VOZ com vivos que percebem; vant. para intimidar e lidar com mortos.';
    return n + ' - Recup. de Vida pela metade, pesadelos (MENTE 14), Vigília/Confissão só com Fogo Vivo.';
  }

  // Campos do PDF editável
  function fields(s, c) {
    var f = {}, r = c.race, i;
    f.nome = s.nome; f.jogador = s.jogador; f.idade = s.idade; f.origem = s.origem; f.faccao = s.faccao;
    f.raca = r.id === 'nenhuma' ? '' : r.n + (r.id === 'meiodragao' && c.raiz && c.raiz.sopro ? ' (' + s.sopro + ')' : '');
    var marca = c.cam ? c.cam.marca : '';
    f.aparencia = [s.aparencia, marca].filter(Boolean).join(' · ');
    f.nivel = String(c.nivel); f.circulo_max = 'Círculo ' + c.circ;
    K.forEach(function (k) {
      var nm = FB.ATTR[k].toLowerCase();
      f['attr_' + nm] = String(c.fin[k]);
      f['prog_' + nm] = c.prog[k].length ? '+' + c.prog[k].length + ' (nv ' + c.prog[k].join(', ') + ')' : '';
    });
    f.vida_atual = String(c.vida); f.vida_max = String(c.vida); f.limiar = String(c.limiar); f.recuperacao = String(c.recup);
    f.defesas = String(c.defesas); f.rd_total = String(c.rd); f.iniciativa = sg(c.ini); f.deslocamento = c.deslTxt;
    f.def_armadura = String(c.arm.def); f.def_escudo = String(c.esc.def); f.def_situacional = c.raceDef ? '+' + c.raceDef + ' raça' : '';
    f.rd_natural = String(c.rdNat); f.rd_armadura = String(c.arm.rd + c.gRd); f.rd_escudo = String(c.esc.rd); f.rd_magia = '';
    f.resist_frio = c.rf ? '+' + c.rf : (c.raiz && c.raiz.n === 'Sangue Raro' ? 'Ignora Frio Leve' : '0');
    f['chk_sombrio_' + c.piso] = 'X'; f.sombrio_piso = c.piso ? String(c.piso) : '0'; f.sombrio_faixa = faixa(c.piso);
    c.ofs.forEach(function (o, j) {
      var n = j + 1;
      f['oficio_' + n] = o.n;
      f['oficio_tipo_' + n] = j < 3 ? ['Sobrevivência', 'Mão', 'Livre (' + o.cat + ')'][j] : o.cat;
      if (o.cam) f['chk_oficio_magico_' + n] = 'X';
      f['oficio_moedas_' + n] = j < 3 ? '+' + o.m : '-';
      if (o.n === 'Guerreiro' && c.guer && c.guer.t) o = Object.assign({}, o, { b: { def: '+1 Defesas', rd: '+2 RD (' + (c.guer.v || '?') + ')', atk: '+1 ataque (todas)', fav: '+3 ataque: ' + (c.guer.v || '?') }[c.guer.t] });
      f['oficio_notas_' + n] = o.n === 'Guerreiro' ? o.b : (o.b ? '+3: ' + o.b : '');
    });
    var hab = [];
    if (c.raiz && c.raiz.sopro) hab.push('Sopro Ancestral de ' + s.sopro + '.');
    if (c.sorrateiro) hab.push('Ataque Sorrateiro (Ladrão/Batedor): flanqueando, alvo engajado por aliado ou na surpresa, dano 2xSANGUE + arma.');
    if (c.forma) hab.push('Forma de Gigante: 1x/dia, ação bônus, 10 min com 3 m: vantagem em FERRO, +2 dano em armas pesadas, desvant. SANGUE, MENTE 14 ou +1 Sombrio.');
    if (c.guer && c.guer.t) {
      var gt = { def: '+1 em Defesas', rd: '+2 RD com armadura ' + (c.guer.v || '?') + ' (passa do teto)', atk: '+1 no ataque com todas as armas', fav: '+3 no ataque com ' + (c.guer.v || 'arma favorita') }[c.guer.t];
      hab.push('Guerreiro: ' + gt + ' (já somado).');
    }
    if (c.cam) hab.push('Magia: 3D6 + ' + FB.ATTR[c.cam.a] + ' + 3 contra 13 + Círculo. ' + c.cam.regra);
    if (r.id === 'meiodragao' || (c.raiz && c.raiz.comida)) hab.push('Precisa do dobro de comida' + (r.id === 'meiodragao' ? ' e calor.' : '.'));
    f.habilidades = hab.join(' ');
    f.chk_ex_comum_0 = 'X'; f.chk_ex_frio_0 = 'X';
    c.rows.forEach(function (x, j) {
      var n = j + 1;
      f['arma_' + n] = x.w.n; f['arma_ataque_' + n] = x.atk; f['arma_dano_' + n] = x.dano;
      f['arma_alcance_' + n] = x.w.al; f['arma_prop_' + n] = x.w.p; f['arma_estado_' + n] = ['Inteira', x.mun].filter(Boolean).join(' · ');
    });
    if (c.arm.def || c.arm.$) {
      f.armadura_nome = c.arm.n; f.armadura_cat = c.arm.c; f.armadura_def = '+' + c.arm.def; f.armadura_rd = String(c.arm.rd);
      f.armadura_notas = [c.arm.nt, s.roupa ? 'Traje de lã por baixo' : ''].filter(Boolean).join(' · ');
    } else { f.armadura_nome = s.roupa ? 'Traje de Couro/Lã' : 'Nenhuma'; f.armadura_cat = 'Leve'; f.armadura_def = '+0'; f.armadura_rd = '0'; f.armadura_notas = s.roupa ? 'Roupa quente' : 'Sem roupa quente: desvantagem contra frio'; }
    if (c.esc.def) { f.escudo_nome = c.esc.n; f.escudo_def = '+' + c.esc.def; f.escudo_rd = String(c.esc.rd); f.escudo_estado = 'Inteiro'; f.escudo_notas = c.esc.nt; }
    var cons = { racoes: 0, lenha: 0, tochas: 0, ervas: 0, municao: 0 }, inv = [];
    c.itens.forEach(function (x) { if (x.it.k) cons[x.it.k] += x.q * (x.it.k === 'municao' ? 20 : 1); else inv.push(x); });
    c.rows.forEach(function (x) { if (x.mun) cons.municao += 20; });
    if (s.roupa && (c.arm.def || c.arm.$)) inv.unshift({ it: { n: 'Traje de Couro/Lã', nt: 'Roupa quente, por baixo' }, q: 1 });
    inv.slice(0, 8).forEach(function (x, j) {
      var n = j + 1; f['item_' + n] = x.it.n; f['item_qtd_' + n] = String(x.q);
      var onde = ['Mochila de Couro', 'Tenda de Couro', 'Saco de Dormir de Peles', 'Traje de Couro/Lã'].indexOf(x.it.n) >= 0 ? 'Corpo' : (c.temMochila ? 'Mochila' : 'Corpo');
      f['item_notas_' + n] = onde + ' · ' + x.it.nt;
    });
    f.moedas = String(c.resto); f.peles = '0';
    Object.keys(cons).forEach(function (k) { f[k] = cons[k] ? String(cons[k]) : ''; });
    f.carga_corporal = c.corpo + ' / ' + c.corpoLim;
    f.carga_mochila = c.temMochila ? c.mTipos + ' tipos, ' + c.mUn + ' un. / ' + c.mLim : 'Sem mochila';
    f.necessidades = (r.id === 'meiodragao' || (c.raiz && c.raiz.comida)) ? '2 refeições' : '1 refeição';
    var calor = [];
    if (s.itens['Fogueira Portátil de Ferreiro']) calor.push('Fogueira Portátil');
    if (s.itens['Pederneira'] && s.itens['Lenha (ripa)']) calor.push('Fogo Morto (lenha)');
    if (s.itens['Tenda de Couro']) calor.push('Tenda');
    f.calor = calor.join(', ');
    if (c.cam) {
      f.oficio_magico_nome = c.magOf.n; f.caminho = c.cam.n;
      f.attr_conjuracao = FB.ATTR[c.cam.a] + ' (3D6' + sg(c.fin[c.cam.a] + 3) + ')';
      f.marca_caminho = c.cam.marca;
      c.magias.forEach(function (m, j) {
        var n = j + 1;
        f['magia_' + n] = m[0]; f['magia_circ_' + n] = String(m[1]); f['magia_dif_' + n] = String(13 + m[1]);
        f['magia_custo_' + n] = m[2]; f['magia_alcance_' + n] = m[3]; f['magia_efeito_' + n] = m[4];
      });
    }
    c.evo.forEach(function (e) { f['evo_beneficio_' + e.L] = e.txt; f['evo_vida_' + e.L] = String(e.vida); });
    if (c.raiz) f.raiz = c.raiz.n + ': ' + c.raiz.d;
    f.maldicao = r.mald || '';
    f.historia = s.historia; f.relacoes = s.relacoes; f.perdas = s.perdas; f.notas = s.notas;
    for (i in f) if (f[i] == null) delete f[i];
    return f;
  }

  return { blank: blank, compute: compute, fields: fields, base: base, race: race, find: find, sg: sg };
})();
if (typeof module !== 'undefined') module.exports = FBC;
