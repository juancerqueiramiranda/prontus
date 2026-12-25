package br.com.prontus.chamado;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

interface Chamados extends JpaRepository<Chamado, Long> {

    String COMPLETO = "select c from Chamado c join fetch c.sala join fetch c.categoria join fetch c.solicitante left join fetch c.tecnico ";

    /** Tudo o que está em aberto e o que terminou há pouco tempo. */
    @Query(COMPLETO + "where c.encerradoEm is null or c.encerradoEm > :desde")
    List<Chamado> daTI(Instant desde);

    @Query(COMPLETO + "where c.solicitante.id = :pessoa and (c.encerradoEm is null or c.encerradoEm > :desde)")
    List<Chamado> de(long pessoa, Instant desde);

    @Query(COMPLETO + "where c.id = :id")
    Optional<Chamado> completo(long id);

    @Query("select c from Chamado c join fetch c.categoria where c.sala.id = :sala and c.id <> :menos and c.abertoEm > :desde order by c.abertoEm")
    List<Chamado> daSala(long sala, long menos, Instant desde);

    @Query("select count(c) from Chamado c where c.solicitante.id = :pessoa and c.abertoEm > :desde")
    long abertosPor(long pessoa, Instant desde);

    List<Chamado> findByStatusAndProntoEmBefore(Status status, Instant limite);
}
