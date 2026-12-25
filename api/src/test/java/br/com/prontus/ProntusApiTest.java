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
        sala = salas.save(new Sala("Sala 7", "Bloco A")).getId();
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
        pedir(rafael, HttpMethod.POST, "/api/salas", "{\"nome\":\"Sala 9\",\"local\":\"\"}").andExpect(status().isForbidden());
        pedir(helena, HttpMethod.POST, "/api/salas", "{\"nome\":\"sala 7\",\"local\":\"\"}").andExpect(status().isConflict());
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

    // ---- ajudantes ----

    private Cookie conta(String nome, String login, Perfil perfil) throws Exception {
        usuarios.save(new Usuario(nome, login, senhas.encode(SENHA), perfil));
        var cookie = entrar(login, SENHA).andExpect(status().isOk()).andReturn().getResponse().getCookie("prontus");
        assertThat(cookie).isNotNull();
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getSecure()).isTrue();
        return cookie;
    }

    private ResultActions entrar(String login, String senha) throws Exception {
        return mvc.perform(post("/api/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"login\":\"%s\",\"senha\":\"%s\"}".formatted(login, senha)));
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
