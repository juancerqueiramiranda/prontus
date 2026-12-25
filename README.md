<p align="center"><img src="marca/icone-app.svg" width="88" alt="Logo do Prontus: uma campainha de balcão"></p>

<h1 align="center">Prontus</h1>

<p align="center">Chamados de TI por sala, do pedido até ficar pronto.</p>

![Ficha de um chamado: projetor da Sala 7, em andamento, com o histórico da sala em 90 dias](docs/ficha.png)

## Sobre

Quando algo quebra em uma sala, alguém avisa por mensagem, outro anota em um papel e ninguém sabe se foi resolvido. O Prontus junta isso em um lugar: a pessoa abre o chamado em segundos, a TI vê o que atender primeiro e quem pediu confirma se ficou bom.

## O que ele faz

- **Fila por prioridade:** sala que não dá para usar vai para o topo
- **Histórico da sala:** mostra quando o mesmo defeito já voltou três vezes em 90 dias
- **Ronda:** a volta diária pelas salas, com um toque para cada uma
- **QR Code na porta:** quem aponta a câmera já abre o chamado da sala certa
- **Notas internas** que só a TI vê
- **Relatórios** de chamados por semana, tempo até ficar pronto e salas com mais problemas
- **Busca e atalhos de teclado**, tema claro e escuro, telas para o celular
- **Programa para Windows**, com atalho para abrir chamado de qualquer lugar

## Perfis

| Perfil | O que pode fazer |
| --- | --- |
| Solicitante | Abrir chamados, conversar com a TI, confirmar ou reabrir |
| Técnico | Atender a fila, mudar prioridade, fazer a ronda |
| Admin | Tudo do técnico, mais pessoas, salas e relatórios |

## Tecnologias

| Parte | Tecnologia |
| --- | --- |
| API | Java 21, Spring Boot 4, Spring Security, JPA |
| Banco | PostgreSQL, com Flyway |
| Telas | React, TypeScript e Vite |
| Programa | Tauri (Rust) |
| Testes | JUnit e Testcontainers na API, Vitest nas telas e um teste com as duas partes juntas |

## Segurança

As permissões são conferidas na API, e não só na tela. A sessão fica em um cookie que o JavaScript não lê, e bloquear uma pessoa vale na hora. O histórico de um chamado não pode ser editado nem apagado: o próprio banco recusa.

## Estrutura

```
api/       regras, segurança e banco de dados
web/       telas
desktop/   programa para Windows
marca/     logo
```

## Autor

Desenvolvido por [Juan Pablo Cerqueira Miranda](https://www.linkedin.com/in/juan-pablo-cerqueira-miranda-4a49592b6).
