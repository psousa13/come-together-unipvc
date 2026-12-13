# Come Together: UNIPVC

Aplicação web fechada, só para membros da UniPVC, que junta os eventos e as comunidades do campus num único sítio.

Projeto da unidade curricular SIR 2026/27, Fases 2 (desenvolvimento incremental) e 3 (protótipo funcional para testes). Grupo PFSIR_G13.

| | |
|---|---|
| Cliente | https://come-together-unipvc-one.vercel.app |
| API | https://come-together-api.onrender.com/api/health |

O plano gratuito do Render adormece após inatividade: o primeiro pedido pode demorar cerca de 1 minuto.

## Problema

Resultados preliminares de um questionário a estudantes (n=13, 12 respostas da ESTG):

1. 77% já soube de um evento só depois de ele acontecer.
2. 62% raramente ou nunca sabe de eventos de outras escolas.
3. Os eventos estão espalhados por email institucional, Instagram, grupos de WhatsApp e cartazes.

A UniPVC tem 6 escolas em 4 concelhos.

## Solução

Princípio de produto: descoberta primeiro (mapa, filtros, avisos), parte social depois.

1. Mapa de eventos por campus (100% dos inquiridos acha-o útil).
2. Lista de eventos com filtros e «Eu vou».
3. Comunidades: núcleos, Tuna, clubes e Associação Académica.
4. Avaliações de 1 a 5 estrelas depois do evento.
5. Notificações em tempo real, configuráveis (77% receia excesso de notificações) e lembretes antes do evento.
6. Registo apenas com email institucional, sem anúncios.

## O Significado por detrás do nome

O nome **Come Together** é inspirado na música homónima dos **The Beatles**, lançada em 1969.

Mais do que uma referência musical, o nome representa a ideia central do projeto: aproximar pessoas.

No contexto do IPVC, isso significa ligar estudantes de diferentes escolas, polos e áreas de estudo, criando oportunidades para descobrir interesses em comum, participar em comunidades e partilhar experiências.

A aplicação procura tornar uma instituição geograficamente dispersa num espaço mais conectado, onde a distância entre escolas não seja uma barreira à interação e ao sentimento de pertença.

**Come Together não é apenas sobre descobrir o que acontece. É sobre aproximar as pessoas que fazem acontecer.**


## Identidade visual

A identidade visual do Come Together: UNIPVC inspira-se na cidade e na tradição de Viana do Castelo, procurando estabelecer uma ligação entre a aplicação e a identidade cultural da região.

A paleta cromática tem três referências principais:

1. **Azuis:** Representam o mar e a ligação histórica e geográfica de Viana do Castelo ao Atlântico.
2. **Vermelho:** Inspirado nos tons característicos dos trajes tradicionais de Viana do Castelo.
3. **Dourado:** Remete para os bordados, adornos e ourivesaria tradicionais associados à cultura minhota.

Os tons areia complementam a paleta, proporcionando equilíbrio e luminosidade à interface.

Desta forma, a aplicação procura combinar uma identidade visual contemporânea com elementos representativos do património cultural e geográfico da região.

## Funcionalidades implementadas

