package br.com.prontus.seguranca;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Dificulta adivinhar senha no chute. Quem passa do limite em 5 minutos espera outros 5.
 * O limite curto vale para a conta vista de um endereço: assim um estranho que erra de propósito não tranca o dono.
 * Os outros dois seguram quem tenta muitas contas de um lugar só, ou uma conta de muitos lugares.
 */
@Component
class FreioDeLogin {

    static final int POR_CONTA_E_ENDERECO = 5;
    static final int POR_ENDERECO = 50;
    static final int POR_CONTA = 50;
    private static final Logger LOG = LoggerFactory.getLogger(FreioDeLogin.class);
    private static final Duration ESPERA = Duration.ofMinutes(5);
    private static final int MAXIMO_GUARDADO = 10_000;

    private record Chave(String login, String endereco) {
    }

    /** Conta desde o primeiro erro. Ao bater no limite, conta de novo a partir dali: é o tempo de espera. */
    private record Erros(int quantos, Instant desde) {
    }

    private final Map<Chave, Erros> erros = new ConcurrentHashMap<>();
    private final Clock relogio;

    FreioDeLogin(Clock relogio) {
        this.relogio = relogio;
    }

    boolean travado(String login, String endereco) {
        return passou(new Chave(login, endereco), POR_CONTA_E_ENDERECO) || passou(new Chave(null, endereco), POR_ENDERECO) || passou(new Chave(login, null), POR_CONTA);
    }

    void errou(String login, String endereco) {
        if (erros.size() >= MAXIMO_GUARDADO) {
            erros.values().removeIf(this::venceu);
        }
        somar(new Chave(login, endereco), POR_CONTA_E_ENDERECO);
        somar(new Chave(null, endereco), POR_ENDERECO);
        somar(new Chave(login, null), POR_CONTA);
    }

    /** O total do endereço fica: senão bastaria entrar na própria conta para continuar chutando a dos outros. */
    void acertou(String login, String endereco) {
        erros.remove(new Chave(login, endereco));
        erros.remove(new Chave(login, null));
    }

    private boolean passou(Chave chave, int limite) {
        var e = erros.get(chave);
        return e != null && e.quantos() >= limite && !venceu(e);
    }

    private void somar(Chave chave, int limite) {
        var agora = relogio.instant();
        var total = erros.merge(chave, new Erros(1, agora), (antes, novo) -> {
            if (venceu(antes)) {
                return novo;
            }
            int quantos = antes.quantos() + 1;
            return new Erros(quantos, quantos == limite ? agora : antes.desde());
        });
        if (total.quantos() == limite) {
            // Sem o login: ele vem de quem está tentando, e às vezes a pessoa digita a senha no lugar dele.
            LOG.warn("Freio de login: {} erros. Endereço: {}", limite, chave.endereco() == null ? "vários" : chave.endereco());
        }
    }

    private boolean venceu(Erros e) {
        return !e.desde().plus(ESPERA).isAfter(relogio.instant());
    }
}
