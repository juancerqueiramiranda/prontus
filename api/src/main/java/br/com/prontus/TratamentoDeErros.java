package br.com.prontus;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class TratamentoDeErros {

    record Erro(String mensagem) {
    }

    @ExceptionHandler
    ResponseEntity<Erro> regra(Problema p) {
        return ResponseEntity.status(p.status()).body(new Erro(p.getMessage()));
    }

    /** Duas pessoas mexeram no mesmo chamado ao mesmo tempo: vale a primeira. */
    @ExceptionHandler
    ResponseEntity<Erro> aoMesmoTempo(OptimisticLockingFailureException e) {
        return resposta(HttpStatus.CONFLICT, "Alguém mexeu neste chamado agora. Confira como ficou e tente de novo.");
    }

    @ExceptionHandler
    ResponseEntity<Erro> repetido(DataIntegrityViolationException e) {
        return resposta(HttpStatus.CONFLICT, "Já existe um cadastro com esse nome.");
    }

    @ExceptionHandler
    ResponseEntity<Erro> campo(MethodArgumentNotValidException e) {
        var primeiro = e.getBindingResult().getFieldErrors().stream().findFirst();
        return resposta(HttpStatus.BAD_REQUEST, primeiro.map(f -> f.getDefaultMessage()).orElse("Confira os campos e tente de novo."));
    }

    @ExceptionHandler
    ResponseEntity<Erro> ilegivel(HttpMessageNotReadableException e) {
        return resposta(HttpStatus.BAD_REQUEST, "Não entendi o pedido. Confira os campos e tente de novo.");
    }

    private static ResponseEntity<Erro> resposta(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(new Erro(mensagem));
    }
}