1. Registo e início de sessão com email institucional: código de 6 dígitos por email e sessão com JWT de 7 dias. Existe uma conta de administração.
2. Perfis: nome, username, foto, escola, tipo de membro (Estudante, Staff, Erasmus), curso e bio, tudo editável em «Editar perfil» (o curso depende da escola e não se aplica a Staff). Pesquisa de pessoas por nome ou username, seguir e deixar de seguir, listas de seguidores e seguidos. O perfil tem os separadores «Participações» (eventos já terminados a que a pessoa foi, com a avaliação que deu) e «Organizados» (eventos que organizou a título pessoal), 20 de cada vez.
3. Eventos: criar, listar com filtros (escola, texto, datas, origem, vistas Próximos, Eu vou, Meus e Passados), página do evento, «Eu vou» e cancelar. Os eventos oficiais são criados pela conta de administração.
4. Notificações em tempo real com Socket.IO: quando alguém marca «Eu vou» num evento teu, o sino mostra um contador de não lidas e a lista de notificações, que fica guardada na base de dados.
5. Definições e perfil: o perfil tem avatar, escola, curso e contadores de seguidores, e a engrenagem do separador Perfil abre as Definições, onde cada utilizador liga ou desliga os avisos de «Eu vou» e os lembretes de eventos. O botão voltar regressa sempre ao ecrã anterior.
6. Lembretes (RF41): cerca de 1 hora antes de um evento, quem marcou «Eu vou» recebe uma notificação na app, em tempo real se estiver ligado, desde que tenha os lembretes ligados nas Definições.
7. Denúncias e administração (RF37, parcial): qualquer membro pode denunciar um evento ou um perfil com um motivo. A conta de administração vê a fila de denúncias abertas, pode cancelar o evento denunciado e marca cada denúncia como resolvida ou ignorada.
8. Estados vazio, erro e carregamento nos ecrãs de eventos, notificações, perfil e comunidades.
9. Comunidades (RF27, RF28): criar comunidade (nome único de 3 a 40 caracteres, descrição até 80, pública ou privada), pesquisar, filtrar por «As minhas», entrar numa pública ou pedir para entrar numa privada, cancelar o pedido e sair. A comunidade pode ter foto. Quem cria fica administrador da comunidade e pode editar o nome, a descrição, a foto e a privacidade, aceitar ou recusar pedidos, promover e despromover administradores e remover membros. Numa comunidade privada, só os membros veem a lista de membros.
10. Eventos de comunidade (RF11) e seguir comunidades (RF07): os administradores de uma comunidade podem criar eventos em nome dela, abertos a todos ou só para membros. A página da comunidade mostra os próximos eventos e tem o botão Seguir para quem não é membro, com o número de seguidores. Nas listas e na página do evento aparece o nome da comunidade. Por baixo dos botões, uma frase explica a diferença: seguir mostra os eventos abertos no Início sem fazer parte; entrar torna o utilizador membro e dá acesso também aos eventos só para membros.
11. Mapa por campus (RF24): no separador Eventos, o botão «Mostrar mapa» abre um painel que desliza por cima da lista (a lista fica sempre visível) e «Esconder mapa» recolhe-o; a app lembra-se se o painel ficou aberto. O mapa é real (OpenStreetMap), centrado na escola do utilizador, com botões para cada uma das 6 escolas e para ver todas. A cor do pin indica a origem (oficial, membro ou comunidade) e o cadeado indica os eventos só para membros. Ao criar um evento pode marcar-se o local exato no mapa; sem marcação, o evento aparece no campus da sua escola. O mapa respeita os filtros da lista. Tocar num pin centra o mapa e mostra o evento num cartão (com botão para fechar). Na página de um evento, «Ver no mapa» abre o painel centrado nesse evento e «Como chegar» abre o caminho no Google Maps. O botão «Onde estou» mostra a posição do utilizador (o browser pede autorização; a posição fica só no dispositivo e não é enviada para o servidor).
12. Avaliações (RF20): depois de um evento terminar, quem marcou «Eu vou» pode dar-lhe de 1 a 5 estrelas, com um comentário opcional (até 500 caracteres), e editar ou apagar a avaliação. A página do evento mostra a média, o número de avaliações e a lista, e as listas de eventos mostram a média. O organizador não avalia o próprio evento.
13. Feed (RF19): o separador Início é um feed personalizado, com os separadores «Para ti», «Eventos», «Avaliações», «Comunidades» e «Pessoas». O servidor ordena os eventos por relevância para cada utilizador: se segue o organizador, se é de uma comunidade sua, se é da sua escola, quantas pessoas que segue vão, se começa em breve, a popularidade, a reputação do organizador (seguidores e média das avaliações) e o histórico do utilizador (eventos a que foi e as estrelas que deu). As avaliações dos últimos 45 dias também entram, com mais peso para as de quem segue. Para não repetir sempre o mesmo organizador, os resultados são intercalados. Cada publicação diz porque aparece (por exemplo «Da tua escola» ou «Organizado por quem segues»). «Para ti» mistura publicações grandes com carrosséis («Avaliações», «Quem segues vai», «Das tuas comunidades», «Esta semana», «Na tua escola»), e «Comunidades» e «Pessoas» sugerem quem seguir. Cada evento mostra quem organiza, a frase «X está a organizar «título»», a foto com a data e «Privado», o local, quantas pessoas vão (com o nome de até 2 pessoas que o utilizador segue), «Eu vou» e partilhar. Cada avaliação mostra @username, escola, o evento, as estrelas (por exemplo 4/5) e o comentário. Só aparecem eventos que ainda não terminaram, carrega 20 de cada vez («Ver mais»), atualiza ao puxar para baixo e quando um evento é criado ou cancelado.
14. Editar eventos: o organizador vê «Editar evento» na página do evento enquanto este não terminou nem foi cancelado. Abre o formulário de criar já preenchido (nome, descrição, escola, local e marcação no mapa, data e horas, bilhetes e, num evento de comunidade, quem o vê). A comunidade e a origem não mudam, e as fotos continuam em «Gerir fotos». Se a data, a hora ou o local mudarem, quem marcou «Eu vou» recebe uma notificação em tempo real («X alterou a data de «título»», com a nova hora de início, a nova hora de fim ou o novo local), e se a hora de início mudar o lembrete volta a poder ser enviado. Quando um evento é cancelado, quem marcou «Eu vou» recebe também uma notificação, destacada a vermelho.
15. Recorte de fotos: antes de enviar uma foto de evento, de perfil ou de comunidade, abre um ecrã para a posicionar (arrastar), aproximar (zoom) e rodar.
16. Dados de demonstração: um script cria 12 contas, 5 comunidades, 16 eventos (passados e futuros, nas 6 escolas) e 11 avaliações, todos com «(demo)» no nome, para a app não estar vazia nos testes. Ver a secção «Dados de demonstração».

