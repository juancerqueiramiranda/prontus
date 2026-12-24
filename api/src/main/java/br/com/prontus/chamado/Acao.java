package br.com.prontus.chamado;

import java.util.EnumSet;
import java.util.Set;

import static br.com.prontus.chamado.Status.ABERTO;
import static br.com.prontus.chamado.Status.AGUARDANDO;
import static br.com.prontus.chamado.Status.CANCELADO;
import static br.com.prontus.chamado.Status.EM_ANDAMENTO;
import static br.com.prontus.chamado.Status.ENCERRADO;
import static br.com.prontus.chamado.Status.PRONTO;

/** O caminho do chamado: de onde cada ação pode sair, aonde chega e quem pode fazer. */
enum Acao {
    ASSUMIR(EM_ANDAMENTO, Quem.TI, ABERTO),
    AGUARDAR(AGUARDANDO, Quem.TI, EM_ANDAMENTO),
    RETOMAR(EM_ANDAMENTO, Quem.TI, AGUARDANDO),
    CONCLUIR(PRONTO, Quem.TI, EM_ANDAMENTO, AGUARDANDO),
    CONFIRMAR(ENCERRADO, Quem.DONO, PRONTO),
    REABRIR(EM_ANDAMENTO, Quem.DONO, PRONTO),
    CANCELAR(CANCELADO, Quem.DONO, ABERTO);

    /** DONO é quem abriu o chamado. O admin também pode, para não deixar chamado preso. */
    enum Quem {TI, DONO}

    final Status destino;
    final Quem quem;
    private final Set<Status> origens;

    Acao(Status destino, Quem quem, Status primeira, Status... outras) {
        this.destino = destino;
        this.quem = quem;
        this.origens = EnumSet.of(primeira, outras);
    }

    boolean podeSairDe(Status atual) {
        return origens.contains(atual);
    }
}
