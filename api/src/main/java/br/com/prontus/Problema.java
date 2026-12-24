package br.com.prontus;

import org.springframework.http.HttpStatus;

/** Erro de regra, com o texto pronto para a pessoa ler na tela. */
public class Problema extends RuntimeException {

    private final HttpStatus status;

    public Problema(HttpStatus status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }

    public static Problema naoExiste(String mensagem) {
        return new Problema(HttpStatus.NOT_FOUND, mensagem);
    }

    public static Problema conflito(String mensagem) {
        return new Problema(HttpStatus.CONFLICT, mensagem);
    }
}
