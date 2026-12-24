package br.com.prontus.chamado;

import br.com.prontus.cadastro.Usuario;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

import java.time.Instant;

@Entity
class Comentario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    private Chamado chamado;
    @ManyToOne(fetch = FetchType.LAZY)
    private Usuario autor;
    private String texto;
    private boolean interno;
    private Instant criadoEm;

    protected Comentario() {
    }

    Comentario(Chamado chamado, Usuario autor, String texto, boolean interno, Instant agora) {
        this.chamado = chamado;
        this.autor = autor;
        this.texto = texto.strip();
        this.interno = interno;
        this.criadoEm = agora;
    }

    Long getId() {
        return id;
    }

    Usuario getAutor() {
        return autor;
    }

    String getTexto() {
        return texto;
    }

    boolean isInterno() {
        return interno;
    }

    Instant getCriadoEm() {
        return criadoEm;
    }
}
