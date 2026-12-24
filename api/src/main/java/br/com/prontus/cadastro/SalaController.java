package br.com.prontus.cadastro;

import br.com.prontus.Problema;
import br.com.prontus.seguranca.Logado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
class SalaController {

    record Nova(@NotBlank(message = "Digite o nome da sala.") @Size(max = 80, message = "Nome longo demais.") String nome,
                @Size(max = 80, message = "Bloco ou andar longo demais.") String local) {
    }

    record Visita(boolean tudoCerto) {
    }

    record RondaDados(Instant em, String por, boolean tudoCerto) {
        static RondaDados de(Ronda r) {
            return r == null ? null : new RondaDados(r.getFeitaEm(), r.getTecnico().getNome(), r.isTudoCerto());
        }
    }

    record SalaDados(long id, String nome, String local, boolean ativa, RondaDados ronda) {
    }

    record CategoriaDados(long id, String nome) {
    }

    private final Salas salas;
    private final Rondas rondas;
    private final Categorias categorias;
    private final Usuarios usuarios;
    private final Clock relogio;

    SalaController(Salas salas, Rondas rondas, Categorias categorias, Usuarios usuarios, Clock relogio) {
        this.salas = salas;
        this.rondas = rondas;
        this.categorias = categorias;
        this.usuarios = usuarios;
        this.relogio = relogio;
    }

    /** A última ronda só interessa à TI: para quem abre chamado ela vai vazia. */
    @GetMapping("/salas")
    @Transactional(readOnly = true)
    public List<SalaDados> todas(@AuthenticationPrincipal Logado quem) {
        var ultimas = quem.daTI() ? rondas.ultimas().stream().collect(Collectors.toMap(r -> r.getSala().getId(), Function.identity())) : java.util.Map.<Long, Ronda>of();
        return salas.findAllByOrderByNome().stream()
                .map(s -> new SalaDados(s.getId(), s.getNome(), s.getLocal(), s.isAtiva(), RondaDados.de(ultimas.get(s.getId())))).toList();
    }

    @PostMapping("/salas")
    @ResponseStatus(HttpStatus.CREATED)
    SalaDados criar(@Valid @RequestBody Nova nova) {
        if (salas.existsByNomeIgnoreCase(nova.nome().strip())) {
            throw Problema.conflito("Já existe uma sala chamada " + nova.nome().strip() + ".");
        }
        var s = salas.save(new Sala(nova.nome(), nova.local()));
        return new SalaDados(s.getId(), s.getNome(), s.getLocal(), s.isAtiva(), null);
    }

    @PostMapping("/salas/{id}/rondas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void visitar(@PathVariable long id, @RequestBody Visita visita, @AuthenticationPrincipal Logado quem) {
        var sala = salas.findById(id).orElseThrow(() -> Problema.naoExiste("Essa sala não existe."));
        rondas.save(new Ronda(sala, usuarios.getReferenceById(quem.id()), visita.tudoCerto(), relogio.instant()));
    }

    @GetMapping("/categorias")
    List<CategoriaDados> categorias() {
        return categorias.findByAtivaTrueOrderById().stream().map(c -> new CategoriaDados(c.getId(), c.getNome())).toList();
    }
}
