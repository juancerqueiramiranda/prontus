package br.com.prontus.chamado;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class FechamentoAutomaticoTest {

    @Test
    void naoContaFimDeSemana() {
        // Quinta, 24/12/2026: cinco dias úteis antes é a quinta anterior.
        assertThat(FechamentoAutomatico.limite(Instant.parse("2026-12-24T15:00:00Z"))).isEqualTo(Instant.parse("2026-12-17T15:00:00Z"));
        // Domingo, 27/12/2026: conta sexta, quinta, quarta, terça e segunda.
        assertThat(FechamentoAutomatico.limite(Instant.parse("2026-12-27T15:00:00Z"))).isEqualTo(Instant.parse("2026-12-21T15:00:00Z"));
    }
}