Todos os requisitos do MVP estão implementados. Ver a tabela de requisitos mais abaixo.

## Stack

| Parte | Escolha |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, ESLint (`/client`) |
| Backend | Node.js e Express, CommonJS (`/server`) |
| Base de dados | MongoDB Atlas (M0) com Mongoose |
| Autenticação | Código de 6 dígitos por email (guardado com hash, expira em 10 minutos) e JWT |
| Email | Brevo (API HTTPS, plano gratuito) |
| Tempo real | Socket.IO |
| Mapa | Leaflet e OpenStreetMap |
| Deploy | Render (API) e Vercel (cliente) |

Restrição do grupo: tudo gratuito. Por isso os avatares ficam guardados no MongoDB, porque o disco do Render é efémero.
## Estrutura

~~~
/client   Vite React
  /src    App.jsx (shell e navegação), Access.jsx (splash, login, código, setup),
          Events.jsx, EventPage.jsx, CreateEvent.jsx, Notifications.jsx, Notice.jsx,
          Communities.jsx, CommunityPage.jsx, CreateCommunity.jsx, CommunityBadge.jsx, communities.js,
          EventMap.jsx, LocationPicker.jsx, campus.js (coordenadas das 6 escolas),
          Ratings.jsx, Stars.jsx, rating.js (avaliações), Feed.jsx e FeedCards.jsx (Início),
          ProfileEvents.jsx (Participações e Organizados), ImageCropper.jsx e image.js (recorte de fotos),
          Settings.jsx, NotificationSettings.jsx,
          Profile.jsx, ProfileForm.jsx, UserSearch.jsx, Admin.jsx, ReportButton.jsx, AuthProvider.jsx, api.js, socket.js,
          useNotifications.js, schools.js, ...
