package br.com.prontus.cadastro;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Entity
public class Sala {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nome;
    @Column(name = "local")
    private String bloco;
    private String andar;
    private boolean ativa = true;

    protected Sala() {
    }

    public Sala(String nome, String bloco, String andar) {
        this.nome = arrumar(nome);
        mudarPara(bloco, andar);
    }

    /** Tira os espaços que sobram. Vazio vira nulo. */
    static String arrumar(String texto) {
        var limpo = texto == null ? "" : texto.strip().replaceAll("\\s+", " ");
        return limpo.isEmpty() ? null : limpo;
    }

    void renomear(String nome) {
        this.nome = arrumar(nome);
    }

    final void mudarPara(String bloco, String andar) {
        this.bloco = arrumar(bloco);
        this.andar = arrumar(andar);
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getBloco() {
        return bloco;
    }

    public String getAndar() {
        return andar;
    }

    /** O lugar por extenso, como "Bloco A, 1º andar". */
    public String getLocal() {
        var partes = Stream.of(bloco, andar).filter(Objects::nonNull).collect(Collectors.joining(", "));
        return partes.isEmpty() ? null : partes;
    }

    public boolean isAtiva() {
        return ativa;
    }
}
