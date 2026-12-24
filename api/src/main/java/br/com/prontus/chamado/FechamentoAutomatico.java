package br.com.prontus.chamado;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.concurrent.TimeUnit;

/**
 * Chamado pronto que ninguém confirmou fecha sozinho depois de 5 dias úteis.
 * Roda quando o servidor liga e de hora em hora, então funciona mesmo se ele dormir sem uso.
 */
@Component
class FechamentoAutomatico {

    static final int DIAS_UTEIS = 5;
    private static final ZoneId FUSO = ZoneId.of("America/Bahia");

    private final Chamados chamados;
    private final Eventos eventos;
    private final Clock relogio;

    FechamentoAutomatico(Chamados chamados, Eventos eventos, Clock relogio) {
        this.chamados = chamados;
        this.eventos = eventos;
        this.relogio = relogio;
    }

    @Scheduled(initialDelay = 10, fixedDelay = 3600, timeUnit = TimeUnit.SECONDS)
    @Transactional
    public void fecharVencidos() {
        var agora = relogio.instant();
        for (var c : chamados.findByStatusAndProntoEmBefore(Status.PRONTO, limite(agora))) {
            c.fecharSemResposta(agora);
            eventos.save(new Evento(c, null, "status", Status.PRONTO.nome, Status.ENCERRADO.nome, agora));
        }
    }

    /** Volta 5 dias no calendário sem contar sábado e domingo. */
    static Instant limite(Instant agora) {
        ZonedDateTime dia = agora.atZone(FUSO);
        for (int faltam = DIAS_UTEIS; faltam > 0; ) {
            dia = dia.minusDays(1);
            if (dia.getDayOfWeek() != DayOfWeek.SATURDAY && dia.getDayOfWeek() != DayOfWeek.SUNDAY) {
                faltam--;
            }
        }
        return dia.toInstant();
    }
}