/server   Express API
  /src/index.js          arranque, rotas e Socket.IO
  /src/realtime.js       servidor Socket.IO com autenticação por JWT
  /src/notify.js         criação e envio de notificações
  /src/reminders.js      lembretes 1 hora antes do evento (verificação a cada minuto)
  /src/permissions.js    isAdmin, canManageEvent, isCommunityAdmin e canManageCommunity
  /src/constants.js      escolas e tipos de membro
  /src/serializers.js
  /src/ranking.js        pontuação e ordenação do feed
  /src/suggestions.js    sugestões de pessoas e comunidades
  /src/models            User, LoginCode, Event, Notification, Report, Community, Rating
  /src/routes            auth, users, userEvents, events, notifications, reports, communities, feed
  /src/middleware        auth (requireAuth, requireAdmin)
  /scripts               seed-demo.js, demo-data.js e demo-art.js (dados de demonstração)
~~~

## Como correr localmente

Pré-requisitos: Git, VS Code e Node.js 18 ou superior (recomendado 20 LTS). Comandos em PowerShell.

1. Clonar e instalar as dependências, uma vez em cada pasta:

~~~powershell
git clone https://github.com/psousa13/come-together-unipvc.git
cd come-together-unipvc
cd server
npm install
cd ..\client
npm install
cd ..
~~~

2. Criar o `server\.env` a partir do exemplo e preenchê-lo (sem aspas, sem espaços à volta do `=`):

~~~powershell
Copy-Item server\.env.example server\.env
code server\.env
~~~

3. Gerar um `JWT_SECRET`:

~~~powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
~~~
4. Base de dados: criar um cluster gratuito (M0) no MongoDB Atlas e um utilizador de base de dados, e em Network Access permitir o teu IP. A connection string tem o formato `mongodb+srv://<utilizador>:<password>@<cluster>/<nome-da-bd>?...`. Passwords com caracteres especiais têm de ser codificadas em URL. Em local, usar um nome de base de dados diferente do de produção.

5. Criar o `client\.env` com o conteúdo:

~~~
VITE_API_URL=http://localhost:3000
~~~

6. Arrancar, em dois terminais (cada `npm run dev` corre dentro da sua pasta, nunca na raiz):

~~~powershell
cd server
npm run dev
~~~

~~~powershell
cd client
npm run dev
~~~

O servidor deve imprimir `MongoDB connected` e `API on port 3000`. Abrir `http://localhost:5173`.

7. Entrar na app: com qualquer email `@ipvc.pt`, pedir o código e copiá-lo do terminal do servidor, da linha `[DEV] Login code for ...` (sem `BREVO_API_KEY` e `MAIL_FROM` o email não é enviado). Para entrar como administração, escrever `admin` no campo de email e usar a `ADMIN_PASSWORD`.

## Variáveis de ambiente

Nunca fazer commit de valores reais. Os `.env` estão no `.gitignore` e os nomes estão em `server/.env.example`.

| Variável | Onde | Notas |
|---|---|---|
| `MONGODB_URI` | server | Connection string do Atlas, com o nome da base de dados antes do `?` |
| `JWT_SECRET` | server | String longa e aleatória, diferente em local e em produção |
| `ADMIN_PASSWORD` | server | Password da conta de administração |
| `ALLOWED_EMAIL_DOMAINS` | server | Lista separada por vírgulas, por defeito `ipvc.pt`. Aceita subdomínios, por isso entram `@ipvc.pt`, `@sas.ipvc.pt`, `@estg.ipvc.pt`, `@ese.ipvc.pt`, `@esa.ipvc.pt`, `@ess.ipvc.pt`, `@esce.ipvc.pt` e `@esdl.ipvc.pt` |
| `CLIENT_URL` | server | Origem permitida (CORS e Socket.IO), sem barra final |
| `BREVO_API_KEY` | server | Chave da API do Brevo, só para emails transacionais |
| `MAIL_FROM` | server | Remetente verificado no Brevo |
| `PORT` | server | Só em local (3000) |
| `NODE_ENV` | server | `production` no Render |
| `DNS_SERVERS` | server | Opcional, só em local, para redes que bloqueiam consultas SRV |
| `VITE_API_URL` | client | URL da API, sem barra final (também é o endereço do Socket.IO) |
Problemas comuns:

