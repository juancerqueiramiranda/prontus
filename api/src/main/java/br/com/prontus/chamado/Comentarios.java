package br.com.prontus.chamado;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

interface Comentarios extends JpaRepository<Comentario, Long> {

    @Query("select c from Comentario c join fetch c.autor where c.chamado.id = :chamado order by c.criadoEm, c.id")
    List<Comentario> doChamado(long chamado);

    interface Ultima {
        long getChamado();

        long getFala();
    }

    /** A última fala de outra pessoa em cada chamado que ainda não terminou. */
    @Query("""
            select c.chamado.id as chamado, max(c.id) as fala from Comentario c
            where c.chamado.encerradoEm is null and c.autor.id <> :eu and (:daTI = true or (c.interno = false and c.chamado.solicitante.id = :eu))
            group by c.chamado.id""")
    List<Ultima> ultimasDeOutros(long eu, boolean daTI);

    @Query("select count(c) from Comentario c where c.autor.id = :pessoa and c.criadoEm > :desde")
    long escritosPor(long pessoa, Instant desde);
}
