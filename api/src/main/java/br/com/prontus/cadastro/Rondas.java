package br.com.prontus.cadastro;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface Rondas extends JpaRepository<Ronda, Long> {

    /** A visita mais recente de cada sala. */
    @Query("select r from Ronda r join fetch r.tecnico where r.id in (select max(u.id) from Ronda u group by u.sala.id)")
    List<Ronda> ultimas();
}
