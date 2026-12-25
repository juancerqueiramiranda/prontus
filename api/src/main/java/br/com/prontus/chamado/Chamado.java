package br.com.prontus.chamado;

import br.com.prontus.Problema;
import br.com.prontus.cadastro.Categoria;
import br.com.prontus.cadastro.Perfil;
import br.com.prontus.cadastro.Sala;
import br.com.prontus.cadastro.Usuario;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Version;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.time.LocalDate;

@Entity
class Chamado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    private Sala sala;
    @ManyToOne(fetch = FetchType.LAZY)
    private Categoria categoria;
    @ManyToOne(fetch = FetchType.LAZY)
    private Usuario solicitante;
    @ManyToOne(fetch = FetchType.LAZY)
    private Usuario tecnico;
    private String descricao;
    private boolean salaUtilizavel;
    @Enumerated(EnumType.STRING)
    private Prioridade prioridade;
    @Enumerated(EnumType.STRING)
    private Status status = Status.ABERTO;
    private LocalDate prazo;
    private Instant abertoEm;
    private Instant prontoEm;
    private Instant encerradoEm;
    @Version
    private int versao;

    protected Chamado() {
    }

    /** Sala que não dá para usar entra como urgente. */
    Chamado(Sala sala, Categoria categoria, Usuario solicitante, String descricao, boolean salaUtilizavel, Instant agora) {
        this.sala = sala;
        this.categoria = categoria;
        this.solicitante = solicitante;
        this.descricao = descricao.strip();
        this.salaUtilizavel = salaUtilizavel;
        this.prioridade = salaUtilizavel ? Prioridade.NORMAL : Prioridade.URGENTE;
        this.abertoEm = agora;
    }

    void aplicar(Acao acao, Usuario quem, Instant agora) {
        boolean dono = solicitante.getId().equals(quem.getId());
        boolean pode = switch (acao.quem) {
            case TI -> quem.getPerfil().daTI();
            case DONO -> dono || quem.getPerfil() == Perfil.ADMIN;
        };
        if (!pode) {
            throw new Problema(HttpStatus.FORBIDDEN, "Você não pode fazer isso neste chamado.");
        }
        if (!acao.podeSairDe(status)) {
            throw Problema.conflito("Esta ação não vale mais para este chamado.");
        }
        status = acao.destino;
        switch (acao) {
            case ASSUMIR -> tecnico = quem;
            case CONCLUIR -> prontoEm = agora;
            case REABRIR -> prontoEm = null;
            case CONFIRMAR, CANCELAR -> encerradoEm = agora;
            case AGUARDAR, RETOMAR -> {
            }
        }
    }

    void fecharSemResposta(Instant agora) {
        status = Status.ENCERRADO;
        encerradoEm = agora;
    }

    /** O prazo é o dia combinado. Urgente é para agora e baixa pode esperar, então só a normal tem dia. */
    void priorizar(Prioridade nova, LocalDate dia) {
        if (status.fim()) {
            throw Problema.conflito("Este chamado já terminou.");
        }
        prioridade = nova;
        prazo = dia;
    }

    /** Enquanto ninguém começou, dá para deixar sem técnico de novo. */
    void designar(Usuario novo) {
        if (status.fim() || status == Status.PRONTO) {
            throw Problema.conflito("Este chamado já ficou pronto.");
        }
        if (novo == null && status != Status.ABERTO) {
            throw Problema.conflito("Este chamado já começou. Escolha quem vai continuar.");
        }
        tecnico = novo;
    }

    /** Recusa a mudança se a tela da pessoa estava desatualizada. */
    void conferirVersao(int vista) {
        if (vista != versao) {
            throw Problema.conflito("Alguém mexeu neste chamado agora. Confira como ficou e tente de novo.");
        }
    }

    Long getId() {
        return id;
    }

    Sala getSala() {
        return sala;
    }

    Categoria getCategoria() {
        return categoria;
    }

    Usuario getSolicitante() {
        return solicitante;
    }

    Usuario getTecnico() {
        return tecnico;
    }

    String getDescricao() {
        return descricao;
    }

    boolean isSalaUtilizavel() {
        return salaUtilizavel;
    }

    Prioridade getPrioridade() {
        return prioridade;
    }

    LocalDate getPrazo() {
        return prazo;
    }

    Status getStatus() {
        return status;
    }

    Instant getAbertoEm() {
        return abertoEm;
    }

    Instant getProntoEm() {
        return prontoEm;
    }

    Instant getEncerradoEm() {
        return encerradoEm;
    }

    int getVersao() {
        return versao;
    }
}
