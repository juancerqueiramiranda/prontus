package br.com.prontus.seguranca;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Depois de 5 senhas erradas, a conta espera 5 minutos. Dificulta adivinhar senha no chute. */
@Component
class FreioDeLogin {

    static final int LIMITE = 5;
    private static final Duration ESPERA = Duration.ofMinutes(5);
    private static final int MAXIMO_GUARDADO = 10_000;

    private record Erros(int quantos, Instant ultimo) {
    }

    private final Map<String, Erros> porLogin = new ConcurrentHashMap<>();
    private final Clock relogio;

    FreioDeLogin(Clock relogio) {
        this.relogio = relogio;
    }

    boolean travado(String login) {
        var e = porLogin.get(login);
        return e != null && e.quantos() >= LIMITE && !venceu(e);
    }

    void errou(String login) {
        if (porLogin.size() >= MAXIMO_GUARDADO) {
            porLogin.values().removeIf(this::venceu);
        }
        porLogin.merge(login, new Erros(1, relogio.instant()), (antes, novo) -> venceu(antes) ? novo : new Erros(antes.quantos() + 1, novo.ultimo()));
    }

    void acertou(String login) {
        porLogin.remove(login);
    }

    private boolean venceu(Erros e) {
        return e.ultimo().plus(ESPERA).isBefore(relogio.instant());
    }
}
