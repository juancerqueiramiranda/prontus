package br.com.prontus.seguranca;

import br.com.prontus.Problema;
import br.com.prontus.cadastro.Usuario;
import br.com.prontus.cadastro.UsuarioDados;
import br.com.prontus.cadastro.Usuarios;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class EntradaController {

    record Entrar(@NotBlank(message = "Digite o usuário.") @Size(max = 60, message = "Usuário longo demais.") String login,
                  @NotBlank(message = "Digite a senha.") @Size(max = 72, message = "Senha longa demais.") String senha) {
    }

    private final Usuarios usuarios;
    private final PasswordEncoder senhas;
    private final Sessao sessao;
    private final FreioDeLogin freio;
    private final String senhaDeNinguem;

    EntradaController(Usuarios usuarios, PasswordEncoder senhas, Sessao sessao, FreioDeLogin freio) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.sessao = sessao;
        this.freio = freio;
        this.senhaDeNinguem = senhas.encode("ninguém entra com esta");
    }

    @PostMapping("/entrar")
    ResponseEntity<UsuarioDados> entrar(@Valid @RequestBody Entrar dados) {
        String login = dados.login().strip().toLowerCase();
        if (freio.travado(login)) {
            throw new Problema(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Espere 5 minutos e tente de novo.");
        }
        Usuario u = usuarios.findByLogin(login).orElse(null);
        // Confere uma senha mesmo quando o usuário não existe: assim o tempo de resposta não entrega quem tem conta.
        boolean certa = senhas.matches(dados.senha(), u == null ? senhaDeNinguem : u.getSenhaHash());
        if (u == null || !certa || !u.isAtivo()) {
            freio.errou(login);
            throw new Problema(HttpStatus.UNAUTHORIZED, "Usuário ou senha não conferem.");
        }
        freio.acertou(login);
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, sessao.abrir(u.getId()).toString()).body(UsuarioDados.de(u));
    }

    @PostMapping("/sair")
    ResponseEntity<Void> sair() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, sessao.fechar().toString()).build();
    }

    @GetMapping("/eu")
    UsuarioDados eu(@AuthenticationPrincipal Logado quem) {
        return UsuarioDados.de(usuarios.findById(quem.id()).orElseThrow());
    }
}
