package br.com.prontus.cadastro;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

/** Escolhas do admin que valem para todos. Existe uma linha só, criada junto com a tabela. */
@Entity
public class Ajustes {

    static final short UNICO = 1;

    @Id
    private Short id;
    private boolean timeDeTi;

    protected Ajustes() {
    }

    public boolean isTimeDeTi() {
        return timeDeTi;
    }

    void ligarTimeDeTi(boolean ligado) {
        this.timeDeTi = ligado;
    }
}
