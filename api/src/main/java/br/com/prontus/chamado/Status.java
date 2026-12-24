package br.com.prontus.chamado;

enum Status {
    ABERTO("Aberto"), EM_ANDAMENTO("Em andamento"), AGUARDANDO("Aguardando"),
    PRONTO("Pronto"), ENCERRADO("Encerrado"), CANCELADO("Cancelado");

    final String nome;

    Status(String nome) {
        this.nome = nome;
    }

    boolean fim() {
        return this == ENCERRADO || this == CANCELADO;
    }
}
