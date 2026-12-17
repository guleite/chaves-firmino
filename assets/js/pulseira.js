/* Popup "Classificação do seu caso": a triagem do pronto-socorro aplicada ao caso jurídico.
   Cada resposta é impressa na pulseira; a cor segue a escala de Manchester.
   No fim, abre o WhatsApp com o resumo (e, se configurado, envia uma cópia ao CF_LEAD_ENDPOINT). */
(function () {
  'use strict';
  var CF = window.CF = window.CF || {};
  var cfg = window.CF_CONFIG || {};
  var dlg = document.getElementById('pulseira');
  if (!dlg) return;

  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var form = dlg.querySelector('[data-pul-form]');
  var banda = dlg.querySelector('[data-banda]');
  var corTxt = dlg.querySelector('[data-cor-txt]');
  var barras = dlg.querySelector('[data-barras]');
  var trilha = dlg.querySelectorAll('[data-trilha] li');
  var btnVoltar = dlg.querySelector('[data-voltar]');
  var erro = dlg.querySelector('[data-erro]');
  var campo = function (n) { return dlg.querySelector('[data-campo="' + n + '"]'); };

  var PERFIS = [
    { v: 'medico', t: 'Sou médico(a)', d: 'CRM, processo por erro médico, plantão, contratos', rot: 'Médico(a)' },
    { v: 'clinica', t: 'Tenho clínica ou consultório', d: 'Sócios, contratos, LGPD, publicidade, trabalhista', rot: 'Clínica' },
    { v: 'exterior', t: 'Me formei no exterior', d: 'Revalidação, Revalida, Mais Médicos, Médicos pelo Brasil', rot: 'Formado(a) no exterior' },
    { v: 'outros', t: 'Outro assunto', d: 'Cível, consumidor, trabalhista, administrativo', rot: 'Outros assuntos' }
  ];
  var MOTIVOS = {
    medico: [
      { v: 'crm', t: 'Notificação do CRM ou sindicância', n: 'laranja' },
      { v: 'processo', t: 'Processo ou ameaça de processo de paciente', n: 'laranja' },
      { v: 'plantao', t: 'Situação no plantão ou com a direção técnica', n: 'amarelo' },
      { v: 'contrato', t: 'Contrato com hospital, cooperativa ou como PJ', n: 'verde' },
      { v: 'preventivo', t: 'Prevenção: prontuário, consentimento, redes sociais', n: 'azul' }
    ],
    clinica: [
      { v: 'reclamacao', t: 'Reclamação de paciente, processo ou fiscalização', n: 'laranja' },
      { v: 'socios', t: 'Conflito ou mudança entre sócios', n: 'amarelo' },
      { v: 'contratos', t: 'Contratos com médicos e equipe', n: 'verde' },
      { v: 'lgpd', t: 'LGPD, prontuário e documentos', n: 'verde' },
      { v: 'publicidade', t: 'Publicidade e redes sociais', n: 'verde' },
      { v: 'checkup', t: 'Revisão geral da clínica (check-up)', n: 'azul' }
    ],
    exterior: [
      { v: 'revalida', t: 'Revalida', n: 'amarelo' },
      { v: 'universidade', t: 'Revalidação em universidade pública', n: 'amarelo' },
      { v: 'programa', t: 'Mais Médicos ou Médicos pelo Brasil', n: 'amarelo' },
      { v: 'registro', t: 'Inscrição no CRM', n: 'verde' }
    ],
    outros: [
      { v: 'civel', t: 'Cível', n: 'verde' },
      { v: 'consumidor', t: 'Consumidor', n: 'verde' },
      { v: 'trabalhista', t: 'Trabalhista', n: 'verde' },
      { v: 'administrativo', t: 'Administrativo', n: 'verde' }
    ]
  };
  var PRAZOS = [
    { v: 'curto', t: 'Sim, termina em até 5 dias', d: 'Citação, intimação, audiência ou edital com data próxima', n: 'vermelho' },
    { v: 'longo', t: 'Sim, termina depois disso', d: 'Já existe uma data, mas há algum tempo', n: 'laranja' },
    { v: 'incerto', t: 'Não sei se há prazo', d: 'Recebi um documento e não sei o que significa', n: 'amarelo' },
    { v: 'sem', t: 'Não há prazo', d: 'Quero me organizar ou revisar algo', n: null }
  ];
  var NIVEIS = {
    vermelho: { cor: '#C23B2E', nome: 'Vermelho', desc: 'emergência', txt: 'Prazo curto: o caso precisa de análise imediata.' },
    laranja: { cor: '#D5742A', nome: 'Laranja', desc: 'muito urgente', txt: 'Há prazo, processo ou procedimento em andamento.' },
    amarelo: { cor: '#E2BC3C', nome: 'Amarelo', desc: 'urgente', txt: 'Situação em andamento, ainda sem prazo definido.' },
    verde: { cor: '#3E8A57', nome: 'Verde', desc: 'pouco urgente', txt: 'Revisão ou ajuste, sem conflito aberto.' },
    azul: { cor: '#2E67A8', nome: 'Azul', desc: 'não urgente', txt: 'Orientação preventiva.' }
  };
  var ORDEM = ['azul', 'verde', 'amarelo', 'laranja', 'vermelho'];
  var ETAPAS = ['perfil', 'motivo', 'prazo', 'contato', 'fim'];

  var st = {};
  var etapa = 'perfil';
  var gatilho = null;
  var escritas = {};

  function achar(lista, v) { for (var i = 0; i < lista.length; i++) if (lista[i].v === v) return lista[i]; return null; }
  function maior(a, b) { if (!a) return b; if (!b) return a; return ORDEM.indexOf(a) >= ORDEM.indexOf(b) ? a : b; }

  function nivelAtual() {
    var m = st.perfil && st.motivo ? achar(MOTIVOS[st.perfil], st.motivo) : null;
    var base = m ? m.n : null;
    var p = st.prazo ? achar(PRAZOS, st.prazo) : null;
    if (!p) return base;
    if (p.v === 'curto') return 'vermelho';
    return maior(base, p.n);
  }

  /* impressão na pulseira, letra por letra */
  function imprime(nome, texto) {
    var el = campo(nome);
    if (!el) return;
    clearInterval(escritas[nome]);
    if (reduz || !texto) { el.textContent = texto || ''; return; }
    var i = 0;
    el.textContent = '';
    escritas[nome] = setInterval(function () {
      i += 1;
      el.textContent = texto.slice(0, i);
      if (i >= texto.length) clearInterval(escritas[nome]);
    }, 16);
  }

  function pintaBanda() {
    var n = nivelAtual();
    if (!n) {
      banda.removeAttribute('data-nivel');
      banda.style.setProperty('--c', '#C9C4BB');
      corTxt.textContent = 'a classificar';
      return;
    }
    var info = NIVEIS[n];
    banda.setAttribute('data-nivel', n);
    banda.style.setProperty('--c', info.cor);
    corTxt.innerHTML = info.nome + '<br><span style="font-weight:400">' + info.desc + '</span>';
  }

  function codigoDeBarras(seed) {
    barras.innerHTML = '';
    var s = String(seed);
    var x = 0;
    for (var i = 0; i < 24; i++) {
      var d = parseInt(s.charAt(i % s.length), 10) || 1;
      var w = 1 + ((d + i) % 3);
      var b = document.createElement('i');
      b.style.width = w + 'px';
      b.style.marginRight = (1 + ((d * 7 + i) % 3)) + 'px';
      barras.appendChild(b);
      x += w;
    }
  }

  function botaoOpcao(o, grupo, selecionado) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pul__op';
    b.setAttribute('aria-pressed', selecionado ? 'true' : 'false');
    if (grupo === 'prazo' && o.n) b.style.setProperty('--c', NIVEIS[o.n].cor);
    var tx = document.createElement('span');
    var forte = document.createElement('strong');
    forte.textContent = o.t;
    tx.appendChild(forte);
    if (o.d) {
      var peq = document.createElement('small');
      peq.textContent = o.d;
      tx.appendChild(peq);
    }
    b.appendChild(tx);
    b.addEventListener('click', function () { escolhe(grupo, o); });
    return b;
  }

  function montaOpcoes(grupo) {
    var box = dlg.querySelector('[data-opcoes="' + grupo + '"]');
    box.innerHTML = '';
    var lista = grupo === 'perfil' ? PERFIS : grupo === 'motivo' ? (MOTIVOS[st.perfil] || []) : PRAZOS;
    lista.forEach(function (o) { box.appendChild(botaoOpcao(o, grupo, st[grupo] === o.v)); });
  }

  function escolhe(grupo, o) {
    st[grupo] = o.v;
    if (grupo === 'perfil') {
      if (st.motivo && !achar(MOTIVOS[o.v], st.motivo)) st.motivo = null;
      imprime('perfil', o.rot);
      if (!st.motivo) imprime('motivo', '');
    }
    if (grupo === 'motivo') imprime('motivo', o.t);
    if (grupo === 'prazo') imprime('prazo', o.v === 'sem' ? 'Sem prazo' : o.v === 'incerto' ? 'Prazo incerto' : o.v === 'curto' ? 'Prazo em até 5 dias' : 'Prazo maior');
    montaOpcoes(grupo);
    pintaBanda();
    setTimeout(function () { vaiPara(ETAPAS[ETAPAS.indexOf(grupo) + 1]); }, reduz ? 0 : 240);
  }

  function vaiPara(nova) {
    etapa = nova;
    var idx = ETAPAS.indexOf(nova);
    dlg.querySelectorAll('[data-etapa]').forEach(function (el) { el.hidden = el.getAttribute('data-etapa') !== nova; });
    trilha.forEach(function (li, i) {
      li.classList.toggle('is-feita', i < idx);
      li.classList.toggle('is-atual', i === idx);
    });
    btnVoltar.hidden = idx === 0 || nova === 'fim';
    if (nova === 'perfil' || nova === 'motivo' || nova === 'prazo') {
      montaOpcoes(nova);
      var primeiro = dlg.querySelector('[data-etapa="' + nova + '"] .pul__op[aria-pressed="true"]') || dlg.querySelector('[data-etapa="' + nova + '"] .pul__op');
      if (primeiro) primeiro.focus({ preventScroll: true });
    }
    if (nova === 'contato') {
      var n = form.elements.nome;
      setTimeout(function () { n.focus({ preventScroll: true }); }, 60);
    }
  }

  btnVoltar.addEventListener('click', function () {
    var idx = ETAPAS.indexOf(etapa);
    if (idx > 0) vaiPara(ETAPAS[idx - 1]);
  });

  /* máscara de telefone */
  form.elements.fone.addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '').slice(0, 13);
    if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
    var f = d;
    if (d.length > 2) f = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 6) f = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    e.target.value = f;
  });
  form.elements.nome.addEventListener('input', function (e) { imprime('nome', e.target.value.trim()); });

  function mensagem() {
    var p = achar(PERFIS, st.perfil);
    var m = st.perfil ? achar(MOTIVOS[st.perfil], st.motivo) : null;
    var z = achar(PRAZOS, st.prazo);
    var n = NIVEIS[nivelAtual()] || NIVEIS.azul;
    var linhas = [
      'Olá! Vim pelo site do Chaves & Firmino.',
      'Ficha: ' + st.ficha,
      'Nome: ' + st.nome,
      'Perfil: ' + (p ? p.rot : '-'),
      'Assunto: ' + (m ? m.t : '-'),
      'Prazo: ' + (z ? z.t : '-'),
      'Estado: ' + st.uf,
      'Classificação no site: ' + n.nome + ' (' + n.desc + ')'
    ];
    if (st.extra) linhas.push('', st.extra);
    return linhas.join('\n');
  }

  function linkWhats(txt) {
    var num = String(cfg.CF_WHATSAPP || '').replace(/\D/g, '');
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(txt);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = form.elements;
    var nome = el.nome.value.trim();
    var fone = el.fone.value.replace(/\D/g, '');
    var uf = el.uf.value;
    var falta = [];
    [el.nome, el.fone, el.uf].forEach(function (c) { c.removeAttribute('aria-invalid'); });
    if (nome.length < 2) { falta.push('seu nome'); el.nome.setAttribute('aria-invalid', 'true'); }
    var foneOk = uf === 'Exterior' ? fone.length >= 8 : (fone.length === 10 || fone.length === 11);
    if (!foneOk) { falta.push('um WhatsApp com DDD'); el.fone.setAttribute('aria-invalid', 'true'); }
    if (!uf) { falta.push('o estado'); el.uf.setAttribute('aria-invalid', 'true'); }
    if (!el.aceite.checked) falta.push('a autorização de uso dos dados');
    if (falta.length) {
      erro.textContent = 'Falta informar ' + falta.join(', ').replace(/, ([^,]*)$/, ' e $1') + '.';
      return;
    }
    erro.textContent = '';
    st.nome = nome; st.fone = fone; st.uf = uf;

    var txt = mensagem();
    var url = linkWhats(txt);
    window.open(url, '_blank', 'noopener');

    if (cfg.CF_LEAD_ENDPOINT) {
      try {
        fetch(cfg.CF_LEAD_ENDPOINT, {
          method: 'POST', mode: 'no-cors', keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            origem: 'site', ficha: st.ficha, nome: st.nome, whatsapp: st.fone, uf: st.uf,
            perfil: st.perfil, assunto: st.motivo, prazo: st.prazo, classificacao: nivelAtual(),
            extra: st.extra || '', pagina: location.href, data: new Date().toISOString()
          })
        });
      } catch (err) { /* o WhatsApp já abriu; a cópia é opcional */ }
    }

    var n = NIVEIS[nivelAtual()] || NIVEIS.azul;
    banda.classList.add('is-fechada');
    dlg.querySelector('[data-fim-tit]').textContent = 'Prioridade ' + n.nome.toLowerCase() + ': ' + n.desc + '.';
    dlg.querySelector('[data-fim-txt]').textContent = n.txt + ' O WhatsApp abriu com o resumo da ficha ' + st.ficha + '. É só enviar a mensagem.';
    dlg.querySelector('[data-fim-link]').href = url;
    vaiPara('fim');
  });

  function abrir(preset) {
    preset = preset || {};
    st = { perfil: null, motivo: null, prazo: null, extra: preset.extra || '' };
    st.ficha = 'CF-' + String(Date.now()).slice(-5);
    form.reset();
    erro.textContent = '';
    banda.classList.remove('is-fechada');
    ['nome', 'perfil', 'motivo', 'prazo'].forEach(function (c) { imprime(c, ''); });
    campo('ficha').textContent = st.ficha;
    codigoDeBarras(Date.now());

    var inicio = 'perfil';
    var p = preset.perfil ? achar(PERFIS, preset.perfil) : null;
    if (p) {
      st.perfil = p.v;
      inicio = 'motivo';
      setTimeout(function () { imprime('perfil', p.rot); }, 200);
      var m = preset.motivo ? achar(MOTIVOS[p.v], preset.motivo) : null;
      if (m) {
        st.motivo = m.v;
        inicio = 'prazo';
        setTimeout(function () { imprime('motivo', m.t); }, 420);
      }
    }
    pintaBanda();
    gatilho = document.activeElement;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.body.classList.add('pul-aberto');
    vaiPara(inicio);
  }

  function fechar() {
    if (dlg.open) dlg.close();
  }
  dlg.addEventListener('close', function () {
    document.body.classList.remove('pul-aberto');
    Object.keys(escritas).forEach(function (k) { clearInterval(escritas[k]); });
    if (gatilho && gatilho.focus) gatilho.focus({ preventScroll: true });
  });
  dlg.querySelector('[data-pul-fechar]').addEventListener('click', fechar);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) fechar(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pulseira]');
    if (!b) return;
    e.preventDefault();
    abrir({ perfil: b.getAttribute('data-perfil'), motivo: b.getAttribute('data-motivo') });
  });

  CF.abrirPulseira = abrir;
  CF.fecharPulseira = fechar;

  if (/[?&]contato\b/.test(location.search)) setTimeout(function () { abrir(); }, 400);
})();
