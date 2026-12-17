# Chaves & Firmino · proposta de site

Proposta de site para a **Chaves & Firmino Advogados Associados** (Brasília e Caruaru), com foco em direito médico do lado do médico e da clínica. Site estático: HTML, CSS e JavaScript puro, sem build e sem bibliotecas.

No ar em https://guleite.github.io/chaves-firmino/ (GitHub Pages, branch main). A página tem noindex e o robots.txt bloqueia buscadores, porque é uma proposta.

## Como abrir

Qualquer servidor estático na pasta serve. Exemplo:

```
npx http-server@14.1.1 . -p 5218 -c-1
```

- `?contato` no endereço abre o popup direto.
- Fontes do Google: Bellefair (títulos) e Albert Sans (texto).

## Estrutura

- `index.html`: a página.
- `privacidade.html`: política de privacidade (LGPD).
- `assets/css/style.css`: estilos.
- `assets/js/config.js`: número do WhatsApp e endpoint opcional de leads.
- `assets/js/main.js`: régua do hero, níveis de prevenção, rito do CRM, check-up da clínica e menu.
- `assets/js/pulseira.js`: popup "Classificação do seu caso".
- `assets/img/`: fotos em webp (`hero/` tem as 9 cenas em versão desktop e celular), `og.jpg` para compartilhamento.
- `favicon.svg`: monograma CF redesenhado em vetor a partir do logo.

## Seções

1. **Hero "Um dia na saúde".** Título em duas linhas largas e, embaixo, a faixa "Um dia na saúde" com o convite para arrastar, setas e contador. Uma régua de 24 horas, das 07h às 07h, passa por nove situações reais da rotina médica (troca de plantão, segunda opinião, antes e depois nas redes, exame ocupacional, saída de sócio, esclarecimento informal, WhatsApp do paciente, BAM de madrugada, prontuário no fim do plantão). No desktop cada situação aparece em três colunas: hora e lugar, a fala, a resposta com a norma. As nove ocupam a mesma célula, então a altura do hero nunca muda. Cada uma tem foto própria e a luz muda com a hora. A régua avança sozinha a cada 7 segundos, para quando o visitante mexe e marca "agora" na hora local dele. Funciona com mouse, toque, setas na tela e setas do teclado.
2. **O escritório.** Os sócios, a história desde 2017 e as duas sedes.
3. **Prevenção em quatro níveis.** Primária, secundária, terciária e quaternária, o vocabulário da própria medicina. Abre no hover ou no clique; no celular vira sanfona.
4. **Para médicos.** As cinco sanções da Lei 3.268/1957 em barras, o rito do processo ético no CRM com linha que avança na rolagem e a esteira de serviços (ver abaixo).
5. **Para clínicas.** Check-up jurídico de 8 perguntas (Sim, Não, Não sei) com resultado na hora. O botão leva o resultado para o popup. Depois, a esteira de serviços da clínica.
6. **Formados no exterior.** Revalidação, Revalida, inscrição no CRM, Mais Médicos e Médicos pelo Brasil.
7. **Outras áreas.** Cível, consumidor, trabalhista e administrativo.
8. **Equipe.** Sócios com bio e Instagram, e o time.
9. **Dúvidas.** Seis perguntas frequentes.
10. **Contato.** Endereços de Brasília e Caruaru, e-mail e Instagram.

## Esteiras de serviços

Médicos (8 cards) e clínicas (9 cards). A esteira fica presa na tela e os cards andam na horizontal enquanto a página rola: os que chegam pela direita entram inclinados e assentam, os que saem pela esquerda recuam. Cada card tem ícone, descrição, "Quando chamar" e o botão "Falar sobre isso", que abre o popup com perfil e assunto já marcados. Embaixo há uma barra de progresso, o contador, setas e o botão geral.

- No celular cabe um card por vez; quando a rolagem para entre dois, o mais próximo assenta.
- Em celular baixo o botão geral sai da esteira (cada card tem o seu e há o botão flutuante).
- Se a esteira não couber na altura da tela, ou com movimento reduzido no sistema, ela vira uma faixa que desliza para o lado.
- Ícones: símbolos `s-*` no sprite SVG do topo do `index.html`.

## Popup "Classificação do seu caso"

A triagem do pronto-socorro aplicada ao caso jurídico. Cada resposta é impressa numa pulseira de identificação, com número de ficha, código de barras e a cor da escala de Manchester:

| Cor | Quando |
|---|---|
| Vermelho, emergência | Prazo em até 5 dias |
| Laranja, muito urgente | CRM, processo de paciente ou prazo mais longo |
| Amarelo, urgente | Plantão, sócios, revalidação ou "não sei se há prazo" |
| Verde, pouco urgente | Contratos, LGPD, publicidade, outras áreas |
| Azul, não urgente | Prevenção e check-up |

São quatro passos: perfil, assunto (muda conforme o perfil), prazo e contato. No fim, o WhatsApp abre com o resumo e o número da ficha. Qualquer botão com `data-pulseira` abre o popup; `data-perfil` e `data-motivo` pulam etapas.

## O que trocar antes de publicar de verdade

| Onde | O quê |
|---|---|
| `assets/js/config.js` → `CF_WHATSAPP` | Número que recebe as mensagens (hoje: 55 61 8225-4312, do "Fale conosco" do Instagram) |
| `assets/js/config.js` → `CF_LEAD_ENDPOINT` | Opcional: URL que recebe o lead em JSON (CRM, Apps Script). Vazio = só WhatsApp |
| `index.html` → `robots` e `robots.txt` | Tirar o `noindex` e o `Disallow` quando for ao ar |

Depois de editar CSS ou JS, suba o `?v=` nos links do `index.html` e do `privacidade.html` para furar o cache.

## Publicidade na advocacia

A página segue o Provimento 205/2021 da OAB: sem depoimentos, sem resultados, sem preços e sem promessa de êxito. As situações do hero são informativas e citam a norma de cada caso.

## Créditos das imagens

- Fotos dos sócios e da equipe: material do próprio escritório.
- Demais fotos: Unsplash (licença Unsplash).
