// Usa o site ligado à API de verdade: cria sala e pessoas, abre um chamado e leva até o fim.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const SITE = process.env.SITE ?? 'http://localhost:4173/';
const navegador = await chromium.launch({ channel: 'chrome' });
const erros = [];

async function entrar(login, senha) {
  const pagina = await (await navegador.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
  pagina.on('pageerror', (e) => erros.push(`${login}: ${e.message}`));
  await pagina.goto(SITE);
  await pagina.getByLabel('Usuário', { exact: true }).fill(login);
  await pagina.getByLabel('Senha', { exact: true }).fill(senha);
  await pagina.getByRole('button', { name: 'Entrar' }).click();
  await pagina.locator('.casa').waitFor();
  return pagina;
}

try {
  const admin = await entrar('admin', process.env.SENHA_ADMIN);
  await admin.goto(`${SITE}#salas`);
  await admin.getByRole('button', { name: 'Nova sala' }).click();
  await admin.getByLabel('Nome da sala').fill('Sala 7');
  await admin.getByLabel('Bloco ou andar').fill('Bloco A');
  await admin.getByRole('button', { name: 'Criar sala' }).click();
  // Sala sem problema só aparece na busca.
  await admin.getByText('Nenhuma sala com problema').waitFor();
  await admin.getByLabel('Procurar sala').fill('sala 7');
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

  // Marina cria a própria conta, já entra e não enxerga o que é da TI.
  const marina = await (await navegador.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
  marina.on('pageerror', (e) => erros.push(`marina: ${e.message}`));
  await marina.goto(SITE);
  await marina.getByRole('button', { name: 'Criar conta' }).click();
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
  await marina.getByRole('button', { name: 'Abrir chamado' }).last().click();
  await marina.getByRole('button', { name: 'Acompanhar' }).click();

  const rafael = await entrar('rafael', 'senha-de-teste');
  await rafael.goto(`${SITE}#salas`);
  await rafael.getByRole('heading', { name: 'Sala 7', exact: true }).waitFor();
  await rafael.goto(`${SITE}#fila`);
  await rafael.locator('.linha').first().click();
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
  assert.deepEqual(erros, []);
  console.log('Caminho completo: ok');
} catch (e) {
  for (const [i, c] of navegador.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `e2e/falha-${i}.png` });
  throw e;
} finally {
  await navegador.close();
}
