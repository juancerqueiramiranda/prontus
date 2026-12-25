package br.com.prontus.chamado;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

interface Comentarios extends JpaRepository<Comentario, Long> {

    @Query("select c from Comentario c join fetch c.autor where c.chamado.id = :chamado order by c.criadoEm, c.id")
    List<Comentario> doChamado(long chamado);

    @Query("select count(c) from Comentario c where c.autor.id = :pessoa and c.criadoEm > :desde")
    long escritosPor(long pessoa, Instant desde);
}
