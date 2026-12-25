package br.com.prontus.chamado;

import br.com.prontus.Problema;
import br.com.prontus.cadastro.Categorias;
import br.com.prontus.cadastro.Salas;
import br.com.prontus.cadastro.Usuario;
import br.com.prontus.cadastro.Usuarios;
import br.com.prontus.seguranca.Logado;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
@Transactional
class ChamadoService {

    private static final Duration LISTA = Duration.ofDays(180);
    private static final Duration HISTORICO_DA_SALA = Duration.ofDays(90);

    /** O cadastro é aberto a qualquer um: estes tetos impedem que uma conta encha a fila ou o banco. A TI não tem teto. */
    static final int CHAMADOS_POR_HORA = 10;
    static final int MENSAGENS_POR_HORA = 60;

    private final Chamados chamados;
    private final Comentarios comentarios;
    private final Eventos eventos;
    private final Salas salas;
    private final Categorias categorias;
    private final Usuarios usuarios;
    private final Clock relogio;

    ChamadoService(Chamados chamados, Comentarios comentarios, Eventos eventos, Salas salas, Categorias categorias, Usuarios usuarios, Clock relogio) {
        this.chamados = chamados;
        this.comentarios = comentarios;
        this.eventos = eventos;
        this.salas = salas;
        this.categorias = categorias;
        this.usuarios = usuarios;
        this.relogio = relogio;
    }

    @Transactional(readOnly = true)
    List<Dados.Resumo> listar(Logado quem) {
        Instant desde = relogio.instant().minus(LISTA);
        var lista = quem.daTI() ? chamados.daTI(desde) : chamados.de(quem.id(), desde);
        return lista.stream().map(Dados.Resumo::de).toList();
    }

    @Transactional(readOnly = true)
    Dados.Completo ver(long id, Logado quem) {
        var c = achar(id, quem);
        var falas = comentarios.doChamado(id).stream().filter(f -> quem.daTI() || !f.isInterno()).map(Dados.Fala::de).toList();
        var sala = quem.daTI()
                ? chamados.daSala(c.getSala().getId(), id, relogio.instant().minus(HISTORICO_DA_SALA)).stream().map(Dados.Vizinho::de).toList()
                : List.<Dados.Vizinho>of();
        return Dados.Completo.de(c, falas, eventos.doChamado(id).stream().map(Dados.Mudanca::de).toList(), sala);
    }

    Dados.Resumo abrir(long salaId, long categoriaId, String descricao, boolean salaUtilizavel, Logado quem) {
        if (!quem.daTI() && chamados.abertosPor(quem.id(), umaHoraAtras()) >= CHAMADOS_POR_HORA) {
            throw new Problema(HttpStatus.TOO_MANY_REQUESTS, "Você abriu muitos chamados agora. Espere um pouco ou fale com a TI.");
        }
        var sala = salas.findById(salaId).filter(s -> s.isAtiva()).orElseThrow(() -> Problema.naoExiste("Esse lugar não existe."));
        var categoria = categorias.findById(categoriaId).filter(k -> k.isAtiva()).orElseThrow(() -> Problema.naoExiste("Esse tipo de problema não existe."));
        var autor = pessoa(quem);
        var agora = relogio.instant();
        var c = chamados.save(new Chamado(sala, categoria, autor, descricao, salaUtilizavel, agora));
        eventos.save(new Evento(c, autor, "status", null, Status.ABERTO.nome, agora));
        return Dados.Resumo.de(c);
    }

    void agir(long id, Acao acao, int versao, String texto, Logado quem) {
        var c = achar(id, quem);
        c.conferirVersao(versao);
        var autor = pessoa(quem);
        var agora = relogio.instant();
        var antes = c.getStatus();
        c.aplicar(acao, autor, agora);
        eventos.save(new Evento(c, autor, "status", antes.nome, c.getStatus().nome, agora));
        if (texto != null && !texto.isBlank()) {
            comentarios.save(new Comentario(c, autor, texto, false, agora));
        }
    }

    void priorizar(long id, Prioridade nova, int versao, Logado quem) {
        if (!quem.daTI()) {
            throw new Problema(HttpStatus.FORBIDDEN, "Só a TI muda a prioridade.");
        }
        var c = achar(id, quem);
        c.conferirVersao(versao);
        var antes = c.getPrioridade();
        if (antes == nova) {
            return;
        }
        c.priorizar(nova);
        eventos.save(new Evento(c, pessoa(quem), "prioridade", antes.nome, nova.nome, relogio.instant()));
    }

    void comentar(long id, String texto, boolean interno, Logado quem) {
        var c = achar(id, quem);
        if (c.getStatus().fim()) {
            throw Problema.conflito("Este chamado já terminou. Se o problema voltou, abra um novo.");
        }
        if (!quem.daTI() && comentarios.escritosPor(quem.id(), umaHoraAtras()) >= MENSAGENS_POR_HORA) {
            throw new Problema(HttpStatus.TOO_MANY_REQUESTS, "Foram muitas mensagens agora. Espere um pouco e tente de novo.");
        }
        comentarios.save(new Comentario(c, pessoa(quem), texto, interno && quem.daTI(), relogio.instant()));
    }

    /** Para quem não é da TI, o chamado de outra pessoa simplesmente não existe. */
    private Chamado achar(long id, Logado quem) {
        return chamados.completo(id)
                .filter(c -> quem.daTI() || c.getSolicitante().getId() == quem.id())
                .orElseThrow(() -> Problema.naoExiste("Este chamado não existe ou não é seu."));
    }

    private Instant umaHoraAtras() {
        return relogio.instant().minus(Duration.ofHours(1));
    }

    private Usuario pessoa(Logado quem) {
        return usuarios.findById(quem.id()).orElseThrow();
    }
}
