package br.com.prontus.cadastro;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

import java.time.Instant;

/** Uma passada em uma sala. Não se edita: cada visita é um registro novo. */
@Entity
public class Ronda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    private Sala sala;
    @ManyToOne(fetch = FetchType.LAZY)
    private Usuario tecnico;
    private boolean tudoCerto;
    private Instant feitaEm;

    protected Ronda() {
    }

    public Ronda(Sala sala, Usuario tecnico, boolean tudoCerto, Instant feitaEm) {
        this.sala = sala;
        this.tecnico = tecnico;
        this.tudoCerto = tudoCerto;
        this.feitaEm = feitaEm;
    }

    public Sala getSala() {
        return sala;
    }

    public Usuario getTecnico() {
        return tecnico;
    }

    public boolean isTudoCerto() {
        return tudoCerto;
    }

    public Instant getFeitaEm() {
        return feitaEm;
    }
}
