package br.com.prontus.chamado;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

interface Anexos extends JpaRepository<Anexo, Long> {

    /** Só os números: a foto em si é pesada e vai em um pedido à parte. */
    @Query("select a.id from Anexo a where a.chamado.id = :chamado order by a.id")
    List<Long> doChamado(long chamado);

    @Query("select a from Anexo a where a.id = :id and a.chamado.id = :chamado")
    Optional<Anexo> achar(long id, long chamado);

    @Query("select coalesce(sum(a.tamanho), 0) from Anexo a")
    long espacoUsado();
}
