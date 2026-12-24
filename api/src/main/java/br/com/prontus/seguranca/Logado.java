package br.com.prontus.seguranca;

import br.com.prontus.cadastro.Perfil;

/** Quem está fazendo o pedido. */
public record Logado(long id, String nome, Perfil perfil) {

    public boolean daTI() {
        return perfil.daTI();
    }
}
