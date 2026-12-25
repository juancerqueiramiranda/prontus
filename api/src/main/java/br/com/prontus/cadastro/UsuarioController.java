package br.com.prontus.cadastro;

import br.com.prontus.Problema;
import br.com.prontus.seguranca.Logado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
class UsuarioController {

    record Novo(@NotBlank(message = "Digite o nome.") @Size(max = 120, message = "Nome longo demais.") String nome,
                @NotBlank(message = "Digite o usuário.")
                @Pattern(regexp = "\\s*[A-Za-z0-9._-]{2,60}\\s*", message = "O usuário aceita letras sem acento, números, ponto e traço.") String login,
                @SenhaNova String senha,
                @NotNull(message = "Escolha o perfil.") Perfil perfil) {
    }

    record Mudanca(Perfil perfil, Boolean ativo) {
    }

    record SenhaProvisoria(@SenhaNova String nova) {
    }

    private static final Logger LOG = LoggerFactory.getLogger(UsuarioController.class);

    private final Usuarios usuarios;
    private final PasswordEncoder senhas;

    UsuarioController(Usuarios usuarios, PasswordEncoder senhas) {
        this.usuarios = usuarios;
        this.senhas = senhas;
    }

    @GetMapping
    List<UsuarioDados> todos() {
        return usuarios.findAllByOrderByNome().stream().map(UsuarioDados::de).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    UsuarioDados criar(@Valid @RequestBody Novo novo) {
        var u = new Usuario(novo.nome(), novo.login(), senhas.encode(novo.senha()), novo.perfil());
        if (usuarios.existsByLogin(u.getLogin())) {
            throw Problema.conflito("O usuário " + u.getLogin() + " já existe.");
        }
        return UsuarioDados.de(usuarios.save(u));
    }

    @PatchMapping("/{id}")
    @Transactional
    public UsuarioDados mudar(@PathVariable long id, @RequestBody Mudanca m, @AuthenticationPrincipal Logado quem) {
        // Evita que o último admin tire o próprio acesso sem querer.
        if (id == quem.id()) {
            throw Problema.conflito("Você não pode mudar o próprio acesso.");
        }
        var u = usuarios.findById(id).orElseThrow(() -> Problema.naoExiste("Essa pessoa não existe."));
        if (m.perfil() != null) {
            u.mudarPerfil(m.perfil());
        }
        if (m.ativo() != null) {
            u.mudarAcesso(m.ativo());
        }
        return UsuarioDados.de(u);
    }

    /** Para quem esqueceu a senha. A sessão aberta da pessoa cai, e ela troca a provisória depois de entrar. */
    @PutMapping("/{id}/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void redefinirSenha(@PathVariable long id, @Valid @RequestBody SenhaProvisoria dados, @AuthenticationPrincipal Logado quem) {
        // A própria senha só muda com a atual em mãos: um computador deixado aberto não basta para tomar a conta.
        if (id == quem.id()) {
            throw Problema.conflito("Para mudar a sua senha, use Trocar senha no menu da sua conta.");
        }
        var u = usuarios.findById(id).orElseThrow(() -> Problema.naoExiste("Essa pessoa não existe."));
        u.mudarSenha(senhas.encode(dados.nova()));
        LOG.info("Senha da conta {} redefinida pelo admin {}.", id, quem.id());
    }
}
