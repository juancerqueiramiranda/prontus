// Usa o site ligado à API de verdade: cria sala e pessoas, abre um chamado e leva até o fim.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SITE = process.env.SITE ?? 'http://localhost:4173/';
const navegador = await chromium.launch({ channel: 'chrome' });
const erros = [];
// Os cabeçalhos de segurança do site no ar. Valem aqui também: se barrarem algo da tela, o teste acusa.
const protecao = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).services.web.headers[0].headers;

async function visitar(quem) {
  const pagina = await (await navegador.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
  pagina.on('pageerror', (e) => erros.push(`${quem}: ${e.message}`));
  pagina.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) erros.push(`${quem}: ${m.text()}`); });
  await pagina.route(SITE, async (r) => {
    const resposta = await r.fetch();
    await r.fulfill({ response: resposta, headers: { ...resposta.headers(), ...Object.fromEntries(protecao.map((c) => [c.key.toLowerCase(), c.value])) } });
  });
  await pagina.goto(SITE);
  return pagina;
}

async function entrar(login, senha) {
  const pagina = await visitar(login);
  await pagina.getByLabel('Usuário', { exact: true }).fill(login);
  await pagina.getByLabel('Senha', { exact: true }).fill(senha);
  await pagina.getByRole('button', { name: 'Entrar' }).click();
  await pagina.locator('.casa').waitFor();
  return pagina;
}