| Sintoma | Causa provável |
|---|---|
| `querySrv ECONNREFUSED` | A rede bloqueia consultas SRV: acrescentar `DNS_SERVERS=8.8.8.8,1.1.1.1` ao `server\.env` |
| `MongooseServerSelectionError` | O teu IP não está em Network Access, ou credenciais erradas |
| `NetworkError when attempting to fetch resource` | O servidor não está a correr, ou `VITE_API_URL` errado |
| Erro de CORS no browser | `CLIENT_URL` diferente de `http://localhost:5173`; reiniciar o servidor |
| «Demasiados pedidos de código» | Limite de 5 pedidos por IP a cada 15 minutos; esperar ou reiniciar o servidor |

## API

Base: `/api`. Os erros vêm em PT-PT no formato `{ "error": "..." }`. Todas as rotas, exceto as de `/auth` e `/health`, exigem o cabeçalho `Authorization: Bearer <token>`.

| Método e rota | O que faz |
|---|---|
| `GET /api/health` | `{ ok: true }` |
| `POST /api/auth/request-code` | Envia o código de login para o email institucional |
| `POST /api/auth/verify-code` | Valida o código e devolve `{ token, user }` (cria a conta no primeiro login) |
| `POST /api/auth/admin-login` | Login da conta de administração |
| `GET /api/auth/me` | Utilizador da sessão |
| `GET /api/users?q=` | Pesquisa de pessoas por username ou nome |
| `GET /api/users/username-available?username=` | Verifica se o username está livre |
| `PATCH /api/users/me` | Edita o perfil e as preferências de notificações (`notificationPrefs`: `going` e `reminders`) |
| `GET /api/users/:username` | Perfil público |
| `POST` e `DELETE /api/users/:username/follow` | Seguir e deixar de seguir |
| `GET /api/users/:username/followers` e `/following` | Listas de seguidores e seguidos |
| `GET /api/users/:username/events?tab=` | Eventos do perfil: `went` (terminados a que foi, com `userRating`) ou `organized` (a título pessoal). 20 de cada vez com `offset`; devolve `events` e `nextOffset` |
| `GET /api/events` | Lista com filtros: `school`, `origin`, `from`, `to`, `q`, `going`, `mine`, `past`, `community`, `limit`, `page` |
| `POST /api/events` | Cria evento; com `community` (só administradores dessa comunidade) e `isPrivate` (só membros, apenas em eventos de comunidade) |
| `GET /api/events/:id` | Detalhe do evento (com `ratingAvg` e `ratingCount`, tal como a lista) |
| `POST` e `DELETE /api/events/:id/going` | Marca e desmarca «Eu vou» |
| `PATCH /api/events/:id` | Edita o evento (organizador ou administração), com as mesmas validações de criar; não muda a comunidade nem a origem. Se a data, a hora ou o local mudarem, notifica quem marcou «Eu vou» (tipo `updated`) e devolve `changes` |
| `POST /api/events/:id/cancel` | Cancela (organizador ou administração) e notifica quem marcou «Eu vou» (tipo `cancelled`) |
| `GET /api/events/:id/ratings` | Últimas 50 avaliações, a média (`ratingAvg`), o total (`ratingCount`), a do próprio (`mine`) e se pode avaliar (`canRate`, `reason`) |
| `PUT /api/events/:id/rating` | Cria ou edita a própria avaliação (`stars` inteiro de 1 a 5, `text` até 500). Só depois do fim, só quem marcou «Eu vou», nunca o organizador |
| `DELETE /api/events/:id/rating` | Apaga a própria avaliação |
| `GET /api/feed` | Feed personalizado (20 itens): eventos ainda por terminar e avaliações dos últimos 45 dias, ordenados por relevância. `offset` (até 200) para a página seguinte. Cada item traz `reasons` (porque aparece) e os eventos trazem `tags` e `goingFriends`. Na primeira página devolve também `suggestions` (`communities` e `people`). Devolve ainda `nextOffset`, `following` e `communities` |
| `GET /api/notifications` | Últimas 50 notificações do utilizador (tipos `going`, `reminder`, `updated` e `cancelled`) |
| `POST /api/notifications/read-all` | Marca todas como lidas |
| `POST /api/reports` | Denuncia um evento ou um perfil (`targetType`, `targetId`, `reason`, `details`). Uma denúncia aberta por pessoa e alvo |
| `GET /api/reports` | Fila de denúncias abertas (só administração) |
| `PATCH /api/reports/:id` | Marca como `resolved` ou `dismissed` (só administração) |
| `GET /api/communities` | Lista por ordem alfabética (máximo 100), com filtros `q` (2 caracteres no mínimo) e `mine=1` |
| `POST /api/communities` | Cria comunidade (`name`, `description`, `isPrivate` e, opcional, `avatar` e `thumb`); quem cria fica administrador e membro |
| `GET /api/communities/:id` | Detalhe, com até 50 membros (numa privada, só para membros) e os pedidos pendentes (só para quem gere) |
| `PATCH /api/communities/:id` | Edita nome, descrição, foto (`avatar` e `thumb`, ou `avatar: null` para remover) e privacidade; ao passar de privada a pública, os pedidos pendentes são aceites |
| `POST` e `DELETE /api/communities/:id/join` | Entra (pública) ou pede para entrar (privada); sai ou cancela o pedido. O único administrador não pode sair |
| `POST` e `DELETE /api/communities/:id/requests/:username` | Aceita ou recusa um pedido (administradores da comunidade) |
| `POST` e `DELETE /api/communities/:id/admins/:username` | Promove ou despromove um membro; tem de ficar pelo menos um administrador |
| `DELETE /api/communities/:id/members/:username` | Remove um membro que não seja administrador |
| `POST` e `DELETE /api/communities/:id/follow` | Seguir e deixar de seguir; devolve `following` e `followersCount` |

