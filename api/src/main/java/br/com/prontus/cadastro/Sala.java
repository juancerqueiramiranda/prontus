package br.com.prontus.cadastro;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class Sala {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nome;
    private String local;
    private boolean ativa = true;

    protected Sala() {
    }

    public Sala(String nome, String local) {
        this.nome = nome.strip();
        this.local = local == null || local.isBlank() ? null : local.strip();
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getLocal() {
        return local;
    }

    public boolean isAtiva() {
        return ativa;
    }
}
