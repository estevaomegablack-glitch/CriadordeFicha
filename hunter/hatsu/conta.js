// Contas do Hatsu, pelas regras do capítulo "Criando Hatsu". Sem tela: dá para testar no Node.
(function (g) {
  const CATS = { apr: 'Aprimoramento', emi: 'Emissão', man: 'Manipulação', esp: 'Especialização', con: 'Conjuração', tra: 'Transmutação' };
  const DONO = { apr: 'Aprimorador', emi: 'Emissor', man: 'Manipulador', esp: 'Especialista', con: 'Conjurador', tra: 'Transmutador' };
  const RODA = ['apr', 'tra', 'con', 'esp', 'man', 'emi'];
  /** Nível máximo de treino de cada Categoria, pela afinidade. */
  function maxTreino(dono, cat) {
    if (dono === 'esp') return 10;
    if (cat === 'esp') return 0;
    const d = Math.abs(RODA.indexOf(dono) - RODA.indexOf(cat)), p = Math.min(d, 6 - d);
    return [10, 8, 6, 4][p];
  }
  const PROFS = [{ id: 'otimo', nome: 'Ótimo', man: 1, pri: 1, sec: 0 }, { id: 'excelente', nome: 'Excelente', man: 2, pri: 5, sec: 3 }, { id: 'genial', nome: 'Genial', man: 2, pri: 7, sec: 4 }, { id: 'ultimato', nome: 'Ultimato', man: 3, pri: 10, sec: 6 }];
  const GRAUS = [null, { nv: 1, linha: 9, raio: 3, cone: 6 }, { nv: 3, linha: 12, raio: 4.5, cone: 9 }, { nv: 6, linha: 15, raio: 6, cone: 12 }, { nv: 9, linha: 18, raio: 7.5, cone: 15 }, { nv: 12, linha: 21, raio: 9, cone: 18 }];
  const FOCADA = [{ max: 15, dados: 20, grau: 4 }, { max: 21, dados: 28, grau: 7 }, { max: 28, dados: 36, grau: 9 }];
  const ENTREGAS = { golpe: { nome: 'Golpe, com jogada de ataque', d: 10 }, area: { nome: 'Área', d: 6 }, restrita: { nome: 'Área muito restrita', d: 8 }, metade: { nome: 'Um alvo, metade no erro', d: 8 }, tudo: { nome: 'Um alvo, tudo ou nada', d: 12 } };
  const ACOES = { gatilho: { nome: 'Nenhuma ação, só o gatilho', pa: 3 }, 1: { nome: '◆ uma ação', pa: 0 }, r: { nome: '⟲ reação', pa: 0 }, 2: { nome: '◆◆ duas ações', pa: -3 } };
  // Preços possíveis de cada item. Sem linha aqui, valem os preços fixos do livro. [de, até, passo] vira uma sequência.
  const seq = (a, b, p = 1) => Array.from({ length: Math.floor((b - a) / p) + 1 }, (_, i) => a + i * p);
  const FAIXAS = {
    'aumentar-alcance-corpo-a-corpo': seq(1, 4), 'carga-armada': seq(2, 10), 'erguer-barreira': seq(4, 14), ilusao: seq(2, 8), 'mudar-o-ambiente': [6, 10], 'trocar-de-lugar': [3, 4], 'absorver-golpe': [4, 6], 'supressao-de-aura': [20, 10], 'demolidor-de-exercitos': [3, 12], 'mudar-alcance': seq(1, 8), 'dano-adicional': seq(1, 5), 'dano-fixo': seq(2, 8, 2), 'adicionar-cura': seq(2, 28, 2), 'adicionar-proficiencia': seq(2, 8, 2), 'adicionar-voo': seq(2, 12), 'pontos-de-vida-temporarios': seq(1, 15), 'aumentar-movimento': seq(1, 4), 'contencao-de-dano-coletiva': seq(1, 15), 'contencao-de-dano-individual': seq(1, 25), 'contencao-especifica': seq(1, 75), 'imunidade-a-exaustao': [2, 4, 6, 10, 14], 'ignorar-imunidade': [1, 2, 3], 'movimento-em-grupo': seq(1, 10), 'movimento-imparavel': [4, 8, 2], 'percepcao-especial': seq(1, 20), 'resistencia-absoluta': seq(2, 8, 2), 'animar-objeto': seq(3, 12), 'atravessar-materia': seq(4, 10), 'conduzir-um-cadaver': [8, 12], 'copiar-objeto': [1, 2, 3, 4, 6, 8, 10], 'dividir-o-corpo': [8, 12], 'doar-aura': seq(1, 20), 'drenar-aura': seq(1, 13), 'elo-mental': seq(2, 10), encolher: [1, 2, 3, 6], 'engolir-materia': seq(4, 12, 2), 'olho-distante': [6, 8], 'restaurar-o-vigor': seq(4, 19, 3), 'corpo-intangivel': [4, 8, 14], 'esticar-o-corpo': seq(2, 6), 'membros-extras': seq(3, 7), 'movimento-especial': seq(1, 5), 'mudar-a-materia': seq(4, 12, 2), 'sentido-afinado': seq(1, 9), 'suportar-o-ambiente': seq(2, 8), 'regeneracao-constante': seq(6, 20, 2), 'aumento-de-atributo-permanente': seq(2, 14, 2), 'teletransporte-total': seq(6, 28), 'teletransporte-parcial': seq(1, 10), 'teletransporte-limitado': seq(2, 19), 'aumentar-alcance': seq(1, 10), 'aumentar-area': seq(1, 10), 'transferir-ataque': [2, 16], 'moldar-aura': seq(1, 5), 'lacaio-de-combate-adicional': seq(2, 16, 2), 'dominar-criatura': [26, 13], 'consertar-objeto': seq(1, 11, 2), 'visao-preterita': [4, 6, 7, 9], 'conceder-principios': seq(2, 16, 2),
    'ativacao-punitiva': seq(1, 10), 'custo-constante': seq(2, 10, 2), 'componente-necessario': seq(1, 10), 'explicar-habilidade': [4, 2], 'movimento-necessario': [1, 2, 3], 'punicao-constante': seq(3, 15, 2), 'ativacao-lenta': seq(2, 8, 2), 'sacrificar-aura': [7, 14, 24], 'conhecimento-anterior': [1, 2], 'reducao-de-vitalidade': seq(1, 10), 'requisito-limitador-restricao': seq(1, 8),
    'efeito-colateral': seq(1, 10), 'reduzir-area': seq(1, 5), 'requisito-limitador': seq(1, 5), 'tecnica-dependente': [1, 2, 3], 'tecnica-exaustiva': [4, 8], 'exaustao-insistente': [1, 2], 'letargia-constante': [2, 4],
    compartilhado: seq(1, 20), espalhado: seq(1, 25), rebote: seq(1, 5), 'um-sobe-outro-cai': seq(1, 6)
  };
  /** Preços que um item aceita nesta peça. Alguns dependem do grau ou do número de dados. */
  function precos(r, p, grau) {
    const meio = Math.ceil(grau / 2);
    if (r.id === 'tecnica-rapida' || r.id === 'dano-continuo') return [meio];
    if (r.id === 'cura-continua') return [2 + meio];
    if (r.id === 'tecnica-indomavel') return [grau];
    if (r.id === 'tecnica-nao-ofensiva') return [p.tipo === 'aux' ? 1 : 2];
    if (r.id === 'reduzir-passo-de-dano') return seq(1, Math.max(1, Math.floor((Number(p.dados) || 0) / 3)));
    return FAIXAS[r.id] || r.precos;
  }
  const soma = l => l.reduce((t, x) => t + (Number(x) || 0), 0);
  const nova = tipo => ({ tipo, nome: '', texto: '', acao: tipo === 'aux' ? '1' : '2', grau: 1, alcance: '', duracao: '', dados: 0, entrega: 'golpe', dano: 'bludgeoning', perto: true, efeitos: [], extras: [], falhas: [], red: [], res: [], afl: null });
  const novaMan = ordem => ({ ...nova('focada'), ordem, sub: null, subPa: null, comuns: 0, aux: 0, tecnicas: [] });
  const novo = () => ({ nome: '', frase: '', cat: 'apr', nivel: 1, prof: 'otimo', treinos: {}, dominio: '', manifestacoes: [novaMan(1)] });

  function aflicao(R, a, grau, comDano) {
    if (!a?.linhas?.length) return { pa: 0, freios: 0 };
    const L = a.linhas.map(id => R.aflicoes.find(x => x.id === id)).filter(Boolean), preco = L.map(x => x.id === 'empurrao-ou-puxao' ? Math.max(1, Number(a.metros) || 1) : x.pa);
    const linhas = soma(preco) + (a.propria ? 1 : 0), tem = id => a.reforcos?.includes(id);
    const incap = L.some(x => /Incapacitado|Inconsciente|Paralisado|Petrificado|Confuso|Congelado|Atordoado/.test(x.grave));
    let r = 0;
    if (tem('prolongada')) r += Math.ceil(soma(preco) / 2);
    if (tem('em-area')) r += Math.ceil(grau / 2);
    if (tem('defesa-trocada')) r += 2;
    if (tem('escolha-na-hora')) r += 1;
    if (tem('progressiva')) r += incap ? 4 : 2;
    if (tem('insistente')) r += incap ? 4 : 2;
    if (tem('contagiosa')) r += 3;
    if (tem('adormecida')) r += 1;
    if (tem('assentada')) r += Number(a.assentada) || 1;
    if (comDano && L.some(x => x.tipo !== 'efeito')) r += L.some(x => x.pa >= 4) ? 2 : 1;
    const f = soma((a.freios || []).map(id => /quebra|solta/.test(id) && incap ? 2 : 1)), fr = Math.min(3, f);
    const pa = Math.max(1, linhas + r - fr);
    return { pa: linhas + r, freios: linhas + r - pa, linhas: L };
  }

  /** Conta de uma peça. H é o Hatsu inteiro; m é a manifestação de onde a técnica saiu. */
  function conta(R, H, p, m = p) {
    const e = [], avisos = [], versatil = p.tipo === 'versatil', focada = p.tipo === 'focada', aux = p.tipo === 'aux', comum = p.tipo === 'comum';
    const ordem = m.ordem || 1, F = FOCADA[ordem - 1], sub = R.subcategorias.find(x => x.id === m.sub), grau = focada ? F.grau : versatil ? 2 : aux ? 1 : p.grau, SEM = /^(tecnica-exaustiva|exaustao-insistente|letargia-constante)$/;
    // Forma da peça: nada fora do que a tela permite escolher.
    const int = (v, x, y) => Number.isInteger(Number(v ?? 0)) && Number(v ?? 0) >= x && Number(v ?? 0) <= y;
    if (p === m ? !focada && !versatil : !comum && !aux) e.push('Tipo de técnica inválido.');
    if (!F || !int(p.dados, 0, 60) || (comum && !int(p.grau, 1, 9)) || !int(m.comuns, 0, 60) || !int(m.aux, 0, 60) || !ENTREGAS[p.entrega] || !ACOES[p.acao]) e.push('Há um número fora do limite.');
    if (sub && m.subPa != null && !sub.focada.includes(Number(m.subPa))) e.push(`${sub.nome}: desconto fora do livro.`);
    if (sub && m.subLim != null && !sub.versatil.includes(Number(m.subLim))) e.push(`${sub.nome}: limite fora do livro.`);
    if (m.sub && !sub) e.push('Subcategoria desconhecida.');
    if (p.afl && ((p.afl.assentada != null && !int(p.afl.assentada, 1, 6)) || (p.afl.metros != null && !int(p.afl.metros, 0, 30)))) e.push('Aflição fora do limite.');
    const usa = id => p.efeitos.some(x => x.id === id), temRed = id => p.red.some(x => x.id === id);
    for (const [k, tab] of [['efeitos', R.efeitos], ['extras', R.extras], ['falhas', R.falhas], ['red', R.redutores], ['res', R.restricoes]]) {
      const vistos = new Set();
      for (const x of p[k]) { const r = tab.find(y => y.id === x.id); if (!r) { e.push('Há um item que não existe no livro.'); continue; } if (!precos(r, p, grau).includes(Number(x.pa))) e.push(`${r.nome}: ${x.pa} PA não é um preço do livro.`); if (k !== 'efeitos') { if (vistos.has(x.id)) e.push(`${r.nome} só entra uma vez.`); vistos.add(x.id); } }
    }
    if (temRed('exaustao-insistente') && !temRed('tecnica-exaustiva')) e.push('Exaustão Insistente pede Técnica Exaustiva.');
    if (temRed('letargia-constante') && !temRed('exaustao-insistente')) e.push('Letargia Constante pede Exaustão Insistente.');
    if (temRed('uso-unico') && temRed('usos-contados')) e.push('Uso Único não soma com Usos Contados.');
    if (!p.nome.trim()) e.push('Dê um nome.');
    let livres = focada ? 3 : 0;
    const ef = p.efeitos.map(x => {
      const r = R.efeitos.find(y => y.id === x.id); if (!r) return { pa: 0, prol: 0 };
      let prol = x.prol && r.prol ? r.prol : 0;
      if (versatil) prol = 0; else if (prol && livres) { livres--; prol = 0; }
      if (r.nivel) {
        const pode = (r.cats.length ? r.cats : Object.keys(CATS)).some(c => { const t = Number(H.treinos[c]) || 0; return ordem === 1 && c === H.cat && t >= 1 ? true : t >= r.nivel; });
        if (!pode) e.push(`${r.nome} pede ${r.cats.map(c => CATS[c]).join(' ou ') || 'qualquer Categoria'} no treino ${ordem === 1 && r.cats.includes(H.cat) ? 1 : r.nivel}.`);
      }
      return { pa: Number(x.pa) || 0, prol, r };
    });
    const dados = versatil || aux ? 0 : Math.max(0, Number(p.dados) || 0), A = aflicao(R, p.afl, grau, dados > 0);
    const efPA = soma(ef.map(x => x.pa + x.prol)) + soma(p.extras.map(x => x.pa)), bruto = efPA + A.pa + dados;
    const falhas = soma(p.falhas.map(x => x.pa)), res = soma(p.res.map(x => x.pa));
    let red = soma(p.red.filter(x => !versatil || SEM.test(x.id)).map(x => x.pa)) + (versatil ? 0 : falhas + A.freios);
    if (red > 10) { red = 10; avisos.push('Redutores, falhas e freios somam no máximo 10 PA. O que passou não conta.'); }
    if (versatil && (falhas || A.freios || p.red.some(x => !SEM.test(x.id)))) avisos.push('Versátil só aceita restrições e a Técnica Exaustiva. Os outros descontos não contam.');
    // Aflição: combinações que o capítulo proíbe.
    if (A.linhas?.length) {
      const t = id => p.afl.reforcos?.includes(id), f = id => p.afl.freios?.includes(id);
      for (const id of ['progressiva', 'contagiosa', 'assentada']) if (t(id) && !t('prolongada')) e.push(`${R.reforcos.find(x => x.id === id).nome} pede Prolongada.`);
      if (t('progressiva') && t('insistente')) e.push('Progressiva não se junta com Insistente.');
      if (t('prolongada') && A.linhas.some(x => /^(atordoado|caido)$/.test(x.id))) e.push('Atordoado e Caído não aceitam Prolongada.');
      if (f('tudo-ou-nada') && dados && p.entrega === 'golpe') e.push('Tudo ou nada não vale em Golpe.');
      if (f('sem-grave') && A.linhas.some(x => x.pa < 2)) e.push('Sem grave pede uma linha de 2 PA ou mais.');
      const fora = A.linhas.filter(x => !x.defesa.includes(p.afl.defesa));
      if (fora.length && !t('defesa-trocada')) e.push(`${fora.map(x => x.nome).join(' e ')} não mira ${p.afl.defesa}. Escolha outra defesa ou pague Defesa trocada.`);
      if (t('assentada')) { if (!/^(maldicao|contratual|supressor|parasita|assombracao|manipul)/.test(m.sub || '')) e.push('Assentada pede Maldição, Contratual, Supressor, Parasita, Assombração ou uma subcategoria de Manipulação.'); if (p.res.length < 2) e.push('Assentada pede pelo menos 2 restrições.'); if (Number(p.afl.assentada) === 6 && m.sub !== 'maldicao') e.push('Aflição sem prazo é só de Maldição.'); }
    }
    let custo, limite, detalhe = [];
    const linha = (n, v) => v && detalhe.push([n, v]);
    linha('Efeitos e extras', efPA); linha('Aflição', A.pa); linha('Dados de dano', dados);
    if (focada || versatil) {
      const aj = sub?.id === 'contra-ativacao' && p.acao === 'gatilho' ? 0 : ACOES[p.acao]?.pa ?? 0;
      const lacaio = p.efeitos.some(x => /lacaio|gerar-criatura/.test(x.id)), besta = sub?.id === 'besta-de-nen' && !lacaio ? 2 : 0;
      const outras = H.manifestacoes.length - 1;
      if (sub?.id === 'amplificador' && outras < (Number(m.subPa ?? 2) === 4 ? 2 : 1)) e.push('Amplificador pede outra manifestação para amplificar.');
      if (sub?.id === 'composto' && (ordem !== 1 || !usa('multiplos-caminhos'))) e.push('Composto é só da 1ª manifestação e pede o efeito Múltiplos Caminhos.');
      if (sub?.id === 'dimensional' && !usa('dimensao-completa') && !usa('dimensao-simples')) e.push('Dimensional pede Dimensão Completa ou Dimensão Simples.');
      if (sub?.id === 'teletransportador' && !p.efeitos.some(x => /teletransporte|trocar-de-lugar/.test(x.id))) e.push('Teletransportador pede um efeito de teletransporte.');
      if (sub?.id === 'supressor' && !usa('supressao-de-aura')) e.push('Supressor pede o efeito Supressão de Aura.');
      if (/^suporte/.test(sub?.id || '') && dados) e.push(`${sub.nome} não tem efeito ofensivo.`);
      linha('Ativação', aj);
      if (focada) {
        const ds = sub && !(sub.id === 'limitador' && !dados) ? (sub.ordem || sub.id === 'manipulativo' ? ordem : Number(m.subPa ?? sub.focada[0]) || 0) + (sub.id === 'manipulativo' ? 2 : 0) : 0;
        linha('Subcategoria', -ds); linha('Redutores, falhas e freios', -red); linha('Restrições', -res);
        limite = F.max + res + besta; custo = Math.max(1, bruto + aj - ds - red - res);
        if (bruto > limite) e.push(`Passou do limite: ${bruto} PA antes dos descontos, e o máximo é ${limite}.`);
        if (dados > F.dados) e.push(`No máximo ${F.dados} dados de dano.`);
      } else {
        linha('Técnica Exaustiva', -red); linha('Restrições', -res);
        const supr = sub?.id === 'supressor' ? soma(ef.filter(x => x.r?.id === 'supressao-de-aura').map(x => x.pa)) : 0, pagas = Math.max(0, m.comuns / 3) + m.aux, bonus = (sub?.semVersatil ? 0 : sub?.versatil.includes(Number(m.subLim)) ? Number(m.subLim) : sub?.versatil[0] || 0) + besta + supr;
        limite = 8 - pagas + bonus; custo = Math.max(0, bruto + aj - red - res);
        if (custo > limite) e.push(`A ativação custa ${custo} PA e o limite é ${limite}.`);
        if (bruto > 15 + supr && sub?.id !== 'limitador') e.push(`Os efeitos somam ${bruto} PA e o máximo é ${15 + supr}.`);
        if (sub?.semVersatil) e.push(`${sub.nome} não existe em Versátil.`);
        if (Number(p.dados)) e.push('Versátil não causa dano direto.');
        if (m.comuns > 9 || m.aux > 4) e.push('O teto é 9 técnicas comuns e 4 auxiliares compradas.');
      }
      if (!sub) e.push('Escolha a subcategoria.');
      else {
        if (p.res.length < sub.min) e.push(`${sub.nome} pede pelo menos ${sub.min} ${sub.min === 1 ? 'restrição' : 'restrições'}.`);
        if (sub.soma && res < sub.soma) e.push(`As restrições de ${sub.nome} precisam somar ${sub.soma} PA.`);
      }
    } else {
      const mansa = !dados && !A.linhas?.length, pac = soma(p.efeitos.map(x => x.pa));
      const ofe = !sub ? 0 : sub.id === 'ofensivo' ? (comum && dados ? Math.floor(grau / 2) : 0) : sub.id === 'suporte' ? (pac >= 9 ? 3 : pac >= 6 ? 2 : 0) : sub.id === 'defensivo' ? (dados ? 0 : 2) : sub.id === 'criacao' ? (mansa ? 1 : 0) : sub.id === 'condicional' ? 2 : sub.id === 'limitador' ? (comum ? 1 : 0) : sub.id === 'manipulativo' ? ordem : sub.id === 'clonagem' ? (dados ? 2 : 0) : 0;
      if (/^suporte/.test(sub?.id || '') && dados) e.push(`${sub.nome} não tem técnica ofensiva.`);
      if (temRed('tecnica-nao-ofensiva') && dados) e.push('Técnica Não Ofensiva não causa dano.');
      if (temRed('tecnica-demorada') && !aux) e.push('Técnica Demorada é só para auxiliares.');
      linha('Subcategoria', -ofe); linha('Redutores, falhas e freios', -red); linha('Restrições', -res);
      limite = aux ? 15 : 2 * grau; custo = Math.max(dados ? grau : aux ? 0 : 1, bruto - red - res - ofe);
      if (custo > limite) e.push(`Custa ${custo} PA e o máximo ${aux ? 'da auxiliar' : `do ${grau}º grau`} é ${limite}.`);
      if (comum) {
        const maxD = 2 * grau + (sub?.id === 'ofensivo' ? 2 : 0);
        if (dados > 2 * grau) e.push(`No ${grau}º grau são até ${2 * grau} dados.`);
        if (H.nivel < GRAUS[grau].nv) e.push(`O ${grau}º grau abre no ${GRAUS[grau].nv}º nível.`);
        p._extra = dados && maxD > 2 * grau ? 2 : 0;
      }
      if (aux && Number(p.dados)) e.push('Técnica auxiliar não causa dano.');
      if (!bruto) e.push('Coloque um efeito, uma aflição ou dano.');
    }
    if ((focada || versatil) && !bruto) e.push('Coloque pelo menos um efeito.');
    const extraDados = focada && dados && sub?.id === 'ofensivo' ? ordem : p._extra || 0;
    const caras = ef.filter(x => x.pa >= 18); if (caras.length && p.res.length < 3) e.push('Efeito de 18 PA ou mais pede pelo menos 3 restrições.');
    return { bruto, custo, limite, dados: dados + extraDados, faces: ENTREGAS[p.entrega]?.d, erros: [...new Set(e)], avisos, detalhe, grau, res, red, afl: A, grave: p.res.some(x => R.restricoes.find(y => y.id === x.id)?.grave) };
  }
  const vagas = (R, m) => { const s = R.subcategorias.find(x => x.id === m.sub); return m.tipo === 'versatil' ? { comum: m.comuns + (s?.comuns || 0), aux: m.aux + (s?.aux || 0) } : { comum: 0, aux: 0 }; };

  function geral(R, H) {
    const e = [], P = PROFS.find(p => p.id === H.prof), usadas = new Set();
    if (!H.nome.trim()) e.push('Dê um nome ao Hatsu.');
    if (H.manifestacoes.some((m, i) => m.ordem !== i + 1)) e.push('A ordem das manifestações está errada.');
    if (P.id === 'ultimato' && H.nivel < 10) e.push('O Ultimato só vem a partir do 10º nível.');
    if ((Number(H.treinos[H.cat]) || 0) < P.pri) e.push(`${P.nome} pede treino ${P.pri} em ${CATS[H.cat]}.`);
    for (const m of H.manifestacoes) for (const p of [m, ...m.tecnicas]) for (const x of p.efeitos) { const r = R.efeitos.find(y => y.id === x.id); if (r?.nivel && r.cats.length && !r.cats.includes(H.cat)) usadas.add(r.cats.join()); }
    if (P.sec) for (const l of usadas) if (!l.split(',').some(c => (Number(H.treinos[c]) || 0) >= P.sec)) e.push(`${P.nome} pede treino ${P.sec} em ${l.split(',').map(c => CATS[c]).join(' ou ')}, que o Hatsu usa.`);
    for (const [c, v] of Object.entries(H.treinos)) if (v > maxTreino(H.cat, c)) e.push(`${CATS[c]}: a sua afinidade vai até o treino ${maxTreino(H.cat, c)}.`);
    if (H.manifestacoes.length > P.man) e.push(`${P.nome} dá ${P.man} ${P.man === 1 ? 'manifestação' : 'manifestações'}.`);
    for (const m of H.manifestacoes) {
      const v = vagas(R, m), q = t => m.tecnicas.filter(x => x.tipo === t).length;
      if (q('comum') > v.comum) e.push(`${m.nome || 'Manifestação'}: ${q('comum')} técnicas comuns para ${v.comum} vagas.`);
      if (q('aux') > v.aux) e.push(`${m.nome || 'Manifestação'}: ${q('aux')} técnicas auxiliares para ${v.aux} vagas.`);
    }
    return e;
  }

  // ---------- documentos do Foundry ----------
  const novoId = () => Array.from({ length: 16 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 62)]).join('');
  const hx = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DANOS = { bludgeoning: 'Contundente', slashing: 'Cortante', piercing: 'Perfurante', fire: 'Fogo', cold: 'Frio', lightning: 'Elétrico', acid: 'Ácido', poison: 'Veneno', psychic: 'Psíquico', force: 'Energia', thunder: 'Trovejante' };
  const SALVA = { Fortitude: 'con', Reflexos: 'dex', Vontade: 'int' };
  function texto(R, H, p, C) {
    const nomes = (l, tab) => l.map(x => { const r = tab.find(y => y.id === x.id); return r ? `<li><strong>${hx(r.nome)}</strong> (${x.pa} PA${x.prol ? ', prolongado' : ''}): ${hx((r.texto || r.reducao || '').split('\n')[0])}</li>` : ''; }).join('');
    const A = C.afl.linhas?.length ? p.afl : null, un = k => C.afl.linhas.map(l => l[k]).join('; ');
    const cab = [`${C.custo} PA`, ACOES[p.acao]?.nome.split(' ')[0] ?? '', p.tipo === 'comum' ? `${p.grau}º grau` : p.tipo === 'aux' ? 'Auxiliar' : p.tipo === 'focada' ? 'Manifestação Focada' : 'Manifestação Versátil'].filter(Boolean).join(' · ');
    return `<p>${hx(p.texto || H.frase)}</p><p><strong>Custo:</strong> ${hx(cab)}</p>` +
      (p.alcance || p.duracao ? `<p>${p.alcance ? `<strong>Alcance:</strong> ${hx(p.alcance)}. ` : ''}${p.duracao ? `<strong>Duração:</strong> ${hx(p.duracao)}.` : ''}</p>` : '') +
      (C.dados ? `<p><strong>Dano:</strong> ${C.dados}d${C.faces} ${DANOS[p.dano]} (${ENTREGAS[p.entrega].nome}).</p>` : '') +
      (A ? `<p><strong>Aflição</strong> contra ${hx(p.afl.defesa || C.afl.linhas[0].defesa)}. <strong>Leve:</strong> ${hx(un('leve'))}. <strong>Normal:</strong> ${hx(un('normal'))}. <strong>Grave:</strong> ${hx(un('grave'))}.</p>` : '') +
      (p.efeitos.length ? `<h3>Efeitos</h3><ul>${nomes(p.efeitos, R.efeitos)}</ul>` : '') + (p.extras.length ? `<h3>Extras</h3><ul>${nomes(p.extras, R.extras)}</ul>` : '') + (p.falhas.length ? `<h3>Falhas</h3><ul>${nomes(p.falhas, R.falhas)}</ul>` : '') +
      (p.red.length ? `<h3>Redutores</h3><ul>${nomes(p.red, R.redutores)}</ul>` : '') + (p.res.length ? `<h3>Restrições</h3><ul>${nomes(p.res, R.restricoes)}</ul>` : '') +
      (C.grave ? '<p>Tem juramento grave: o efeito sobe um degrau quando ele vale na luta.</p>' : '');
  }
  function doc(R, H, p, m, marca) {
    const C = conta(R, H, p, m), id = novoId(), n = p.acao === 'r' ? null : Number(p.acao) || null, tipo = p.acao === 'r' ? 'reaction' : p.acao === 'gatilho' ? 'special' : 'action';
    const at = { type: tipo, override: false, value: n }, def = C.afl.linhas?.length ? (p.afl.defesa || C.afl.linhas[0].defesa).split(' ou ')[0] : 'Reflexos';
    const act = { _id: id, sort: 0, name: '', activation: at, consumption: { scaling: { allowed: false }, spellSlot: false, targets: C.custo ? [{ type: 'attribute', target: 'energy.generated', value: String(C.custo), scaling: { mode: '', formula: '' } }] : [] }, jjScale: { enabled: false, cost: 1, maxPA: '0' }, duration: { override: false, units: 'inst', concentration: false }, range: { override: false, units: 'self' }, target: { override: false, prompt: false, template: { contiguous: false, stationary: false, units: 'm' }, affects: { choice: false } }, img: null, description: {}, constantCost: { enabled: false, pool: 'generated', concentration: false }, condicao: { id: '', ability: 'con', semSalvaguarda: false, gatilho: '' }, effects: [], flags: {}, uses: { spent: 0, recovery: [] }, visibility: { level: {}, requireAttunement: false, requireIdentification: false, requireMagic: false } };
    const parte = C.dados ? [{ number: C.dados, denomination: C.faces, types: [p.dano], custom: { enabled: false }, scaling: { number: 1 } }] : [];
    if (C.dados && p.entrega === 'golpe') Object.assign(act, { type: 'attack', attack: { type: { value: p.perto ? 'melee' : 'ranged', classification: 'spell' }, flat: false, critical: {} }, damage: { includeBase: false, parts: parte, critical: {} } });
    else if (C.dados || C.afl.linhas?.length) Object.assign(act, { type: 'save', save: { ability: [SALVA[C.dados && /area|restrita/.test(p.entrega) && !C.afl.linhas?.length ? 'Reflexos' : def === 'Reflexos' && C.dados && !/area|restrita/.test(p.entrega) ? 'Fortitude' : def] ?? 'con'], dc: { calculation: 'spellcasting' } }, damage: { onSave: p.entrega === 'tudo' || (C.dados && C.afl.linhas?.length) ? 'none' : 'half', parts: parte } });
    else Object.assign(act, { type: 'utility', roll: { prompt: false, visible: false } });
    const ehMan = p === m;
    return { _id: novoId(), name: p.nome.trim(), type: 'spell', img: 'icons/magic/symbols/runes-star-pentagon-blue.webp', effects: [],
      system: { description: { value: texto(R, H, p, C), chat: '' }, source: { custom: `Hatsu – ${H.nome}`, revision: 1, rules: '2024' }, activation: { type: tipo, condition: '', value: n }, duration: { units: /minuto/.test(p.duracao) ? 'minute' : 'inst', ...(/minuto/.test(p.duracao) ? { value: String(parseInt(p.duracao.match(/\d+/)?.[0] ?? 1)) } : {}) }, range: { units: 'self' }, target: { affects: { choice: false, count: '', type: 'creature' }, template: { units: 'm', contiguous: false, stationary: false, type: '' } }, level: p.tipo === 'comum' ? p.grau : 0, school: 'trs', properties: [], materials: { value: '', consumed: false, cost: 0, supply: 0 }, activities: { [id]: act }, identifier: p.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'), uses: { spent: 0, recovery: [] }, method: '', prepared: 0 },
      flags: { 'hunter-system': { hatsu: ehMan ? { slot: `m${m.ordem}`, mode: m.tipo === 'versatil' ? 'versatil' : 'focado', requirements: [] } : { parent: `m${m.ordem}` } }, world: { hatsuDe: H.nome.trim(), hatsuCriado: marca } } };
  }
  function documentos(R, H, aspecto) {
    const marca = Date.now(), l = [];
    if (aspecto) l.push({ ...doc(R, H, { ...nova('aux'), nome: `Aspecto Inato – ${aspecto.nome}`, texto: aspecto.texto, acao: 'gatilho' }, { ...novaMan(1), ordem: 1 }, marca) });
    if (aspecto) { l[0].flags['hunter-system'].hatsu = { slot: 'inata', mode: 'focado', requirements: [] }; l[0].system.description.value = aspecto.texto.split('\n').map(t => `<p>${hx(t)}</p>`).join(''); Object.values(l[0].system.activities)[0].consumption.targets = []; }
    for (const m of H.manifestacoes) { l.push(doc(R, H, m, m, marca)); for (const t of m.tecnicas) l.push(doc(R, H, t, m, marca)); }
    return l;
  }
  const api = { CATS, DONO, PROFS, GRAUS, FOCADA, ENTREGAS, ACOES, DANOS, maxTreino, precos, nova, novaMan, novo, conta, vagas, geral, documentos, novoId };
  if (typeof module !== 'undefined') module.exports = api; else g.CONTA = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
