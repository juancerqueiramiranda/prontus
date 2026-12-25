package br.com.prontus.chamado;

import br.com.prontus.seguranca.Logado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/chamados")
class ChamadoController {

    record Novo(@NotNull(message = "Escolha o lugar.") Long salaId,
                @NotNull(message = "Diga o que deu problema.") Long categoriaId,
                @NotBlank(message = "Conte o que aconteceu.") @Size(max = 2000, message = "O texto passou de 2000 letras.") String descricao,
                @NotNull(message = "Diga se dá para usar.") Boolean salaUtilizavel,
                @Size(max = Foto.POR_CHAMADO, message = "São até 3 fotos.") List<@NotNull @Size(max = 1_000_000, message = "A foto é grande demais. Tente outra.") String> fotos) {
    }

    record PedidoDeAcao(@NotNull(message = "Escolha a ação.") Acao acao, int versao,
                        @Size(max = 2000, message = "O texto passou de 2000 letras.") String texto) {
    }

    record PedidoDePrioridade(@NotNull(message = "Escolha a prioridade.") Prioridade prioridade, LocalDate prazo, int versao) {
    }

    /** Sem técnico, o chamado volta a esperar alguém. */
    record PedidoDeTecnico(Long tecnicoId, int versao) {
    }

    record NovoComentario(@NotBlank(message = "Escreva a mensagem.") @Size(max = 2000, message = "O texto passou de 2000 letras.") String texto, boolean interno) {
    }

    private final ChamadoService servico;

    ChamadoController(ChamadoService servico) {
        this.servico = servico;
    }

    @GetMapping
    List<Dados.Resumo> listar(@AuthenticationPrincipal Logado quem) {
        return servico.listar(quem);
    }

    @GetMapping("/{id}")
    Dados.Completo ver(@PathVariable long id, @AuthenticationPrincipal Logado quem) {
        return servico.ver(id, quem);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Dados.Resumo abrir(@Valid @RequestBody Novo n, @AuthenticationPrincipal Logado quem) {
        return servico.abrir(n.salaId(), n.categoriaId(), n.descricao(), n.salaUtilizavel(), n.fotos() == null ? List.of() : n.fotos(), quem);
    }

    @PostMapping("/{id}/acoes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void agir(@PathVariable long id, @Valid @RequestBody PedidoDeAcao p, @AuthenticationPrincipal Logado quem) {
        servico.agir(id, p.acao(), p.versao(), p.texto(), quem);
    }

    @PutMapping("/{id}/prioridade")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void priorizar(@PathVariable long id, @Valid @RequestBody PedidoDePrioridade p, @AuthenticationPrincipal Logado quem) {
        servico.priorizar(id, p.prioridade(), p.prazo(), p.versao(), quem);
    }

    @PutMapping("/{id}/tecnico")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void designar(@PathVariable long id, @RequestBody PedidoDeTecnico p, @AuthenticationPrincipal Logado quem) {
        servico.designar(id, p.tecnicoId(), p.versao(), quem);
    }

    /** A foto nunca muda, então o navegador pode guardar. Só o dele: ela não é pública. */
    @GetMapping("/{id}/fotos/{foto}")
    ResponseEntity<byte[]> foto(@PathVariable long id, @PathVariable long foto, @AuthenticationPrincipal Logado quem) {
        var f = servico.foto(id, foto, quem);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(f.getTipo())).cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate()).body(f.getConteudo());
    }

    @PostMapping("/{id}/comentarios")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void comentar(@PathVariable long id, @Valid @RequestBody NovoComentario n, @AuthenticationPrincipal Logado quem) {
        servico.comentar(id, n.texto(), n.interno(), quem);
    }
}
