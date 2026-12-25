package br.com.prontus.cadastro;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** O time de TI: se ele está ligado e quem faz parte. */
@RestController
@RequestMapping("/api")
class EquipeController {

    record AjustesDados(@NotNull(message = "Diga se o time fica ligado.") Boolean timeDeTi) {
    }

    record Membro(long id, String nome) {
    }

    private final AjustesGuardados ajustes;
    private final Usuarios usuarios;

    EquipeController(AjustesGuardados ajustes, Usuarios usuarios) {
        this.ajustes = ajustes;
        this.usuarios = usuarios;
    }

    @GetMapping("/ajustes")
    AjustesDados ver() {
        return new AjustesDados(ajustes.atuais().isTimeDeTi());
    }

    @PutMapping("/ajustes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void mudar(@Valid @RequestBody AjustesDados dados) {
        ajustes.atuais().ligarTimeDeTi(dados.timeDeTi());
    }

    @GetMapping("/equipe")
    List<Membro> equipe() {
        return usuarios.findByAtivoTrueAndPerfilNotOrderByNome(Perfil.SOLICITANTE).stream().map(u -> new Membro(u.getId(), u.getNome())).toList();
    }
}
