package br.com.prontus.seguranca;

import br.com.prontus.Problema;
import br.com.prontus.cadastro.Perfil;
import br.com.prontus.cadastro.SenhaNova;
import br.com.prontus.cadastro.Usuario;
import br.com.prontus.cadastro.UsuarioDados;
import br.com.prontus.cadastro.Usuarios;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.Duration;

@RestController
@RequestMapping("/api")
class EntradaController {

    record Entrar(@NotBlank(message = "Digite o usuário.") @Size(max = 60, message = "Usuário longo demais.") String login,
                  @NotBlank(message = "Digite a senha.") @Size(max = 72, message = "Senha longa demais.") String senha) {
    }

    /** Sem perfil: quem se cadastra sozinho só abre chamados, e o admin muda isso depois em Pessoas. */
    record Cadastro(@NotBlank(message = "Digite o nome.") @Size(max = 120, message = "Nome longo demais.") String nome,
                    @NotBlank(message = "Digite o usuário.")
                    @Pattern(regexp = "\\s*[A-Za-z0-9._-]{2,60}\\s*", message = "O usuário aceita letras sem acento, números, ponto e traço.") String login,
                    @SenhaNova String senha) {
    }

    record TrocaDeSenha(@NotBlank(message = "Digite a senha atual.") @Size(max = 72, message = "Senha longa demais.") String atual,
                        @SenhaNova String nova) {
    }

    /** O cadastro é aberto a qualquer um na internet: este teto impede que um robô encha o banco. */
    static final int CONTAS_POR_HORA = 30;

    private final Usuarios usuarios;
    private final PasswordEncoder senhas;
    private final Sessao sessao;
    private final FreioDeLogin freio;
    private final Clock relogio;
    private final String senhaDeNinguem;

    EntradaController(Usuarios usuarios, PasswordEncoder senhas, Sessao sessao, FreioDeLogin freio, Clock relogio) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.sessao = sessao;
        this.freio = freio;
        this.relogio = relogio;
        this.senhaDeNinguem = senhas.encode("ninguém entra com esta");
    }

    @PostMapping("/entrar")
    ResponseEntity<UsuarioDados> entrar(@Valid @RequestBody Entrar dados, HttpServletRequest pedido) {
        String login = dados.login().strip().toLowerCase();
        conferirFreio(login, pedido);
        Usuario u = usuarios.findByLogin(login).orElse(null);
        // Confere uma senha mesmo quando o usuário não existe: assim o tempo de resposta não entrega quem tem conta.
        boolean certa = senhas.matches(dados.senha(), u == null ? senhaDeNinguem : u.getSenhaHash());
        if (u == null || !certa || !u.isAtivo()) {
            freio.errou(login, pedido.getRemoteAddr());
            throw new Problema(HttpStatus.UNAUTHORIZED, "Usuário ou senha não conferem.");
        }
        freio.acertou(login, pedido.getRemoteAddr());
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, sessao.abrir(u).toString()).body(UsuarioDados.de(u));
    }

    @PostMapping("/cadastro")
    ResponseEntity<UsuarioDados> cadastrar(@Valid @RequestBody Cadastro dados) {
        if (usuarios.criadosDesde(relogio.instant().minus(Duration.ofHours(1))) >= CONTAS_POR_HORA) {
            throw new Problema(HttpStatus.TOO_MANY_REQUESTS, "Muitas contas novas agora. Tente de novo mais tarde ou peça ao admin.");
        }
        var u = new Usuario(dados.nome(), dados.login(), senhas.encode(dados.senha()), Perfil.SOLICITANTE);
        if (usuarios.existsByLogin(u.getLogin())) {
            throw Problema.conflito("O usuário " + u.getLogin() + " já existe. Escolha outro.");
        }
        usuarios.save(u);
        return ResponseEntity.status(HttpStatus.CREATED).header(HttpHeaders.SET_COOKIE, sessao.abrir(u).toString()).body(UsuarioDados.de(u));
    }

    @PostMapping("/sair")
    ResponseEntity<Void> sair() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, sessao.fechar().toString()).build();
    }

    @GetMapping("/eu")
    UsuarioDados eu(@AuthenticationPrincipal Logado quem) {
        return UsuarioDados.de(usuarios.findById(quem.id()).orElseThrow());
    }

    /** Troca a própria senha. As outras sessões da pessoa caem na hora, e só esta continua. */
    @PostMapping("/eu/senha")
    @Transactional
    public ResponseEntity<Void> trocarSenha(@Valid @RequestBody TrocaDeSenha dados, @AuthenticationPrincipal Logado quem, HttpServletRequest pedido) {
        var u = usuarios.findById(quem.id()).orElseThrow();
        conferirFreio(u.getLogin(), pedido);
        if (!senhas.matches(dados.atual(), u.getSenhaHash())) {
            freio.errou(u.getLogin(), pedido.getRemoteAddr());
            throw new Problema(HttpStatus.BAD_REQUEST, "A senha atual não confere.");
        }
        if (dados.nova().equals(dados.atual())) {
            throw new Problema(HttpStatus.BAD_REQUEST, "A senha nova é igual à atual. Escolha outra.");
        }
        u.mudarSenha(senhas.encode(dados.nova()));
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, sessao.abrir(u).toString()).build();
    }

    private void conferirFreio(String login, HttpServletRequest pedido) {
        if (freio.travado(login, pedido.getRemoteAddr())) {
            throw new Problema(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Espere 5 minutos e tente de novo.");
        }
    }
}