try {
  const admin = await entrar('admin', process.env.SENHA_ADMIN);
  await admin.goto(`${SITE}#salas`);
  await admin.getByRole('button', { name: 'Cadastrar e organizar' }).click();
  await admin.getByRole('button', { name: 'Cadastrar', exact: true }).click();
  await admin.getByRole('radio', { name: 'Uma sala' }).click();
  await admin.getByLabel('Nome da sala').fill('Sala 7');
  await admin.getByLabel('Bloco', { exact: true }).fill('Bloco A');
  await admin.getByRole('button', { name: 'Criar 1 sala' }).click();

  // Um bloco inteiro de uma vez: quatro andares com 80 salas cada.
  await admin.getByRole('heading', { name: 'Salas e setores' }).waitFor();
  await admin.getByRole('button', { name: 'Cadastrar', exact: true }).click();
  await admin.getByLabel('Bloco', { exact: true }).fill('Bloco B');
  await admin.getByLabel('Andar', { exact: true }).fill('1');
  await admin.getByLabel(/^Até o andar/).fill('4');
  await admin.getByLabel('Do número', { exact: true }).fill('101');
  await admin.getByLabel('Até o número', { exact: true }).fill('180');
  await admin.getByRole('button', { name: 'Criar 320 salas' }).click();
  await admin.getByText('321 salas em 2 blocos').waitFor();

  // Colar da planilha: a que já existe não se repete, e a mesma sala em outro bloco é nova.
  await admin.getByRole('button', { name: 'Cadastrar', exact: true }).click();
  await admin.getByRole('radio', { name: 'Colar lista' }).click();
  await admin.getByLabel('Lista de salas').fill('Sala\tBloco\tAndar\nSala 101\tBloco B\t1\nSala 101\tBloco C\t1\nAuditório\tBloco C\tTérreo');
  await admin.getByText('1 sala já existe').waitFor();
  await admin.getByRole('button', { name: 'Criar 2 salas' }).click();
  await admin.getByText('323 salas em 3 blocos').waitFor();

  // Muda uma de lugar e apaga um andar inteiro.
  await admin.getByRole('button', { name: 'Auditório', exact: true }).click();
  await admin.getByRole('button', { name: 'Mudar nome ou lugar' }).click();
  await admin.getByLabel('Nome', { exact: true }).fill('Auditório Central');
  await admin.getByRole('button', { name: 'Salvar' }).click();
  await admin.getByRole('button', { name: 'Auditório Central' }).waitFor();
  await admin.getByRole('button', { name: 'Marcar todas: Bloco B, 4º andar' }).click();
  await admin.getByRole('button', { name: 'Apagar' }).click();
  await admin.getByRole('dialog').getByRole('button', { name: 'Apagar' }).click();
  await admin.getByText('243 salas em 3 blocos').waitFor();

  // Uma empresa se organiza por setores: vários nomes de uma vez, separados das salas.
  await admin.getByRole('tab', { name: /Setores/ }).click();
  await admin.getByRole('button', { name: 'Cadastrar', exact: true }).click();
  await admin.getByLabel('Lista de setores').fill('Financeiro\nRecursos Humanos\nCompras');
  await admin.getByRole('button', { name: 'Criar 3 setores' }).click();
  await admin.getByRole('tab', { name: 'Setores 3' }).waitFor();
  await admin.getByRole('tab', { name: 'Salas 243' }).waitFor();

  await admin.goto(`${SITE}#salas`);
  // Sala sem problema só aparece na busca.
  await admin.getByText('Nenhum lugar com problema').waitFor();
  await admin.getByLabel('Procurar sala ou setor').fill('sala 7');
  await admin.getByRole('heading', { name: 'Sala 7', exact: true }).waitFor();

  await admin.goto(`${SITE}#pessoas`);
  for (const [nome, login, perfil] of [['Rafael Dias', 'rafael', 'Técnico']]) {
    await admin.getByRole('button', { name: 'Nova pessoa' }).click();
    await admin.getByLabel('Nome completo').fill(nome);
    await admin.getByLabel('Usuário para entrar').fill(login);
    await admin.getByLabel(/Primeira senha/).fill('senha-de-teste');
    await admin.getByRole('dialog').getByRole('radio', { name: perfil }).click();
    await admin.getByRole('button', { name: 'Criar acesso' }).click();
    await admin.getByText(nome, { exact: true }).waitFor();
  }

  // A TI é uma equipe: o admin liga o time.
  await admin.getByRole('switch', { name: 'Time de TI' }).click();
  await admin.getByText('Time de TI ligado.').waitFor();
  const rafael = await entrar('rafael', 'senha-de-teste');
  await rafael.getByText('Fila vazia').waitFor();

  // Marina cria a própria conta, já entra e não enxerga o que é da TI.
  const marina = await visitar('marina');
  await marina.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await marina.getByLabel('Nome completo').fill('Marina Alves');
  await marina.getByLabel('Usuário para entrar').fill('marina');
  await marina.getByLabel(/^Senha/).fill('senha-de-teste');
  await marina.getByRole('button', { name: 'Criar conta' }).click();
  await marina.locator('.casa').waitFor();
  assert.equal(await marina.locator('a[href="#pessoas"]').count(), 0);
  await marina.keyboard.press('n');
  await marina.getByRole('radio', { name: /Sala 7/ }).click();
  await marina.getByRole('radio', { name: 'Projetor' }).click();
  await marina.getByRole('radio', { name: /^Não dá/ }).click();
  await marina.getByLabel('O que aconteceu', { exact: true }).fill('Imagem amarelada desde ontem.');
  await marina.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../../docs/ronda.png', import.meta.url)));
  await marina.getByAltText('Foto 1').waitFor();
  await marina.getByRole('button', { name: 'Abrir chamado' }).last().click();
  await marina.getByRole('button', { name: 'Acompanhar' }).click();

  // A foto passou pelo banco e voltou inteira.
  const foto = marina.getByAltText('Foto 1 do chamado');
  await foto.waitFor();
  await marina.waitForFunction(() => document.querySelector('.fotos img')?.naturalWidth > 0);

  // Rafael estava com a fila aberta: o aviso chega sozinho e leva até o chamado.
  await rafael.getByRole('button', { name: 'Chamado novo: Sala 7, projetor' }).click({ timeout: 25_000 });
  await rafael.getByRole('heading', { name: 'Sala 7', exact: true }).waitFor();
  await rafael.goto(`${SITE}#salas`);
  await rafael.getByRole('heading', { name: 'Sala 7', exact: true }).waitFor();
  await rafael.goto(`${SITE}#fila`);
  await rafael.locator('.linha').first().click();
  await rafael.getByRole('button', { name: /^Mudar prioridade/ }).click();
  await rafael.getByRole('menuitem', { name: /^Hoje/ }).click();
  await rafael.getByRole('heading', { name: 'Para hoje' }).waitFor();
  await rafael.getByRole('button', { name: /^Mudar prioridade/ }).click();
  await rafael.getByRole('menuitem', { name: /^Escolher o dia/ }).click();
  await rafael.getByRole('dialog').getByRole('button', { name: 'Marcar' }).click();
  await rafael.getByRole('heading', { name: 'Próximos dias' }).waitFor();

  // Alguém do time designa Rafael, e só depois ele assume.
  await admin.goto(`${SITE}#fila`);
  await admin.locator('.linha').first().click();
  await admin.getByRole('button', { name: 'Designar técnico' }).click();
  await admin.getByRole('menuitem', { name: /Rafael Dias/ }).click();
  await admin.getByText('Admin designou Rafael').waitFor();
  await rafael.getByRole('button', { name: 'Passaram para você: Sala 7, projetor' }).waitFor({ timeout: 25_000 });
  await rafael.getByRole('button', { name: 'Assumir' }).click();
  await rafael.getByLabel('Escrever mensagem').fill('Estou indo aí.');
  await rafael.keyboard.press('Enter');
  await rafael.getByText('Estou indo aí.', { exact: true }).last().waitFor();
  await rafael.getByRole('button', { name: 'Marcar como pronto' }).click();
  await rafael.getByRole('dialog').getByRole('textbox').fill('Troquei a lâmpada.');
  await rafael.getByRole('dialog').getByRole('button', { name: 'Marcar como pronto' }).click();
  await rafael.getByText('Troquei a lâmpada.').waitFor();

  await marina.reload();
  await marina.getByRole('button', { name: 'Sim, ficou bom' }).click();
  await marina.getByText('Marina encerrou o chamado').waitFor();

  // Marina troca a senha e segue na mesma tela. Quem estava em outro aparelho precisa entrar de novo, já com a senha nova.
  const celular = await entrar('marina', 'senha-de-teste');
  await marina.getByRole('button', { name: 'Sua conta' }).click();
  await marina.getByRole('menuitem', { name: 'Trocar senha' }).click();
  await marina.getByLabel('Senha atual').fill('senha-de-teste');
  await marina.getByLabel(/^Senha nova/).fill('outra-senha-de-teste');
  await marina.getByRole('dialog').getByRole('button', { name: 'Trocar senha' }).click();
  await marina.getByText('Senha trocada.').waitFor();
  await marina.reload();
  await marina.locator('.casa').waitFor();
  await celular.reload();
  await celular.getByRole('button', { name: 'Entrar' }).waitFor();
  await entrar('marina', 'outra-senha-de-teste');

  // Marina esquece a senha: o admin dá uma provisória, e ela entra com essa.
  await admin.goto(`${SITE}#pessoas`);
  await admin.reload();
  await admin.getByRole('button', { name: /senha de Marina Alves/ }).click();
  await admin.getByRole('menuitem', { name: 'Redefinir senha' }).click();
  await admin.getByLabel(/^Senha provisória/).fill('provisoria-de-teste');
  await admin.getByRole('dialog').getByRole('button', { name: 'Redefinir senha' }).click();
  await admin.getByText('Senha de Marina redefinida.').waitFor();
  await entrar('marina', 'provisoria-de-teste');

  // Quem só está visitando testa tudo sem conta, e volta para a entrada de verdade.
  const visita = await visitar('visita');
  await visita.getByRole('button', { name: /Testar sem criar conta/ }).click();
  await visita.getByRole('button', { name: /Helena/ }).click();
  await visita.getByText('Auditório').first().waitFor();
  await visita.getByRole('button', { name: /^Prontus: sair/ }).click();
  await visita.getByLabel('Usuário', { exact: true }).waitFor();
  assert.equal(new URL(visita.url()).search, '');

  // Sair pelo menu também volta para a entrada na hora, e outra pessoa entra sem ver nada de quem saiu.
  await admin.getByRole('button', { name: 'Sua conta' }).click();
  await admin.getByRole('menuitem', { name: 'Sair' }).click();
  await admin.getByLabel('Usuário', { exact: true }).fill('marina');
  await admin.getByLabel('Senha', { exact: true }).fill('provisoria-de-teste');
  await admin.getByRole('button', { name: 'Entrar' }).click();
  await admin.getByRole('heading', { name: 'Meus chamados' }).waitFor();
  assert.equal(await admin.locator('a[href="#pessoas"]').count(), 0);

  // Com conta, a logo encerra a sessão de verdade: recarregar não entra de novo.
  await rafael.getByRole('button', { name: /^Prontus: sair/ }).click();
  await rafael.getByLabel('Usuário', { exact: true }).waitFor();
  await rafael.reload();
  await rafael.getByLabel('Usuário', { exact: true }).waitFor();
  assert.deepEqual(erros, []);
  console.log('Caminho completo: ok');
} catch (e) {
  for (const [i, c] of navegador.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `e2e/falha-${i}.png` });
  throw e;
} finally {
  await navegador.close();
}
