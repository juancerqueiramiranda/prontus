package br.com.prontus.seguranca;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class FreioDeLoginTest {

    private static final String PREDIO = "203.0.113.7";

    private Instant agora = Instant.parse("2026-12-25T11:00:00Z");
    private final FreioDeLogin freio = new FreioDeLogin(new Clock() {
        @Override
        public Instant instant() {
            return agora;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId fuso) {
            return this;
        }
    });

    @Test
    @DisplayName("erros espalhados na manhã não trancam um prédio inteiro que sai pelo mesmo endereço")
    void errosEspalhados() {
        for (int i = 0; i < 200; i++) {
            freio.errou("pessoa" + i, PREDIO);
            agora = agora.plus(Duration.ofSeconds(30));
        }
        assertThat(freio.travado("marina", PREDIO)).isFalse();
    }

    @Test
    @DisplayName("quem passou do limite espera 5 minutos contados do último erro")
    void espera() {
        for (int i = 0; i < FreioDeLogin.POR_CONTA_E_ENDERECO; i++) {
            freio.errou("marina", PREDIO);
            agora = agora.plus(Duration.ofSeconds(50));
        }
        agora = agora.plus(Duration.ofMinutes(4));
        assertThat(freio.travado("marina", PREDIO)).isTrue();
        agora = agora.plus(Duration.ofMinutes(1));
        assertThat(freio.travado("marina", PREDIO)).isFalse();
    }
}