Limites de pedidos (por IP, janela de 15 minutos): 5 pedidos de código e 20 tentativas falhadas de verificação ou de login de administração. As rotas de eventos, notificações, denúncias e comunidades não têm limite próprio.
## Tempo real

O cliente liga-se ao Socket.IO com o JWT em `auth.token`. O servidor valida o token e coloca a ligação na sala `user:<id>`. Quando alguém marca «Eu vou» pela primeira vez num evento de outra pessoa, o servidor guarda uma notificação e emite o evento `notification` para o organizador. A mesma pessoa a repetir a ação no mesmo evento não gera uma segunda notificação, e o organizador não é notificado das suas próprias marcações. Se o organizador estiver offline, a notificação fica na base de dados e aparece quando abrir a app. O organizador pode desligar estes avisos nas Definições (`notificationPrefs.going`): com o interruptor desligado, a notificação não é criada nem enviada.

## Lembretes

O servidor verifica no arranque e a cada minuto os eventos que começam na próxima hora, que não estão cancelados e ainda não tiveram lembretes (`remindersSentAt`). Marca o evento antes de enviar, para nunca duplicar, e cria uma notificação do tipo `reminder` para cada pessoa que marcou «Eu vou» e tem `notificationPrefs.reminders` ligado, emitida também em tempo real. Os lembretes são só dentro da app, sem email, por causa do limite de 300 emails por dia do Brevo.

## Permissões e denúncias

Há três níveis: membro, administrador de comunidade e administração. `server/src/permissions.js` centraliza as regras: `canManageEvent` (o organizador ou a administração) e `canManageCommunity` (um administrador da comunidade ou a administração). Uma comunidade pode ter vários administradores e tem sempre pelo menos um. A conta de administração não participa em comunidades, mas vê todos os eventos, incluindo os privados, para poder tratar denúncias. Só os administradores de uma comunidade criam eventos em nome dela, e um evento privado só é visível aos membros da comunidade, ao organizador e a quem já marcou «Eu vou». Qualquer membro com username pode denunciar um evento ou um perfil, e a administração trata a fila no seu ecrã.

## Dados de demonstração

O script `server/scripts/seed-demo.js` cria contas, comunidades, eventos e avaliações de exemplo, para o feed, o mapa e as comunidades terem conteúdo nos testes. Usa o `MONGODB_URI` do `server\.env`, por isso deve ser testado primeiro na base de dados local.

