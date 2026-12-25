<p align="center"><img src="marca/icone-app.svg" width="88" alt="Logo do Prontus: uma campainha de balcão"></p>

<h1 align="center">Prontus</h1>

<p align="center">Chamados de TI por sala ou setor, do pedido até ficar pronto.</p>

<p align="center"><a href="https://prontusbr.vercel.app/?demo"><strong>Testar agora, sem criar conta</strong></a><br>Entre como solicitante, técnico ou admin, com dados de exemplo.</p>

![Ficha de um chamado: projetor da Sala 7, em andamento, com o histórico da sala em 90 dias](docs/ficha.png)

## Sobre

Quando algo quebra em uma sala, alguém avisa por mensagem, outro anota em um papel e ninguém sabe se foi resolvido. O Prontus junta isso em um lugar: a pessoa abre o chamado em segundos, a TI vê o que atender primeiro e quem pediu confirma se ficou bom.

## O que ele faz

- **Fila por prioridade:** sala que não dá para usar vai para o topo, e a TI marca o resto para hoje, para outro dia ou para quando der. No dia marcado, o chamado sobe sozinho
- **Time de TI:** o admin liga, e a equipe passa a designar quem cuida de cada chamado e a passar de um para o outro
- **Avisos:** a campainha toca quando chega chamado, resposta ou mudança, também com a aba escondida para quem quiser
- **Fotos** do defeito, que só quem vê o chamado consegue abrir
- **Histórico da sala:** mostra quando o mesmo defeito já voltou três vezes em 90 dias
- **Ronda:** a volta diária pelas salas, com um toque para cada uma
- **Salas e setores:** organizados por bloco e andar, com um prédio inteiro criado de uma vez ou a partir da lista de uma planilha
- **Notas internas** que só a TI vê
- **Relatórios** de chamados por semana, tempo até ficar pronto e salas com mais problemas
- **Busca e atalhos de teclado**, tema claro e escuro, telas para o celular
- **Programa para Windows**, com atalho para abrir chamado de qualquer lugar

## Perfis

| Perfil | O que pode fazer |
| --- | --- |
| Solicitante | Criar a própria conta, abrir chamados, conversar com a TI, confirmar ou reabrir |
| Técnico | Atender a fila, decidir a prioridade, designar chamados quando há um time de TI, fazer a ronda |
| Admin | Tudo do técnico, mais salas e setores, relatórios e pessoas, com senha nova para quem esqueceu |

## Tecnologias

| Parte | Tecnologia |
| --- | --- |
| API | Java 21, Spring Boot 4, Spring Security, JPA |
| Banco | PostgreSQL, com Flyway |
| Telas | React, TypeScript e Vite |
| Programa | Tauri (Rust) |
| Testes | JUnit e Testcontainers na API, Vitest nas telas e um teste com as duas partes juntas |

## Como instalar

### No Windows

Baixe o `Prontus-Setup.exe` em [Releases](https://github.com/juancerqueiramiranda/prontus/releases/latest) e abra. Não precisa ser administrador. Se aparecer "O Windows protegeu o computador", clique em **Mais informações** e em **Executar assim mesmo**. O programa abre a demonstração, com dados guardados só no seu computador.

### No seu computador, com a API e o banco

Você precisa do [Docker](https://docs.docker.com/get-docker/) e do [Node.js](https://nodejs.org) 22 ou mais novo.

```
git clone https://github.com/juancerqueiramiranda/prontus.git
cd prontus
docker compose up -d
cd web
npm ci
npm run dev:api
```

Abra http://localhost:5173 e entre com o usuário `admin` e a senha `prontus-local`. Essa conta só existe no seu computador. A primeira vez demora alguns minutos, porque o Docker baixa e monta tudo.

Para ver só as telas, com dados de exemplo e sem Docker, use `npm run dev` no lugar do último comando. Para desligar e apagar o banco local, use `docker compose down -v` na pasta do projeto.

### Testes

| Onde | Comando | Precisa de |
| --- | --- | --- |
| `web/` | `npm test` | Node.js |
| `api/` | `mvn verify` | Java 21, Maven e Docker ligado |

### Para publicar

A API lê estas variáveis do servidor. Nenhuma delas fica no repositório.

| Variável | Para que serve |
| --- | --- |
| `PRONTUS_SEGREDO` | Assina as sessões. Use 32 caracteres aleatórios ou mais |
| `PRONTUS_ADMIN_LOGIN` e `PRONTUS_ADMIN_SENHA` | Criam o primeiro admin quando o banco está vazio. Depois disso, a senha muda em **Sua conta > Trocar senha** |
| `PRONTUS_BANCO_URL`, `PRONTUS_BANCO_USUARIO` e `PRONTUS_BANCO_SENHA` | Endereço e acesso do PostgreSQL |

Na Vercel com a Neon, `SPRING_PROFILES_ACTIVE=vercel` usa as variáveis do banco que a integração já cria, e `VITE_FONTE=api` liga o site à API.

## Segurança

- As permissões são conferidas na API, e não só na tela
- A sessão fica em um cookie que o JavaScript não lê. Bloquear uma pessoa ou trocar a senha derruba as sessões antigas na hora
- Senha errada demais faz esperar, sem deixar que um estranho tranque a conta de outra pessoa
- O cadastro é aberto, então há um teto por hora de contas, chamados e mensagens
- A foto é conferida pelo conteúdo, e não pelo nome, e passa pela mesma permissão do chamado
- O site só carrega scripts dele mesmo e não abre dentro de outra página
- O histórico de um chamado não pode ser editado nem apagado: o próprio banco recusa

## Estrutura

```
api/       regras, segurança e banco de dados
web/       telas
desktop/   programa para Windows
marca/     logo
```

Os ícones são do [Phosphor](https://phosphoricons.com), de licença MIT. A campainha é desenho do projeto.

## Autor

Desenvolvido por [Juan Pablo Cerqueira Miranda](https://www.linkedin.com/in/juan-pablo-cerqueira-miranda-4a49592b6).
