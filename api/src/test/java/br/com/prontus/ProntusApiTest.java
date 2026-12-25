package br.com.prontus;

import br.com.prontus.cadastro.Perfil;
import br.com.prontus.cadastro.Sala;
import br.com.prontus.cadastro.Salas;
import br.com.prontus.cadastro.Usuario;
import br.com.prontus.cadastro.Usuarios;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Exercita a API inteira, com um PostgreSQL de verdade. */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class ProntusApiTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer BANCO = new PostgreSQLContainer("postgres:17-alpine");

    private static final String SENHA = "senha-de-teste";

    @Autowired
    MockMvc mvc;
    @Autowired
    Usuarios usuarios;
    @Autowired
    Salas salas;
    @Autowired
    PasswordEncoder senhas;
    @Autowired
    JdbcTemplate banco;

    long sala;
    Cookie marina;
    Cookie teresa;
    Cookie rafael;
    Cookie helena;

    @BeforeEach
    void preparar() throws Exception {
        banco.execute("truncate evento, comentario, anexo, chamado, ronda, sala, usuario restart identity cascade");
        banco.update("update ajustes set time_de_ti = false");
        sala = salas.save(new Sala("Sala 7", "Bloco A", null)).getId();
        marina = conta("Marina Alves", "marina", Perfil.SOLICITANTE);
        teresa = conta("Teresa Lobo", "teresa", Perfil.SOLICITANTE);
        rafael = conta("Rafael Dias", "rafael", Perfil.TECNICO);
        helena = conta("Helena Prado", "helena", Perfil.ADMIN);
    }

    @Test
    @DisplayName("o chamado percorre o caminho inteiro e o histórico guarda cada passo")
    void caminhoCompleto() throws Exception {
        long id = abrir(marina, true);
        agir(rafael, id, "ASSUMIR", 0).andExpect(status().isNoContent());
        agir(rafael, id, "CONCLUIR", 1, "Troquei a lâmpada.").andExpect(status().isNoContent());
        agir(marina, id, "REABRIR", 2, "Voltou a ficar amarela.").andExpect(status().isNoContent());
        agir(rafael, id, "CONCLUIR", 3).andExpect(status().isNoContent());
        agir(marina, id, "CONFIRMAR", 4).andExpect(status().isNoContent());

        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENCERRADO"))
                .andExpect(jsonPath("$.tecnico.nome").value("Rafael Dias"))
                .andExpect(jsonPath("$.eventos[*].para").value(contains("Aberto", "Em andamento", "Pronto", "Em andamento", "Pronto", "Encerrado")))
                .andExpect(jsonPath("$.comentarios", hasSize(2)));
    }

    @Test
    @DisplayName("sala que não dá para usar entra como urgente")
    void urgente() throws Exception {
        long id = abrir(marina, false);
        pedir(rafael, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.prioridade").value("URGENTE"));
    }

    @Test
    @DisplayName("cada solicitante só enxerga os próprios chamados")
    void cadaUmNoSeu() throws Exception {
        long id = abrir(marina, true);
        pedir(teresa, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(status().isNotFound());
        pedir(teresa, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$", hasSize(0)));
        agir(teresa, id, "CANCELAR", 0).andExpect(status().isNotFound());
        pedir(rafael, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    @DisplayName("solicitante não assume e técnico não confirma por quem pediu")
    void cadaPerfilNoSeuPapel() throws Exception {
        long id = abrir(marina, true);
        agir(marina, id, "ASSUMIR", 0).andExpect(status().isForbidden());
        agir(rafael, id, "ASSUMIR", 0).andExpect(status().isNoContent());
        agir(rafael, id, "CONCLUIR", 1).andExpect(status().isNoContent());
        agir(rafael, id, "CONFIRMAR", 2).andExpect(status().isForbidden());
        pedir(marina, HttpMethod.PUT, "/api/chamados/" + id + "/prioridade", "{\"prioridade\":\"URGENTE\",\"versao\":2}").andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("dois técnicos não assumem o mesmo chamado")
    void doisTecnicos() throws Exception {
        long id = abrir(marina, true);
        agir(rafael, id, "ASSUMIR", 0).andExpect(status().isNoContent());
        agir(helena, id, "ASSUMIR", 0).andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").isNotEmpty());
    }

    @Test
    @DisplayName("nota interna não aparece para quem pediu, nem se ele tentar criar uma")
    void notaInterna() throws Exception {
        long id = abrir(marina, true);
        comentar(rafael, id, "Lâmpada no fim da vida útil.", true);
        comentar(rafael, id, "Vou aí hoje.", false);
        comentar(marina, id, "Obrigada!", true);
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.comentarios[*].texto").value(contains("Vou aí hoje.", "Obrigada!")));
        pedir(rafael, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.comentarios", hasSize(3)));
    }

    @Test
    @DisplayName("o histórico da sala vai só para a TI")
    void historicoDaSala() throws Exception {
        abrir(teresa, true);
        long id = abrir(marina, true);
        pedir(rafael, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.historicoSala", hasSize(1)));
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.historicoSala", hasSize(0)));
    }

    @Test
    @DisplayName("ninguém altera o histórico, nem direto no banco")
    void historicoProtegido() throws Exception {
        abrir(marina, true);
        assertThatThrownBy(() -> banco.update("update evento set valor_novo = 'Pronto'")).hasMessageContaining("não pode ser alterado");
        assertThatThrownBy(() -> banco.update("delete from evento")).hasMessageContaining("não pode ser alterado");
    }

    @Test
    @DisplayName("sem entrar não passa, e pedido de outro site é recusado mesmo com sessão")
    void portaFechada() throws Exception {
        mvc.perform(request(HttpMethod.GET, "/api/chamados")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/chamados").cookie(marina).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
        mvc.perform(request(HttpMethod.GET, "/api/chamados").cookie(new Cookie("prontus", marina.getValue() + "x"))).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("bloquear alguém vale na hora, mesmo com a sessão aberta")
    void bloqueio() throws Exception {
        long id = usuarios.findByLogin("marina").orElseThrow().getId();
        pedir(helena, HttpMethod.PATCH, "/api/usuarios/" + id, "{\"ativo\":false}").andExpect(status().isOk());
        pedir(marina, HttpMethod.GET, "/api/chamados", null).andExpect(status().isUnauthorized());
        entrar("marina", SENHA).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("depois de cinco senhas erradas a conta espera")
    void freio() throws Exception {
        conta("Caio Menezes", "caio", Perfil.TECNICO);
        for (int i = 0; i < 5; i++) {
            entrar("caio", "errada").andExpect(status().isUnauthorized());
        }
        entrar("caio", SENHA).andExpect(status().isTooManyRequests());
        entrar("rafael", SENHA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("só o admin mexe em pessoas e salas, e não no próprio acesso")
    void soAdmin() throws Exception {
        String nova = "{\"nome\":\"Caio Menezes\",\"login\":\"Caio\",\"senha\":\"12345678\",\"perfil\":\"TECNICO\"}";
        pedir(rafael, HttpMethod.POST, "/api/usuarios", nova).andExpect(status().isForbidden());
        pedir(helena, HttpMethod.POST, "/api/usuarios", nova).andExpect(status().isCreated()).andExpect(jsonPath("$.login").value("caio")).andExpect(jsonPath("$.senhaHash").doesNotExist());
        pedir(helena, HttpMethod.POST, "/api/usuarios", nova).andExpect(status().isConflict());
        pedir(helena, HttpMethod.POST, "/api/usuarios", nova.replace("12345678", "curta").replace("Caio\",\"senha", "caio2\",\"senha")).andExpect(status().isBadRequest());
        pedir(rafael, HttpMethod.POST, "/api/salas", lote("Sala 9", "", "")).andExpect(status().isForbidden());
        pedir(rafael, HttpMethod.PATCH, "/api/salas", "{\"ids\":[%d],\"bloco\":\"X\"}".formatted(sala)).andExpect(status().isForbidden());
        pedir(rafael, HttpMethod.POST, "/api/salas/apagar", "{\"ids\":[%d]}".formatted(sala)).andExpect(status().isForbidden());
        long eu = usuarios.findByLogin("helena").orElseThrow().getId();
        pedir(helena, HttpMethod.PATCH, "/api/usuarios/" + eu, "{\"perfil\":\"SOLICITANTE\"}").andExpect(status().isConflict());
    }

    @Test
    @DisplayName("quem cria a própria conta já entra, mas só como solicitante")
    void cadastro() throws Exception {
        String nova = "{\"nome\":\"Caio Menezes\",\"login\":\"Caio\",\"senha\":\"12345678\",\"perfil\":\"ADMIN\"}";
        var caio = cadastrar(nova).andExpect(status().isCreated()).andExpect(jsonPath("$.login").value("caio"))
                .andExpect(jsonPath("$.perfil").value("SOLICITANTE")).andReturn().getResponse().getCookie("prontus");
        pedir(caio, HttpMethod.GET, "/api/eu", null).andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("Caio Menezes"));
        pedir(caio, HttpMethod.GET, "/api/usuarios", null).andExpect(status().isForbidden());
        cadastrar(nova).andExpect(status().isConflict());
        cadastrar(nova.replace("12345678", "curta")).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("um robô não enche o banco de contas")
    void tetoDeCadastro() throws Exception {
        banco.update("insert into usuario (nome, login, senha_hash, perfil) select 'Robô', 'robo' || n, 'x', 'SOLICITANTE' from generate_series(1, 30) n");
        String nova = "{\"nome\":\"Caio Menezes\",\"login\":\"caio\",\"senha\":\"12345678\"}";
        cadastrar(nova).andExpect(status().isTooManyRequests());
        banco.update("update usuario set criado_em = now() - interval '2 hours'");
        cadastrar(nova).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("a ronda guarda a última visita e só a TI enxerga")
    void ronda() throws Exception {
        pedir(rafael, HttpMethod.GET, "/api/salas", null).andExpect(jsonPath("$[0].ronda").value(nullValue()));
        pedir(marina, HttpMethod.POST, "/api/salas/" + sala + "/rondas", "{\"tudoCerto\":true}").andExpect(status().isForbidden());
        pedir(rafael, HttpMethod.POST, "/api/salas/" + sala + "/rondas", "{\"tudoCerto\":false}").andExpect(status().isNoContent());
        pedir(helena, HttpMethod.POST, "/api/salas/" + sala + "/rondas", "{\"tudoCerto\":true}").andExpect(status().isNoContent());
        pedir(rafael, HttpMethod.GET, "/api/salas", null).andExpect(jsonPath("$[0].ronda.por").value("Helena Prado")).andExpect(jsonPath("$[0].ronda.tudoCerto").value(true));
        pedir(marina, HttpMethod.GET, "/api/salas", null).andExpect(jsonPath("$[0].ronda").value(nullValue()));
    }

    @Test
    @DisplayName("400 salas entram de uma vez, e as que já existem no mesmo lugar são puladas")
    void salasEmLote() throws Exception {
        var muitas = java.util.stream.IntStream.rangeClosed(1, 400).mapToObj(n -> "{\"nome\":\"Sala %d\",\"bloco\":\"Bloco  B \",\"andar\":\"1º andar\"}".formatted(n))
                .collect(java.util.stream.Collectors.joining(",", "{\"salas\":[", "]}"));
        pedir(helena, HttpMethod.POST, "/api/salas", muitas).andExpect(status().isCreated()).andExpect(jsonPath("$.criadas").value(400)).andExpect(jsonPath("$.repetidas").value(0));
        pedir(helena, HttpMethod.POST, "/api/salas", muitas).andExpect(jsonPath("$.criadas").value(0)).andExpect(jsonPath("$.repetidas").value(400));
        pedir(marina, HttpMethod.GET, "/api/salas", null).andExpect(jsonPath("$", hasSize(401)));
        // A Sala 7 do Bloco A já existia, e a do Bloco B é outra. Só maiúscula diferente não cria outra.
        pedir(helena, HttpMethod.POST, "/api/salas", lote("SALA 7", "bloco a", "")).andExpect(jsonPath("$.criadas").value(0));
        assertThat(banco.queryForObject("select count(*) from sala where nome = 'Sala 7' and local in ('Bloco A', 'Bloco B')", Integer.class)).isEqualTo(2);

        pedir(helena, HttpMethod.POST, "/api/salas", "{\"salas\":[]}").andExpect(status().isBadRequest());
        pedir(helena, HttpMethod.POST, "/api/salas", lote(" ", "", "")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value("Falta o nome."));
        pedir(helena, HttpMethod.POST, "/api/salas", lote("x".repeat(81), "", "")).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("mudar o nome ou o lugar da sala aparece nos chamados, e duas iguais no mesmo lugar não passam")
    void mudarSalas() throws Exception {
        long id = abrir(marina, true);
        pedir(helena, HttpMethod.PATCH, "/api/salas", "{\"ids\":[%d],\"nome\":\"Sala 107\",\"bloco\":\"Bloco A\",\"andar\":\"1º andar\"}".formatted(sala)).andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.sala.nome").value("Sala 107")).andExpect(jsonPath("$.sala.local").value("Bloco A, 1º andar"));

        long outra = salas.save(new Sala("Sala 107", "Bloco B", "1º andar")).getId();
        pedir(helena, HttpMethod.PATCH, "/api/salas", "{\"ids\":[%d,%d],\"bloco\":\"Bloco C\",\"andar\":\"\"}".formatted(sala, outra)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Esse nome já existe nesse bloco e andar."));
        assertThat(salas.findById(sala).orElseThrow().getBloco()).isEqualTo("Bloco A");
        pedir(helena, HttpMethod.PATCH, "/api/salas", "{\"ids\":[%d,%d],\"nome\":\"X\"}".formatted(sala, outra)).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("setor é separado de sala, e uma sala pode virar setor")
    void setores() throws Exception {
        pedir(helena, HttpMethod.POST, "/api/salas", "{\"salas\":[{\"tipo\":\"SETOR\",\"nome\":\"Financeiro\"},{\"nome\":\"Sala 8\"}]}").andExpect(jsonPath("$.criadas").value(2));
        pedir(marina, HttpMethod.GET, "/api/salas", null).andExpect(jsonPath("$[*].tipo").value(contains("SETOR", "SALA", "SALA")));
        long id = abrir(marina, true);
        pedir(helena, HttpMethod.PATCH, "/api/salas", "{\"ids\":[%d],\"tipo\":\"SETOR\"}".formatted(sala)).andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.sala.tipo").value("SETOR"));
        pedir(helena, HttpMethod.POST, "/api/salas", "{\"salas\":[{\"tipo\":\"ANDAR\",\"nome\":\"X\"}]}").andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("apagar sala guarda o histórico, recusa a que tem chamado em aberto e libera o nome")
    void apagarSalas() throws Exception {
        long semUso = salas.save(new Sala("Sala 8", "Bloco A", null)).getId();
        long id = abrir(marina, true);
        String asDuas = "{\"ids\":[%d,%d]}".formatted(sala, semUso);
        pedir(helena, HttpMethod.POST, "/api/salas/apagar", asDuas).andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").value("Sala 7 tem chamado em aberto. Resolva antes de apagar."));
        assertThat(salas.existsById(semUso)).isTrue();

        agir(marina, id, "CANCELAR", 0).andExpect(status().isNoContent());
        pedir(helena, HttpMethod.POST, "/api/salas/apagar", asDuas).andExpect(status().isNoContent());
        assertThat(salas.existsById(semUso)).isFalse();
        assertThat(salas.findById(sala).orElseThrow().isAtiva()).isFalse();
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.sala.nome").value("Sala 7"));
        pedir(helena, HttpMethod.POST, "/api/salas", lote("Sala 7", "Bloco A", "")).andExpect(jsonPath("$.criadas").value(1));
    }

    @Test
    @DisplayName("um estranho errando a senha não tranca a conta de quem é dono dela")
    void freioNaoTrancaODono() throws Exception {
        for (int i = 0; i < 6; i++) {
            entrarDe("203.0.113.7", "helena", "errada");
        }
        entrarDe("203.0.113.7", "helena", SENHA).andExpect(status().isTooManyRequests());
        entrarDe("198.51.100.4", "helena", SENHA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("o mesmo endereço não chuta senha de muita gente")
    void freioPorEndereco() throws Exception {
        for (int i = 0; i < 50; i++) {
            entrarDe("203.0.113.8", "pessoa" + i, "errada").andExpect(status().isUnauthorized());
        }
        entrarDe("203.0.113.8", "rafael", SENHA).andExpect(status().isTooManyRequests());
        entrarDe("198.51.100.5", "rafael", SENHA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("muitos endereços juntos também não chutam a senha de uma conta sem parar")
    void freioPorConta() throws Exception {
        for (int i = 0; i < 50; i++) {
            entrarDe("203.0.113." + (100 + i / 5), "bruno", "errada").andExpect(status().isUnauthorized());
        }
        entrarDe("203.0.113.200", "bruno", "errada").andExpect(status().isTooManyRequests());
    }

    @Test
    @DisplayName("trocar a senha pede a atual e derruba as outras sessões")
    void trocarSenha() throws Exception {
        var outroAparelho = entrar("marina", SENHA).andReturn().getResponse().getCookie("prontus");
        trocarSenha(marina, "errada", "uma-senha-nova").andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value("A senha atual não confere."));
        trocarSenha(marina, SENHA, "curta").andExpect(status().isBadRequest());
        trocarSenha(marina, SENHA, SENHA).andExpect(status().isBadRequest());
        pedir(outroAparelho, HttpMethod.GET, "/api/eu", null).andExpect(status().isOk());

        var nova = trocarSenha(marina, SENHA, "uma-senha-nova").andExpect(status().isNoContent()).andReturn().getResponse().getCookie("prontus");
        pedir(nova, HttpMethod.GET, "/api/eu", null).andExpect(status().isOk());
        pedir(marina, HttpMethod.GET, "/api/eu", null).andExpect(status().isUnauthorized());
        pedir(outroAparelho, HttpMethod.GET, "/api/eu", null).andExpect(status().isUnauthorized());
        entrar("marina", SENHA).andExpect(status().isUnauthorized());
        entrar("marina", "uma-senha-nova").andExpect(status().isOk());
    }

    @Test
    @DisplayName("o admin dá uma senha nova para quem esqueceu, e a sessão antiga da pessoa cai")
    void redefinirSenha() throws Exception {
        String caminho = "/api/usuarios/" + usuarios.findByLogin("marina").orElseThrow().getId() + "/senha";
        String nova = "{\"nova\":\"senha-provisoria\"}";
        pedir(teresa, HttpMethod.PUT, caminho, nova).andExpect(status().isForbidden());
        pedir(rafael, HttpMethod.PUT, caminho, nova).andExpect(status().isForbidden());
        pedir(helena, HttpMethod.PUT, caminho, "{\"nova\":\"curta\"}").andExpect(status().isBadRequest());
        pedir(helena, HttpMethod.PUT, "/api/usuarios/999999/senha", nova).andExpect(status().isNotFound());
        pedir(marina, HttpMethod.GET, "/api/eu", null).andExpect(status().isOk());

        pedir(helena, HttpMethod.PUT, caminho, nova).andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/eu", null).andExpect(status().isUnauthorized());
        entrar("marina", SENHA).andExpect(status().isUnauthorized());
        entrar("marina", "senha-provisoria").andExpect(status().isOk());
    }

    @Test
    @DisplayName("o admin não pula a senha atual na própria conta")
    void redefinirAPropria() throws Exception {
        String caminho = "/api/usuarios/" + usuarios.findByLogin("helena").orElseThrow().getId() + "/senha";
        pedir(helena, HttpMethod.PUT, caminho, "{\"nova\":\"senha-provisoria\"}").andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").isNotEmpty());
        entrar("helena", SENHA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("sem entrar ninguém troca senha")
    void trocarSenhaSemEntrar() throws Exception {
        mvc.perform(post("/api/eu/senha").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"atual\":\"%s\",\"nova\":\"uma-senha-nova\"}".formatted(SENHA))).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("senha com muito acento passa do limite do BCrypt e recebe um aviso, não um erro do servidor")
    void senhaComAcento() throws Exception {
        String nova = "{\"nome\":\"Caio Menezes\",\"login\":\"caio\",\"senha\":\"%s\"}";
        cadastrar(nova.formatted("ç".repeat(37))).andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").isNotEmpty());
        cadastrar(nova.formatted("ç".repeat(36))).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("quem pede tem um teto de chamados e mensagens por hora, e a TI não")
    void tetoDeChamados() throws Exception {
        long id = abrir(marina, true);
        for (int i = 0; i < 9; i++) {
            abrir(marina, true);
        }
        String mais = "{\"salaId\":%d,\"categoriaId\":2,\"descricao\":\"De novo\",\"salaUtilizavel\":true}".formatted(sala);
        pedir(marina, HttpMethod.POST, "/api/chamados", mais).andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.mensagem").isNotEmpty());
        abrir(teresa, true);

        banco.update("insert into comentario (chamado_id, autor_id, texto) select ?, u.id, 'oi' from usuario u, generate_series(1, 60) where u.login in ('marina', 'rafael')", id);
        String fala = "{\"texto\":\"oi\",\"interno\":false}";
        pedir(marina, HttpMethod.POST, "/api/chamados/" + id + "/comentarios", fala).andExpect(status().isTooManyRequests());
        pedir(rafael, HttpMethod.POST, "/api/chamados/" + id + "/comentarios", fala).andExpect(status().isNoContent());

        banco.update("update chamado set aberto_em = now() - interval '2 hours'");
        abrir(marina, true);
    }

    @Test
    @DisplayName("a TI marca o dia de resolver, e urgente ou baixa não têm dia")
    void prazo() throws Exception {
        long id = abrir(marina, true);
        var hoje = LocalDate.now(ZoneId.of("America/Bahia"));
        priorizar(marina, id, "NORMAL", hoje, 0).andExpect(status().isForbidden());
        priorizar(rafael, id, "NORMAL", hoje.minusDays(1), 0).andExpect(status().isBadRequest());
        priorizar(rafael, id, "NORMAL", hoje.plusYears(2), 0).andExpect(status().isBadRequest());
        priorizar(rafael, id, "BAIXA", hoje, 0).andExpect(status().isBadRequest());

        priorizar(rafael, id, "NORMAL", hoje, 0).andExpect(status().isNoContent());
        priorizar(rafael, id, "NORMAL", hoje.plusDays(3), 0).andExpect(status().isConflict());
        priorizar(rafael, id, "NORMAL", hoje.plusDays(3), 1).andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.prazo").value(hoje.plusDays(3).toString()))
                .andExpect(jsonPath("$.eventos[*].campo").value(contains("status", "prazo", "prazo")));
        priorizar(rafael, id, "BAIXA", null, 2).andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$[0].prazo").value(nullValue())).andExpect(jsonPath("$[0].prioridade").value("BAIXA"));
    }

    @Test
    @DisplayName("só o admin liga o time de TI, e sem ele ninguém designa")
    void ligarTime() throws Exception {
        long id = abrir(marina, true);
        designar(rafael, id, idDe("helena"), 0).andExpect(status().isConflict());
        pedir(rafael, HttpMethod.PUT, "/api/ajustes", "{\"timeDeTi\":true}").andExpect(status().isForbidden());
        pedir(helena, HttpMethod.PUT, "/api/ajustes", "{}").andExpect(status().isBadRequest());
        pedir(helena, HttpMethod.PUT, "/api/ajustes", "{\"timeDeTi\":true}").andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/ajustes", null).andExpect(jsonPath("$.timeDeTi").value(true));
        pedir(marina, HttpMethod.GET, "/api/equipe", null).andExpect(status().isForbidden());
        pedir(rafael, HttpMethod.GET, "/api/equipe", null).andExpect(jsonPath("$[*].nome").value(contains("Helena Prado", "Rafael Dias")));
        designar(rafael, id, idDe("helena"), 0).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("com o time ligado, o chamado é designado e pode mudar de mãos até ficar pronto")
    void designar() throws Exception {
        pedir(helena, HttpMethod.PUT, "/api/ajustes", "{\"timeDeTi\":true}").andExpect(status().isNoContent());
        long id = abrir(marina, true);
        designar(marina, id, idDe("rafael"), 0).andExpect(status().isForbidden());
        designar(helena, id, idDe("marina"), 0).andExpect(status().isNotFound());
        designar(helena, id, idDe("rafael"), 0).andExpect(status().isNoContent());
        pedir(rafael, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.tecnico.nome").value("Rafael Dias")).andExpect(jsonPath("$.status").value("ABERTO"));
        designar(rafael, id, null, 1).andExpect(status().isNoContent());

        agir(rafael, id, "ASSUMIR", 2).andExpect(status().isNoContent());
        designar(rafael, id, null, 3).andExpect(status().isConflict());
        designar(rafael, id, idDe("helena"), 3).andExpect(status().isNoContent());
        pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.tecnico.nome").value("Helena Prado")).andExpect(jsonPath("$.status").value("EM_ANDAMENTO"));
        agir(helena, id, "CONCLUIR", 4).andExpect(status().isNoContent());
        designar(helena, id, idDe("rafael"), 5).andExpect(status().isConflict());
    }

    @Test
    @DisplayName("a foto vai junto com o chamado, e só quem vê o chamado vê a foto")
    void fotos() throws Exception {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n', 1, 2, 3};
        long id = lerId(abrirComFotos(marina, foto(png), foto(png)).andExpect(status().isCreated()));
        String texto = pedir(marina, HttpMethod.GET, "/api/chamados/" + id, null).andExpect(jsonPath("$.fotos", hasSize(2))).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        String caminho = JsonPath.read(texto, "$.fotos[0]");
        for (var quem : new Cookie[]{marina, rafael}) {
            var resposta = pedir(quem, HttpMethod.GET, caminho, null).andExpect(status().isOk()).andReturn().getResponse();
            assertThat(resposta.getContentType()).isEqualTo("image/png");
            assertThat(resposta.getContentAsByteArray()).isEqualTo(png);
            assertThat(resposta.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
        }
        pedir(teresa, HttpMethod.GET, caminho, null).andExpect(status().isNotFound());
        mvc.perform(request(HttpMethod.GET, caminho)).andExpect(status().isUnauthorized());
        long outro = abrir(teresa, true);
        pedir(teresa, HttpMethod.GET, caminho.replace("/chamados/" + id, "/chamados/" + outro), null).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("o que não é foto, passa do tamanho ou passa de três é recusado")
    void fotosRecusadas() throws Exception {
        byte[] jpg = {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 1};
        abrirComFotos(marina, foto("<svg onload=alert(1)>".getBytes(StandardCharsets.UTF_8))).andExpect(status().isBadRequest());
        abrirComFotos(marina, "https://exemplo.com/foto.png").andExpect(status().isBadRequest());
        abrirComFotos(marina, "data:image/png;base64,***").andExpect(status().isBadRequest());
        abrirComFotos(marina, foto(java.util.Arrays.copyOf(jpg, 600_001))).andExpect(status().isBadRequest());
        abrirComFotos(marina, foto(jpg), foto(jpg), foto(jpg), foto(jpg)).andExpect(status().isBadRequest());
        pedir(marina, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("com o espaço das fotos cheio, o chamado ainda entra sem foto")
    void espacoDasFotos() throws Exception {
        long id = abrir(marina, true);
        banco.update("insert into anexo (chamado_id, tipo, tamanho, conteudo) select ?, 'image/png', 5000000, 'x' from generate_series(1, 50)", id);
        abrirComFotos(marina, foto(new byte[]{(byte) 0xff, (byte) 0xd8, (byte) 0xff})).andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").isNotEmpty());
        abrir(marina, true);
    }

    @Test
    @DisplayName("a lista diz qual foi a última fala de outra pessoa, sem entregar nota interna")
    void ultimaFala() throws Exception {
        long id = abrir(marina, true);
        pedir(marina, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$[0].ultimaFala").value(nullValue()));
        comentar(rafael, id, "Vou aí hoje.", false);
        comentar(rafael, id, "Trocar a lâmpada.", true);
        pedir(marina, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$[0].ultimaFala").value(ultima(false)));
        pedir(helena, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$[0].ultimaFala").value(ultima(true)));
        pedir(rafael, HttpMethod.GET, "/api/chamados", null).andExpect(jsonPath("$[0].ultimaFala").value(nullValue()));
    }

    // ---- ajudantes ----

    private int ultima(boolean interna) {
        return banco.queryForObject("select max(id) from comentario where interno = ?", Integer.class, interna);
    }

    private long idDe(String login) {
        return usuarios.findByLogin(login).orElseThrow().getId();
    }

    private ResultActions priorizar(Cookie quem, long id, String prioridade, LocalDate prazo, int versao) throws Exception {
        return pedir(quem, HttpMethod.PUT, "/api/chamados/" + id + "/prioridade", "{\"prioridade\":\"%s\",\"prazo\":%s,\"versao\":%d}".formatted(prioridade, prazo == null ? null : "\"" + prazo + "\"", versao));
    }

    private ResultActions designar(Cookie quem, long id, Long tecnico, int versao) throws Exception {
        return pedir(quem, HttpMethod.PUT, "/api/chamados/" + id + "/tecnico", "{\"tecnicoId\":%d,\"versao\":%d}".formatted(tecnico, versao));
    }

    private static String foto(byte[] bytes) {
        return "data:image/jpeg;base64," + java.util.Base64.getEncoder().encodeToString(bytes);
    }

    private ResultActions abrirComFotos(Cookie quem, String... fotos) throws Exception {
        return pedir(quem, HttpMethod.POST, "/api/chamados", "{\"salaId\":%d,\"categoriaId\":2,\"descricao\":\"Imagem amarelada\",\"salaUtilizavel\":true,\"fotos\":[\"%s\"]}".formatted(sala, String.join("\",\"", fotos)));
    }

    private static long lerId(ResultActions resposta) throws Exception {
        return ((Number) JsonPath.read(resposta.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8), "$.id")).longValue();
    }

    private Cookie conta(String nome, String login, Perfil perfil) throws Exception {
        usuarios.save(new Usuario(nome, login, senhas.encode(SENHA), perfil));
        var cookie = entrar(login, SENHA).andExpect(status().isOk()).andReturn().getResponse().getCookie("prontus");
        assertThat(cookie).isNotNull();
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getSecure()).isTrue();
        return cookie;
    }

    private static String lote(String nome, String bloco, String andar) {
        return "{\"salas\":[{\"nome\":\"%s\",\"bloco\":\"%s\",\"andar\":\"%s\"}]}".formatted(nome, bloco, andar);
    }

    private ResultActions entrar(String login, String senha) throws Exception {
        return mvc.perform(post("/api/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"login\":\"%s\",\"senha\":\"%s\"}".formatted(login, senha)));
    }

    private ResultActions entrarDe(String endereco, String login, String senha) throws Exception {
        return mvc.perform(post("/api/entrar").with(csrf()).with(p -> {
            p.setRemoteAddr(endereco);
            return p;
        }).contentType(MediaType.APPLICATION_JSON).content("{\"login\":\"%s\",\"senha\":\"%s\"}".formatted(login, senha)));
    }

    private ResultActions trocarSenha(Cookie quem, String atual, String nova) throws Exception {
        return pedir(quem, HttpMethod.POST, "/api/eu/senha", "{\"atual\":\"%s\",\"nova\":\"%s\"}".formatted(atual, nova));
    }

    private ResultActions cadastrar(String corpo) throws Exception {
        return mvc.perform(post("/api/cadastro").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(corpo));
    }

    private ResultActions pedir(Cookie quem, HttpMethod metodo, String caminho, String corpo) throws Exception {
        var pedido = request(metodo, caminho).cookie(quem).with(csrf());
        return mvc.perform(corpo == null ? pedido : pedido.contentType(MediaType.APPLICATION_JSON).content(corpo));
    }

    private long abrir(Cookie quem, boolean utilizavel) throws Exception {
        var corpo = "{\"salaId\":%d,\"categoriaId\":2,\"descricao\":\"Imagem amarelada\",\"salaUtilizavel\":%b}".formatted(sala, utilizavel);
        var resposta = pedir(quem, HttpMethod.POST, "/api/chamados", corpo).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return ((Number) JsonPath.read(resposta, "$.id")).longValue();
    }

    private ResultActions agir(Cookie quem, long id, String acao, int versao) throws Exception {
        return agir(quem, id, acao, versao, "");
    }

    private ResultActions agir(Cookie quem, long id, String acao, int versao, String texto) throws Exception {
        return pedir(quem, HttpMethod.POST, "/api/chamados/" + id + "/acoes", "{\"acao\":\"%s\",\"versao\":%d,\"texto\":\"%s\"}".formatted(acao, versao, texto));
    }

    private void comentar(Cookie quem, long id, String texto, boolean interno) throws Exception {
        pedir(quem, HttpMethod.POST, "/api/chamados/" + id + "/comentarios", "{\"texto\":\"%s\",\"interno\":%b}".formatted(texto, interno)).andExpect(status().isNoContent());
    }
}