~~~powershell
cd server
node scripts/seed-demo.js
node scripts/seed-demo.js --remove
~~~

1. Antes de alterar alguma coisa, o script mostra o nome da base de dados e pede para o escrever, para confirmar.
2. Os dados de demonstração são identificados pelo email `demo.<nome>@demo.ipvc.pt`. O `--remove` apaga essas contas e tudo o que criaram: comunidades, eventos, avaliações, notificações, presenças em eventos e seguidores de outras pessoas.
3. Se já existirem dados de demonstração, o script não cria outros: primeiro é preciso apagá-los.
4. As datas são relativas ao dia em que o script corre: alguns eventos já terminaram (e têm avaliações) e outros são nos dias seguintes.

## Deploy

1. Base de dados: MongoDB Atlas (M0), com `0.0.0.0/0` na IP Access List porque o IP de saída do Render muda. A password da base de dados é, por isso, a única proteção: fica fora do Git.
2. API: Render (plano gratuito), com as variáveis da tabela acima em Environment.
3. Cliente: Vercel, com Root Directory `client`, preset Vite e `VITE_API_URL` a apontar para a API.
4. O Render e o Vercel fazem redeploy automático quando o `main` muda.

## Fluxo de trabalho

O `main` está protegido: toda a alteração passa por branch e Pull Request.

~~~powershell
git checkout main
git pull
git checkout -b feat/<nome>
cd client; npm run lint; cd ..
cd server; npm run lint; cd ..
git add .
git commit -m "feat(<area>): <o quê>"
git push -u origin feat/<nome>
~~~

Depois abre-se o PR no GitHub e faz-se o merge. Antes do PR, `npm run build` na pasta `client` confirma que o Vercel consegue construir.
## Requisitos do MVP

| ID | Requisito | Estado |
|---|---|---|
| RF01 | Registo com email institucional e código | Feito |
| RF02 | Iniciar e terminar sessão | Feito |
| RF05 | Perfil: nome, username, foto e escola | Feito |
| RF07 | Seguir pessoas e comunidades | Feito (testado em local) |
| RF10 | Criar evento sem aprovação | Feito (testado em local) |
| RF11 | Evento em nome próprio ou de comunidade | Feito (testado em local) |
| RF12 | Marcar e desmarcar «Eu vou» | Feito (testado em local) |
| RF13 | Lista de eventos com filtros | Feito (testado em local) |
| RF14 | Página do evento | Feito (testado em local) |
| RF19 | Feed de seguidos e comunidades | Feito (testado em local) |
| RF20 | Avaliar evento de 1 a 5 estrelas | Feito (testado em local) |
| RF24 | Mapa centrado na escola | Feito (testado em local) |
| RF27 | Criar comunidade | Feito (testado em local) |
| RF28 | Comunidades públicas e privadas | Feito (testado em local) |
| RF32 | Notificação em tempo real do «Eu vou» | Feito (testado em local) |
| RF36 | Configurar notificações | Feito (testado em local) |
| RF37 | Três níveis de permissões | Feito (membro, administrador de comunidade e administração, com fila de denúncias; testado em local) |
| RF41 | Lembretes antes do evento | Feito (1 hora antes, só dentro da app, testado em local) |

## Limitações conhecidas

