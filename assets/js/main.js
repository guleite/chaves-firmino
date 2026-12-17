/* Chaves & Firmino: interações da página.
   Hero "Um dia na saúde": régua de 24 h (07h a 07h) que troca a foto, a luz e a situação.
   Também: topo, menu, níveis de prevenção, rito do processo ético, check-up da clínica e esteiras de cards. */
(function () {
  'use strict';
  var CF = window.CF = window.CF || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- Topo, menu e botão flutuante ---------- */
  var topo = $('[data-topo]');
  var flut = $('[data-flutuante]');
  var hero = $('#inicio');
  var btnMenu = $('[data-abre-menu]');
  var menu = $('#menu');

  function noScroll() {
    var y = window.scrollY;
    topo.classList.toggle('is-solido', y > 40);
    flut.classList.toggle('is-visivel', y > hero.offsetHeight * 0.72);
  }
  window.addEventListener('scroll', noScroll, { passive: true });
  noScroll();

  function menuAberto(ab) {
    btnMenu.setAttribute('aria-expanded', ab ? 'true' : 'false');
    menu.classList.toggle('is-aberto', ab);
    topo.classList.toggle('menu-aberto', ab);
    document.body.style.overflow = ab ? 'hidden' : '';
  }
  btnMenu.addEventListener('click', function () { menuAberto(btnMenu.getAttribute('aria-expanded') !== 'true'); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menuAberto(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-aberto')) menuAberto(false); });

  if ('IntersectionObserver' in window) {
    var links = {};
    $$('a', menu).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var obsMenu = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        var a = links[en.target.id];
        if (a && en.isIntersecting) {
          $$('a', menu).forEach(function (x) { x.classList.remove('is-atual'); });
          a.classList.add('is-atual');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) obsMenu.observe(s); });
  }

  /* ---------- Hero: um dia na saúde ---------- */
  (function dia() {
    var DIA = 1440, INICIO = 420; /* a régua começa às 07:00 */
    var rel = function (m) { return ((m - INICIO) % DIA + DIA) % DIA; };
    var hora = function (t) {
      var m = Math.floor(((t % DIA) + INICIO) % DIA);
      return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    };

    var fotosBox = $('[data-fotos]');
    var luz = $('[data-luz]');
    var regua = $('[data-regua]');
    var trilho = $('[data-trilho]');
    var marca = $('[data-marca]');
    var marcaHora = $('[data-marca-hora]');
    var agora = $('[data-agora]');
    var conta = $('[data-conta]');

    var itens = $$('[data-situacoes] li').map(function (li) {
      return { li: li, t: rel(+li.getAttribute('data-min')), img: li.getAttribute('data-img'),
        perfil: li.getAttribute('data-perfil'), motivo: li.getAttribute('data-motivo'),
        lugar: $('.nota__lugar', li).textContent };
    }).sort(function (a, b) { return a.t - b.t; });

    /* fotos: uma <picture> por situação, carregadas sob demanda */
    itens.forEach(function (it) {
      var pic = document.createElement('picture');
      var src = document.createElement('source');
      src.media = '(max-width: 760px)';
      var img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      pic.appendChild(src);
      pic.appendChild(img);
      fotosBox.appendChild(pic);
      it.pic = pic; it.src = src; it.imgEl = img;
    });
    function prepara(i) {
      var it = itens[(i + itens.length) % itens.length];
      if (it.imgEl.getAttribute('src')) return;
      it.src.srcset = 'assets/img/hero/' + it.img + '-m.webp';
      it.imgEl.src = 'assets/img/hero/' + it.img + '-d.webp';
    }

    /* régua: horas, rótulos e pontos */
    for (var h = 0; h <= 24; h++) {
      var left = (h / 24 * 100) + '%';
      if (h < 24) {
        var tk = document.createElement('span');
        tk.className = 'regua__tick' + (h % 3 === 0 ? ' regua__tick--hora' : '');
        tk.style.left = left;
        trilho.appendChild(tk);
      }
      if (h % 3 === 0) {
        var rot = document.createElement('span');
        rot.className = 'regua__rot';
        rot.style.left = left;
        rot.style.transform = h === 0 ? 'none' : h === 24 ? 'translateX(-100%)' : 'translateX(-50%)';
        rot.textContent = String((7 + h) % 24).padStart(2, '0') + 'h';
        trilho.appendChild(rot);
      }
    }
    itens.forEach(function (it) {
      var p = document.createElement('span');
      p.className = 'regua__ponto';
      p.setAttribute('aria-hidden', 'true');
      p.style.left = (it.t / DIA * 100) + '%';
      trilho.appendChild(p);
      it.ponto = p;
    });

    /* luz do dia: cor sobreposta à foto conforme a hora */
    var LUZ = [
      [0, [236, 168, 92, .16]], [180, [255, 236, 200, .05]], [360, [255, 255, 255, 0]],
      [560, [214, 150, 84, .12]], [720, [52, 62, 110, .30]], [900, [12, 20, 42, .46]],
      [1200, [6, 10, 26, .55]], [1380, [90, 70, 110, .26]], [1440, [236, 168, 92, .16]]
    ];
    function corDaLuz(t) {
      t = ((t % DIA) + DIA) % DIA;
      for (var i = 0; i < LUZ.length - 1; i++) {
        var a = LUZ[i], b = LUZ[i + 1];
        if (t >= a[0] && t <= b[0]) {
          var k = (t - a[0]) / (b[0] - a[0]);
          var c = a[1].map(function (v, j) { return v + (b[1][j] - v) * k; });
          return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + c[3].toFixed(3) + ')';
        }
      }
      return 'transparent';
    }

    var tempo = 0, ativo = -1;
    function situacaoEm(t) {
      t = ((t % DIA) + DIA) % DIA;
      var idx = 0;
      for (var i = 0; i < itens.length; i++) if (itens[i].t <= t) idx = i;
      return idx;
    }

    function ativa(i) {
      if (i === ativo) return;
      ativo = i;
      itens.forEach(function (it, j) {
        var on = j === i;
        it.li.classList.toggle('is-ativa', on);
        it.pic.classList.toggle('is-ativa', on);
        it.ponto.classList.toggle('is-ativo', on);
      });
      prepara(i); prepara(i + 1);
      if (conta) conta.textContent = (i + 1) + ' de ' + itens.length;
    }

    function desenha(t) {
      tempo = t;
      var tt = ((t % DIA) + DIA) % DIA;
      var pct = (t >= DIA ? 100 : tt / DIA * 100);
      marca.style.left = pct + '%';
      marca.style.setProperty('--p', (pct / 100).toFixed(4));
      marcaHora.textContent = hora(t);
      luz.style.backgroundColor = corDaLuz(t);
      regua.setAttribute('aria-valuenow', Math.round(tt));
      regua.setAttribute('aria-valuetext', hora(t) + ', ' + itens[situacaoEm(t)].lugar);
      ativa(situacaoEm(t));
    }

    var anim = null;
    function anima(alvo, dur, depois) {
      cancelAnimationFrame(anim);
      if (reduz) { desenha(alvo % DIA); if (depois) depois(); return; }
      var de = tempo, t0 = performance.now();
      dur = dur || clamp(Math.abs(alvo - de) * 1.4, 500, 1700);
      (function passo(agoraMs) {
        var k = clamp((agoraMs - t0) / dur, 0, 1);
        var e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        desenha(de + (alvo - de) * e);
        if (k < 1) anim = requestAnimationFrame(passo);
        else { if (alvo >= DIA) desenha(alvo % DIA); if (depois) depois(); }
      })(t0);
    }
    function irPara(i, auto) {
      i = (i + itens.length) % itens.length;
      var alvo = itens[i].t;
      if (auto && alvo < tempo) alvo += DIA; /* da madrugada volta à manhã seguindo o relógio */
      prepara(i);
      anima(alvo);
    }

    /* arrastar e tocar na régua */
    var ultimaMao = 0, arrasto = null;
    function tempoDoX(x) {
      var r = regua.getBoundingClientRect();
      return clamp((x - r.left) / r.width, 0, 1) * (DIA - 1);
    }
    function mexeu() { ultimaMao = Date.now(); hero.classList.add('is-tocada'); }
    regua.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      mexeu();
      cancelAnimationFrame(anim);
      arrasto = { x: e.clientX, moveu: false };
      regua.setPointerCapture(e.pointerId);
      regua.classList.add('is-arrastando');
    });
    regua.addEventListener('pointermove', function (e) {
      if (!arrasto) return;
      if (Math.abs(e.clientX - arrasto.x) > 4) arrasto.moveu = true;
      if (arrasto.moveu) desenha(tempoDoX(e.clientX));
    });
    function solta(e) {
      if (!arrasto) return;
      regua.classList.remove('is-arrastando');
      if (!arrasto.moveu) {
        var t = tempoDoX(e.clientX), perto = 0, dist = Infinity;
        itens.forEach(function (it, i) { var d = Math.abs(it.t - t); if (d < dist) { dist = d; perto = i; } });
        irPara(perto);
      } else {
        anima(itens[situacaoEm(tempo)].t, 450);
      }
      arrasto = null;
      mexeu();
    }
    regua.addEventListener('pointerup', solta);
    regua.addEventListener('pointercancel', solta);
    regua.addEventListener('keydown', function (e) {
      var k = e.key, i = ativo;
      if (k === 'ArrowRight' || k === 'ArrowUp' || k === 'PageUp') i += 1;
      else if (k === 'ArrowLeft' || k === 'ArrowDown' || k === 'PageDown') i -= 1;
      else if (k === 'Home') i = 0;
      else if (k === 'End') i = itens.length - 1;
      else return;
      e.preventDefault();
      mexeu();
      irPara(i);
    });

    /* setas: situação anterior e próxima */
    $$('[data-seta]').forEach(function (b) {
      b.addEventListener('click', function () {
        mexeu();
        irPara(ativo + Number(b.getAttribute('data-seta')), Number(b.getAttribute('data-seta')) > 0);
      });
    });

    $('[data-nota-cta]').addEventListener('click', function () {
      var it = itens[ativo];
      if (CF.abrirPulseira) CF.abrirPulseira({ perfil: it.perfil, motivo: it.motivo });
    });

    /* marcador "agora" com a hora do visitante */
    function marcaAgora() {
      var d = new Date();
      var t = rel(d.getHours() * 60 + d.getMinutes());
      agora.style.left = (t / DIA * 100) + '%';
      agora.style.setProperty('--p', (t / DIA).toFixed(4));
      agora.querySelector('b').textContent = 'agora';
      return t;
    }
    var tAgora = marcaAgora();
    setInterval(marcaAgora, 60000);

    /* começa na situação da hora atual */
    var inicial = situacaoEm(tAgora);
    prepara(inicial);
    desenha(itens[inicial].t);

    /* passa sozinho pelas horas enquanto ninguém mexe */
    var heroVisivel = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { heroVisivel = en[0].isIntersecting; }, { threshold: .25 }).observe(hero);
    }
    function ciclo() {
      setTimeout(function () {
        var pulAberto = document.body.classList.contains('pul-aberto');
        if (!reduz && heroVisivel && !document.hidden && !arrasto && !pulAberto && Date.now() - ultimaMao > 14000) irPara(ativo + 1, true);
        ciclo();
      }, 7000);
    }
    ciclo();

    window.addEventListener('load', function () {
      setTimeout(function () { itens.forEach(function (it, i) { prepara(i); }); }, 1500);
    });

    CF.dia = { irPara: irPara, desenha: desenha, itens: itens };
  })();

  /* ---------- Níveis de prevenção ---------- */
  (function niveis() {
    var lista = $$('[data-niveis] .nivel');
    var hoverOk = window.matchMedia('(hover: hover) and (min-width: 961px)');
    var espera;
    function abre(alvo) {
      lista.forEach(function (n) {
        var on = n === alvo;
        n.classList.toggle('is-ativo', on);
        $('.nivel__cab', n).setAttribute('aria-expanded', on ? 'true' : 'false');
      });
    }
    lista.forEach(function (n) {
      var cab = $('.nivel__cab', n);
      cab.addEventListener('click', function () {
        if (!hoverOk.matches && n.classList.contains('is-ativo')) { n.classList.remove('is-ativo'); cab.setAttribute('aria-expanded', 'false'); return; }
        abre(n);
      });
      n.addEventListener('mouseenter', function () {
        if (!hoverOk.matches) return;
        clearTimeout(espera);
        espera = setTimeout(function () { abre(n); }, 140);
      });
      n.addEventListener('mouseleave', function () { clearTimeout(espera); });
    });
  })();

  /* ---------- Rito do processo ético, penas e faixa com paralaxe ---------- */
  (function rito() {
    var box = $('[data-rito]');
    var passos = $$('.passo', box);
    var faixa = $('.medicos__faixa img');
    var penas = $('.penas');
    var pedido = false;
    function atualiza() {
      pedido = false;
      var vh = window.innerHeight;
      var r = box.getBoundingClientRect();
      var centro = vh * 0.55;
      var max = r.height - 40;
      box.style.setProperty('--prog', clamp(centro - r.top - 8, 0, max) + 'px');
      passos.forEach(function (p) {
        p.classList.toggle('is-feito', p.getBoundingClientRect().top + 14 < centro);
      });
      if (faixa && !reduz) {
        var fr = faixa.parentNode.getBoundingClientRect();
        if (fr.bottom > 0 && fr.top < vh) faixa.style.setProperty('--py', ((fr.top + fr.height / 2 - vh / 2) * -0.09).toFixed(1) + 'px');
      }
    }
    window.addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(atualiza); } }, { passive: true });
    window.addEventListener('resize', atualiza);
    atualiza();
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { penas.classList.add('is-visivel'); o.disconnect(); }
      }, { threshold: .4 });
      o.observe(penas);
    } else penas.classList.add('is-visivel');
  })();

  /* ---------- Check-up jurídico da clínica ---------- */
  (function checkup() {
    var box = $('[data-checkup]');
    if (!box) return;
    var itens = $$('.checkup__lista li', box);
    var barra = $('[data-barra]', box);
    var placar = $('[data-placar]', box);
    var falhas = $('[data-falhas]', box);
    var envia = $('[data-checkup-envia]', box);
    var OPC = [['sim', 'Sim'], ['nao', 'Não'], ['naosei', 'Não sei']];

    itens.forEach(function (li, i) {
      var seg = document.createElement('div');
      seg.className = 'seg';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', 'Resposta à pergunta ' + (i + 1));
      OPC.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-v', o[0]);
        b.setAttribute('aria-pressed', 'false');
        b.textContent = o[1];
        b.addEventListener('click', function () {
          li.setAttribute('data-r', o[0]);
          $$('button', seg).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          atualiza();
        });
        seg.appendChild(b);
      });
      li.appendChild(seg);
      barra.appendChild(document.createElement('i'));
    });

    function atualiza() {
      var resp = 0, sim = 0, lista = [];
      itens.forEach(function (li, i) {
        var r = li.getAttribute('data-r');
        barra.children[i].setAttribute('data-r', r || '');
        if (!r) return;
        resp += 1;
        if (r === 'sim') sim += 1;
        else lista.push(li.getAttribute('data-falha') + (r === 'naosei' ? ' (não sabe)' : ''));
      });
      if (!resp) placar.textContent = 'Responda às perguntas para ver o resultado.';
      else if (resp < itens.length) placar.textContent = sim + ' de ' + itens.length + ' em dia até agora. Faltam ' + (itens.length - resp) + '.';
      else if (sim === itens.length) placar.textContent = 'Tudo em dia. Vale revisar uma vez por ano.';
      else placar.textContent = sim + ' de ' + itens.length + ' em dia. ' + lista.length + (lista.length > 1 ? ' pontos pedem atenção.' : ' ponto pede atenção.');

      falhas.innerHTML = '';
      lista.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; falhas.appendChild(li); });
      envia.disabled = resp < 4;
      envia.dataset.resumo = 'Check-up do site: ' + sim + ' de ' + itens.length + ' em dia (' + resp + ' respondidas).' + (lista.length ? '\nPontos de atenção:\n- ' + lista.join('\n- ') : '');
    }

    envia.addEventListener('click', function () {
      if (CF.abrirPulseira) CF.abrirPulseira({ perfil: 'clinica', motivo: 'checkup', extra: envia.dataset.resumo });
    });
  })();

  /* ---------- Esteiras de cards (médicos e clínicas) ----------
     A esteira fica presa na tela e o trilho anda na horizontal enquanto a página rola.
     Os cards que chegam pela direita entram inclinados e assentam; os que saem pela esquerda recuam.
     Se a tela for baixa demais ou o movimento estiver reduzido, vira uma faixa que desliza para o lado. */
  $$('[data-esteira]').forEach(function (es) {
    var fixo = $('.esteira__fixo', es);
    var janela = $('[data-esteira-janela]', es);
    var trilho = $('[data-esteira-trilho]', es);
    var cards = $$('.card', trilho);
    var barra = $('[data-esteira-barra]', es);
    var conta = $('[data-esteira-conta]', es);
    var dica = $('.esteira__dica', es);
    var setas = $$('[data-esteira-seta]', es);
    var dicaRola = dica.textContent;
    var dicaDesliza = dicaRola.replace('Role a página para passar pelas', 'Deslize para o lado para ver as');
    var presa = false, curso = 0, visivel = 0, limite = 0, passo = 1, larg = 0, alt = 0, pedido = false, timerAssenta = 0;

    function medir() {
      larg = window.innerWidth; alt = window.innerHeight;
      es.classList.remove('is-pinada');
      es.style.height = '';
      trilho.style.transform = '';
      cards.forEach(function (c) { c.style.transform = ''; c.style.opacity = ''; });
      var st = getComputedStyle(janela);
      visivel = janela.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
      /* no celular cabe um card só: a inclinação começa na borda da tela, não na margem do conteúdo */
      limite = visivel < 700 ? visivel + parseFloat(st.paddingRight) : visivel;
      curso = Math.max(0, trilho.offsetWidth - visivel);
      passo = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
      presa = !reduz && curso > 0;
      if (presa) {
        es.classList.add('is-pinada');
        /* a esteira só fica presa se tudo couber na altura da tela */
        if (fixo.scrollHeight > fixo.clientHeight + 2) { es.classList.remove('is-pinada'); presa = false; }
      }
      if (presa) {
        curso = Math.max(0, trilho.offsetWidth - visivel);
        es.style.height = (fixo.offsetHeight + curso) + 'px';
      }
      dica.textContent = presa ? dicaRola : dicaDesliza;
      mover();
    }

    function progresso() {
      if (!curso) return 0;
      if (presa) return clamp(-es.getBoundingClientRect().top / curso, 0, 1);
      return clamp(janela.scrollLeft / curso, 0, 1);
    }

    function mover() {
      pedido = false;
      var p = progresso();
      var x = p * curso;
      if (presa) {
        /* o foco do teclado pode rolar a esteira por dentro: desfaz */
        if (janela.scrollLeft) janela.scrollLeft = 0;
        if (fixo.scrollTop || fixo.scrollLeft) { fixo.scrollTop = 0; fixo.scrollLeft = 0; }
        trilho.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
        cards.forEach(function (c) {
          var esq = c.offsetLeft - x;            /* posição do card dentro da área visível */
          var w = c.offsetWidth;
          var t, tf = '', op = '';
          if (esq < 0) {                          /* saindo pela esquerda */
            t = clamp((-esq - w * 0.2) / (w * 0.8), 0, 1);
            tf = 'scale(' + (1 - t * 0.08).toFixed(3) + ')';
            op = (1 - t * 0.7).toFixed(3);
          } else if (esq + w > limite) {         /* chegando pela direita */
            t = clamp((esq + w - limite) / (w * 1.3), 0, 1);
            tf = 'translateY(' + (t * 30).toFixed(1) + 'px) rotate(' + (t * 3.5).toFixed(2) + 'deg)';
            op = (1 - t * 0.35).toFixed(3);
          }
          c.style.transformOrigin = esq < 0 ? '100% 50%' : '0% 100%';
          c.style.transform = tf;
          c.style.opacity = op;
        });
      }
      barra.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      conta.textContent = (Math.round(p * (cards.length - 1)) + 1) + ' de ' + cards.length;
      setas[0].disabled = p <= 0.001;
      setas[1].disabled = p >= 0.999;
    }

    function pede() { if (!pedido) { pedido = true; requestAnimationFrame(mover); } }

    /* leva a esteira até o deslocamento x (em px do trilho) */
    function irPara(x, suave) {
      x = clamp(x, 0, curso);
      if (presa) {
        var topoEs = es.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: topoEs + x, behavior: suave ? 'smooth' : 'instant' });
      } else {
        janela.scrollTo({ left: x, behavior: suave && !reduz ? 'smooth' : 'instant' });
      }
    }

    setas.forEach(function (b) {
      b.addEventListener('click', function () {
        var dir = Number(b.getAttribute('data-esteira-seta'));
        var atual = progresso() * curso;
        irPara((Math.round(atual / passo) + dir) * passo, true);
      });
    });

    /* quem navega pelo teclado vê o card que recebeu o foco */
    trilho.addEventListener('focusin', function (e) {
      var c = e.target.closest('.card');
      if (!c || !presa) return;
      var x = progresso() * curso;
      if (c.offsetLeft < x) irPara(c.offsetLeft, false);
      else if (c.offsetLeft + c.offsetWidth > x + visivel) irPara(c.offsetLeft + c.offsetWidth - visivel, false);
    });

    window.addEventListener('scroll', function () {
      if (!presa) return;
      pede();
      /* em tela estreita, quando a rolagem para no meio de dois cards, o mais próximo assenta */
      if (visivel < 700) { clearTimeout(timerAssenta); timerAssenta = setTimeout(assenta, 180); }
    }, { passive: true });

    function assenta() {
      var p = progresso();
      if (p <= 0.001 || p >= 0.999) return;
      var x = p * curso;
      var alvo = Math.min(Math.round(x / passo) * passo, curso);
      if (curso - x < Math.abs(alvo - x)) alvo = curso;
      if (Math.abs(alvo - x) > 4) irPara(alvo, true);
    }
    janela.addEventListener('scroll', function () { if (!presa) pede(); }, { passive: true });
    window.addEventListener('resize', function () {
      /* a barra do navegador no celular muda a altura ao rolar: só remede se a mudança for grande */
      if (window.innerWidth !== larg || Math.abs(window.innerHeight - alt) > 140) medir();
    });
    window.addEventListener('load', medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    medir();
  });
})();
