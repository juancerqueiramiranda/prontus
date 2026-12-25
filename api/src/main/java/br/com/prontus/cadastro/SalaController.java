package br.com.prontus.cadastro;

import br.com.prontus.Problema;
import br.com.prontus.seguranca.Logado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
class SalaController {

    /** Sem tipo, é sala. */
    record Nova(TipoDeLugar tipo, @NotBlank(message = "Falta o nome.") @Size(max = 80, message = "Nome longo demais.") String nome,
                @Size(max = 80, message = "Nome do bloco longo demais.") String bloco,
                @Size(max = 40, message = "Nome do andar longo demais.") String andar) {
    }

    record Lote(@NotEmpty(message = "Nada para criar.") @Size(max = 1000, message = "Crie até 1000 de cada vez.") List<@Valid @NotNull Nova> salas) {
    }

    record Criadas(int criadas, int repetidas) {
    }

    /** Sem nome ou sem tipo, eles ficam como estão. */
    record Mudanca(@NotEmpty(message = "Escolha os lugares.") @Size(max = 5000, message = "Lugares demais de uma vez.") List<@NotNull Long> ids,
                   TipoDeLugar tipo,
                   @Size(max = 80, message = "Nome longo demais.") String nome,
                   @Size(max = 80, message = "Nome do bloco longo demais.") String bloco,
                   @Size(max = 40, message = "Nome do andar longo demais.") String andar) {
    }

    record Escolhidas(@NotEmpty(message = "Escolha os lugares.") @Size(max = 5000, message = "Lugares demais de uma vez.") List<@NotNull Long> ids) {
    }

    record Visita(boolean tudoCerto) {
    }

    record RondaDados(Instant em, String por, boolean tudoCerto) {
        static RondaDados de(Ronda r) {
            return r == null ? null : new RondaDados(r.getFeitaEm(), r.getTecnico().getNome(), r.isTudoCerto());
        }
    }

    record SalaDados(long id, TipoDeLugar tipo, String nome, String bloco, String andar, String local, boolean ativa, RondaDados ronda) {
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
                .map(s -> new SalaDados(s.getId(), s.getTipo(), s.getNome(), s.getBloco(), s.getAndar(), s.getLocal(), s.isAtiva(), RondaDados.de(ultimas.get(s.getId())))).toList();
    }

    /** Cria uma ou centenas. As que já existem no mesmo lugar são puladas, então dá para repetir o pedido sem medo. */
    @PostMapping("/salas")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Criadas criar(@Valid @RequestBody Lote lote) {
        var unicas = new LinkedHashMap<String, Sala>();
        for (var n : lote.salas()) {
            var s = new Sala(n.nome(), n.bloco(), n.andar());
            if (n.tipo() != null) {
                s.virar(n.tipo());
            }
            unicas.putIfAbsent((s.getNome() + "\n" + s.getBloco() + "\n" + s.getAndar()).toLowerCase(Locale.ROOT), s);
        }
        int criadas = salas.criar(coluna(unicas.values(), s -> s.getTipo().name()), coluna(unicas.values(), Sala::getNome), coluna(unicas.values(), Sala::getBloco), coluna(unicas.values(), Sala::getAndar));
        return new Criadas(criadas, lote.salas().size() - criadas);
    }

    @PatchMapping("/salas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void mudar(@Valid @RequestBody Mudanca m) {
        if (m.nome() != null && (m.nome().isBlank() || m.ids().size() > 1)) {
            throw new Problema(HttpStatus.BAD_REQUEST, m.nome().isBlank() ? "Falta o nome." : "Mude um nome por vez.");
        }
        for (var s : salas.findByIdInAndAtivaTrue(m.ids())) {
            if (m.nome() != null) {
                s.renomear(m.nome());
            }
            if (m.tipo() != null) {
                s.virar(m.tipo());
            }
            s.mudarPara(m.bloco(), m.andar());
        }
        try {
            salas.flush();
        } catch (DataIntegrityViolationException e) {
            throw Problema.conflito("Esse nome já existe nesse bloco e andar.");
        }
    }

    @PostMapping("/salas/apagar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void apagar(@Valid @RequestBody Escolhidas e) {
        var ocupadas = salas.comChamadoAberto(e.ids());
        if (!ocupadas.isEmpty()) {
            throw Problema.conflito(ocupadas.size() == 1 ? ocupadas.getFirst() + " tem chamado em aberto. Resolva antes de apagar."
                    : ocupadas.size() + " desses lugares têm chamado em aberto. Resolva antes de apagar.");
        }
        salas.apagarSemUso(e.ids());
        salas.desativar(e.ids());
    }

    private static String[] coluna(Collection<Sala> salas, Function<Sala, String> parte) {
        return salas.stream().map(parte).map(t -> t == null ? "" : t).toArray(String[]::new);
    }

    @PostMapping("/salas/{id}/rondas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void visitar(@PathVariable long id, @RequestBody Visita visita, @AuthenticationPrincipal Logado quem) {
        var sala = salas.findById(id).orElseThrow(() -> Problema.naoExiste("Esse lugar não existe."));
        rondas.save(new Ronda(sala, usuarios.getReferenceById(quem.id()), visita.tudoCerto(), relogio.instant()));
    }

    @GetMapping("/categorias")
    List<CategoriaDados> categorias() {
        return categorias.findByAtivaTrueOrderById().stream().map(c -> new CategoriaDados(c.getId(), c.getNome())).toList();
    }
}
