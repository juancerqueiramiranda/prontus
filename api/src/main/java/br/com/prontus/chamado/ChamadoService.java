package br.com.prontus.chamado;

import br.com.prontus.Problema;
import br.com.prontus.cadastro.AjustesGuardados;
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
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional
class ChamadoService {

    private static final Duration LISTA = Duration.ofDays(180);
    private static final Duration HISTORICO_DA_SALA = Duration.ofDays(90);

    /** O cadastro é aberto a qualquer um: estes tetos impedem que uma conta encha a fila ou o banco. A TI não tem teto. */
    static final int CHAMADOS_POR_HORA = 10;
    static final int MENSAGENS_POR_HORA = 60;

    /** O banco gratuito tem 500 MB. Quando as fotos chegam aqui, os chamados continuam entrando, só que sem foto. */
    static final long ESPACO_PARA_FOTOS = 250_000_000;

    private final Chamados chamados;
    private final Comentarios comentarios;
    private final Eventos eventos;
    private final Anexos anexos;
    private final AjustesGuardados ajustes;
    private final Salas salas;
    private final Categorias categorias;
    private final Usuarios usuarios;
    private final Clock relogio;

    ChamadoService(Chamados chamados, Comentarios comentarios, Eventos eventos, Anexos anexos, AjustesGuardados ajustes, Salas salas, Categorias categorias, Usuarios usuarios, Clock relogio) {
        this.chamados = chamados;
        this.comentarios = comentarios;
        this.eventos = eventos;
        this.anexos = anexos;
        this.ajustes = ajustes;
        this.salas = salas;
        this.categorias = categorias;
        this.usuarios = usuarios;
        this.relogio = relogio;
    }

    @Transactional(readOnly = true)
    List<Dados.Resumo> listar(Logado quem) {
        Instant desde = relogio.instant().minus(LISTA);
        var lista = quem.daTI() ? chamados.daTI(desde) : chamados.de(quem.id(), desde);
        var falas = comentarios.ultimasDeOutros(quem.id(), quem.daTI()).stream().collect(Collectors.toMap(Comentarios.Ultima::getChamado, Comentarios.Ultima::getFala));
        return lista.stream().map(c -> Dados.Resumo.de(c, falas.get(c.getId()))).toList();
    }

    @Transactional(readOnly = true)
    Dados.Completo ver(long id, Logado quem) {
        var c = achar(id, quem);
        var falas = comentarios.doChamado(id).stream().filter(f -> quem.daTI() || !f.isInterno()).map(Dados.Fala::de).toList();
        var sala = quem.daTI()
                ? chamados.daSala(c.getSala().getId(), id, relogio.instant().minus(HISTORICO_DA_SALA)).stream().map(Dados.Vizinho::de).toList()
                : List.<Dados.Vizinho>of();
        var fotos = anexos.doChamado(id).stream().map(foto -> "/api/chamados/" + id + "/fotos/" + foto).toList();
        return Dados.Completo.de(c, falas, eventos.doChamado(id).stream().map(Dados.Mudanca::de).toList(), fotos, sala);
    }

    /** Quem não pode ver o chamado também não vê a foto. */
    @Transactional(readOnly = true)
    Anexo foto(long id, long foto, Logado quem) {
        achar(id, quem);
        return anexos.achar(foto, id).orElseThrow(() -> Problema.naoExiste("Essa foto não existe."));
    }

    Dados.Resumo abrir(long salaId, long categoriaId, String descricao, boolean salaUtilizavel, List<String> fotos, Logado quem) {
        if (!quem.daTI() && chamados.abertosPor(quem.id(), umaHoraAtras()) >= CHAMADOS_POR_HORA) {
            throw new Problema(HttpStatus.TOO_MANY_REQUESTS, "Você abriu muitos chamados agora. Espere um pouco ou fale com a TI.");
        }
        var sala = salas.findById(salaId).filter(s -> s.isAtiva()).orElseThrow(() -> Problema.naoExiste("Esse lugar não existe."));
        var categoria = categorias.findById(categoriaId).filter(k -> k.isAtiva()).orElseThrow(() -> Problema.naoExiste("Esse tipo de problema não existe."));
        var conferidas = fotos.stream().map(Foto::ler).toList();
        if (!conferidas.isEmpty() && anexos.espacoUsado() >= ESPACO_PARA_FOTOS) {
            throw Problema.conflito("O espaço para fotos acabou. Abra o chamado sem foto e avise a TI.");
        }
        var autor = pessoa(quem);
        var agora = relogio.instant();
        var c = chamados.save(new Chamado(sala, categoria, autor, descricao, salaUtilizavel, agora));
        eventos.save(new Evento(c, autor, "status", null, Status.ABERTO.nome, agora));
        conferidas.forEach(f -> anexos.save(new Anexo(c, f, agora)));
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

    /** Urgente é para agora, normal pode ter um dia marcado e baixa pode esperar. */
    void priorizar(long id, Prioridade nova, LocalDate prazo, int versao, Logado quem) {
        if (!quem.daTI()) {
            throw new Problema(HttpStatus.FORBIDDEN, "Só a TI muda a prioridade.");
        }
        var c = achar(id, quem);
        c.conferirVersao(versao);
        var antes = c.getPrioridade();
        var prazoAntes = c.getPrazo();
        if (antes == nova && Objects.equals(prazoAntes, prazo)) {
            return;
        }
        if (prazo != null) {
            var hoje = LocalDate.ofInstant(relogio.instant(), FechamentoAutomatico.FUSO);
            if (nova != Prioridade.NORMAL) {
                throw new Problema(HttpStatus.BAD_REQUEST, "Só a prioridade normal tem um dia marcado.");
            }
            if (prazo.isBefore(hoje) || prazo.isAfter(hoje.plusYears(1))) {
                throw new Problema(HttpStatus.BAD_REQUEST, "Escolha um dia de hoje até daqui a um ano.");
            }
        }
        c.priorizar(nova, prazo);
        eventos.save(prazo == null ? new Evento(c, pessoa(quem), "prioridade", antes.nome, nova.nome, relogio.instant())
                : new Evento(c, pessoa(quem), "prazo", prazoAntes == null ? null : prazoAntes.toString(), prazo.toString(), relogio.instant()));
    }

    /** Com o time de TI ligado, qualquer pessoa da equipe diz quem cuida do chamado, e pode passar para outra no meio do caminho. */
    void designar(long id, Long tecnicoId, int versao, Logado quem) {
        if (!quem.daTI()) {
            throw new Problema(HttpStatus.FORBIDDEN, "Só a TI diz quem cuida do chamado.");
        }
        if (!ajustes.atuais().isTimeDeTi()) {
            throw Problema.conflito("O time de TI está desligado. O admin liga em Pessoas.");
        }
        var c = achar(id, quem);
        c.conferirVersao(versao);
        var antes = c.getTecnico();
        var novo = tecnicoId == null ? null : usuarios.findById(tecnicoId).filter(u -> u.isAtivo() && u.getPerfil().daTI())
                .orElseThrow(() -> Problema.naoExiste("Essa pessoa não está no time de TI."));
        if (Objects.equals(antes == null ? null : antes.getId(), tecnicoId)) {
            return;
        }
        c.designar(novo);
        eventos.save(new Evento(c, pessoa(quem), "tecnico", antes == null ? null : antes.getNome(), novo == null ? null : novo.getNome(), relogio.instant()));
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
