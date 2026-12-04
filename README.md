# 🧸 Portfólio Fácil (protótipo)

App para professores criarem portfólios individuais de alunos a partir de fotos.
Roda inteiro no navegador: **as fotos e os dados não saem do computador**.

## Publicar no GitHub Pages
1. Crie um repositório novo (ex.: `portfolio-facil`) e envie **todos** os arquivos desta pasta.
2. Em *Settings → Pages*, escolha *Deploy from a branch → main → / (root)*.
3. Abra o endereço `https://SEU-USUARIO.github.io/portfolio-facil/`.

## Testar no próprio computador
Abrir o `index.html` com duplo clique **não funciona** (o navegador bloqueia os modelos de rosto).
Dentro da pasta, rode `python3 -m http.server 8000` e abra http://localhost:8000.

## O que tem
- Arquivo do aluno (portfólios por bimestre, duplicar para o próximo)
- 6 temas só de cores + 5 temáticos (Natal, Festa Junina, Primavera, Páscoa, Fundo do mar)
- Modelos de apresentação: padrão, calmo (poucos enfeites), alto contraste/letra grande
- Detecção de rostos no navegador + desfoque/pixelar/adesivo, com revisão obrigatória antes de baixar
- Reconhecimento do aluno nas fotos (conservador; na dúvida o rosto fica borrado) e ajuste de enquadramento (arrastar, zoom, girar)
- “Só desfocar fotos”: lote de fotos com rostos protegidos, sem montar portfólio (JPG ou ZIP)
- Modo claro e noturno
- Download em PDF, PowerPoint editável e imagens PNG
- Backup e restauração (arquivo .zip)

## Privacidade
- Dados ficam no IndexedDB do navegador (neste computador).
- Nenhuma foto é enviada a servidor. O GitHub guarda só o código.
- O desfoque é gravado na imagem exportada (não dá para desfazer no arquivo baixado).
- Detecção automática pode errar: sempre conferir cada foto na tela “Revisar rostos”.

## Bibliotecas (todas locais, na pasta `lib/`)
@vladmandic/face-api (detecção), jsPDF, PptxGenJS, JSZip. Fontes Fredoka e Nunito em `fonts/`.
