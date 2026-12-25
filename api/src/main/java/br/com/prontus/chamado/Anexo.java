package br.com.prontus.chamado;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

import java.time.Instant;

/** Uma foto do chamado. */
@Entity
class Anexo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    private Chamado chamado;
    private String tipo;
    private int tamanho;
    private byte[] conteudo;
    private Instant criadoEm;

    protected Anexo() {
    }

    Anexo(Chamado chamado, Foto foto, Instant agora) {
        this.chamado = chamado;
        this.tipo = foto.tipo();
        this.conteudo = foto.conteudo();
        this.tamanho = conteudo.length;
        this.criadoEm = agora;
    }

    String getTipo() {
        return tipo;
    }

    byte[] getConteudo() {
        return conteudo;
    }
}