1. O plano gratuito do Render adormece: o primeiro pedido, e a ligação em tempo real, podem demorar cerca de 1 minuto.
2. Os códigos de login enviados pelo Brevo (remetente Gmail pessoal) podem ir para a pasta de spam.
3. Só são aceites emails dos domínios em `ALLOWED_EMAIL_DOMAINS`.
4. O ecrã de criar evento só aceita uma data, por isso não permite eventos que acabam depois da meia-noite.
5. Os lembretes (RF41) são enviados uma só vez, a quem já marcou «Eu vou» nessa altura. Quem marca depois, ou um evento criado com menos de 1 hora de antecedência, não gera lembrete. Se o servidor estiver a dormir na hora certa, o lembrete só sai quando acordar e só se o evento ainda não tiver começado.
6. «Resolver» numa denúncia só a fecha: não há suspensão de contas nem aviso a quem denunciou.
7. A administração só vê a fila de denúncias quando abre o ecrã, sem avisos em tempo real.
8. As rotas de eventos, de denúncias e de comunidades não têm limite de pedidos próprio.
9. A página de uma comunidade mostra no máximo 50 membros e a lista mostra no máximo 100 comunidades, sem paginação.
10. Os pedidos para entrar numa comunidade privada não geram notificação: os administradores só os veem quando abrem a página da comunidade.
11. Um evento de comunidade só pode ser editado, cancelado e gerido (fotos) por quem o criou ou pela administração, e não pelos outros administradores da comunidade.
12. Quem sai de uma comunidade deixa de ver os eventos privados dela, exceto aqueles em que já marcou «Eu vou».
13. O mapa usa os mosaicos públicos do OpenStreetMap, que dependem da rede e têm uma política de uso justo (adequada a um projeto académico, não a muito tráfego).
14. As coordenadas das escolas foram tiradas à mão do Google Maps e ficam em `client/src/campus.js`. Os eventos sem local marcado aparecem todos no ponto da escola (ligeiramente afastados para se poderem tocar).
15. Só quem marcou «Eu vou» antes do fim pode avaliar: quem foi sem marcar não consegue, porque depois do fim já não é possível marcar «Eu vou». As avaliações não têm fotos nem prazo.
16. O feed mostra só eventos e avaliações: ainda não há avisos de uma comunidade aos membros e seguidores (sugestão de um stakeholder da Tuna), nem gostos, comentários ou categorias como no protótipo. Não mostra os eventos nem as avaliações do próprio utilizador. Considera no máximo 200 eventos e 100 avaliações por pedido e mostra até cerca de 220 itens.
17. A foto das publicações do feed é a miniatura do evento, por isso pode aparecer com menos qualidade. «Partilhar» partilha a ligação da app e o título, porque ainda não há ligações diretas para cada evento.
18. Os avisos de alteração e de cancelamento não têm interruptor próprio nas Definições. O aviso de alteração só sai quando mudam a data, a hora ou o local (não o nome nem a descrição). Um evento só pode ser editado até terminar.
19. Os dados de demonstração só se criam e apagam pelo script, não há botões no ecrã da administração. As contas de demonstração usam o domínio `demo.ipvc.pt`, que a app aceita como subdomínio de `ipvc.pt`: ninguém consegue entrar nelas, mas um pedido de código para esses emails gasta um envio do Brevo.
20. As sugestões e a ordem do feed são calculadas a cada pedido, sem cache, e não há forma de esconder um evento ou uma sugestão de que o utilizador não goste.

## Uso de IA

O uso de IA neste projeto está registado de forma transparente.

1. **Claude (Anthropic):** Utilizado como ferramenta de apoio ao desenvolvimento, auxiliando na escrita, revisão e organização do código, incluindo os eventos, as notificações em tempo real, os lembretes, as denúncias, o redesenho dos perfis, as comunidades (modelo, API e ecrãs), os eventos de comunidade, seguir comunidades, o mapa, as avaliações, o feed (incluindo o feed personalizado), a edição de eventos, os dados de demonstração e este documento.

2. **Figma Make:** Utilizado para criar o protótipo visual da aplicação, desenvolvido separadamente do repositório do projeto.

3. **ChatGPT (OpenAI):** Utilizado numa parte da escrita de `Access.jsx`. O resultado foi verificado e completado com o Claude.

Nenhuma IA tem acesso direto ao disco, ao repositório ou às contas do grupo: só vê os ficheiros que o grupo lhe envia, e chaves e passwords nunca lhe são enviadas. Todo o código é executado e testado por pessoas, e só se dá como confirmado o que foi visto em output.

## Equipa

Grupo PFSIR_G13: Pedro Sousa Esteves (33418) e Simão Gigante (33403).
