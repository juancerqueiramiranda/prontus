package br.com.prontus.chamado;

import br.com.prontus.cadastro.Usuario;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

import java.time.Instant;

/** Uma linha do histórico. O banco recusa qualquer edição ou exclusão desta tabela. */
@Entity
class Evento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    private Chamado chamado;
    /** Vazio quando foi o próprio sistema. */
    @ManyToOne(fetch = FetchType.LAZY)
    private Usuario autor;
    private String campo;
    private String valorAntigo;
    private String valorNovo;
    private Instant criadoEm;

    protected Evento() {
    }

    Evento(Chamado chamado, Usuario autor, String campo, String valorAntigo, String valorNovo, Instant agora) {
        this.chamado = chamado;
        this.autor = autor;
        this.campo = campo;
        this.valorAntigo = valorAntigo;
        this.valorNovo = valorNovo;
        this.criadoEm = agora;
    }

    Long getId() {
        return id;
    }

    Usuario getAutor() {
        return autor;
    }

    String getCampo() {
        return campo;
    }

    String getValorAntigo() {
        return valorAntigo;
    }

    String getValorNovo() {
        return valorNovo;
    }

    Instant getCriadoEm() {
        return criadoEm;
    }
}
