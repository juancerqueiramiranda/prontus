package br.com.prontus.chamado;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

interface Eventos extends JpaRepository<Evento, Long> {

    @Query("select e from Evento e left join fetch e.autor where e.chamado.id = :chamado order by e.criadoEm, e.id")
    List<Evento> doChamado(long chamado);
}
