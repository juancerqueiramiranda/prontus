package br.com.prontus.chamado;

enum Prioridade {
    URGENTE("Urgente"), NORMAL("Normal"), BAIXA("Baixa");

    final String nome;

    Prioridade(String nome) {
        this.nome = nome;
    }
}
