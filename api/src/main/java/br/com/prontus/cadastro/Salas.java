package br.com.prontus.cadastro;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface Salas extends JpaRepository<Sala, Long> {

    List<Sala> findAllByOrderByNome();

    List<Sala> findByIdInAndAtivaTrue(Collection<Long> ids);

    /** Cria todas em um comando só e pula as que já existem no mesmo lugar. Devolve quantas criou. */
    @Modifying
    @Query(nativeQuery = true, value = """
            insert into sala (tipo, nome, local, andar)
            select t, n, nullif(b, ''), nullif(a, '')
            from unnest(cast(:tipos as text[]), cast(:nomes as text[]), cast(:blocos as text[]), cast(:andares as text[])) as x (t, n, b, a)
            on conflict do nothing""")
    int criar(String[] tipos, String[] nomes, String[] blocos, String[] andares);

    @Query(nativeQuery = true, value = """
            select distinct s.nome from sala s join chamado c on c.sala_id = s.id
            where s.id in (:ids) and c.status not in ('ENCERRADO', 'CANCELADO') order by s.nome""")
    List<String> comChamadoAberto(Collection<Long> ids);

    /** Só some de vez a sala que nunca foi usada. */
    @Modifying
    @Query(nativeQuery = true, value = """
            delete from sala s where s.id in (:ids)
            and not exists (select 1 from chamado c where c.sala_id = s.id) and not exists (select 1 from ronda r where r.sala_id = s.id)""")
    void apagarSemUso(Collection<Long> ids);

    /** As que têm chamado ou ronda saem das telas, mas o histórico fica. */
    @Modifying
    @Query(nativeQuery = true, value = "update sala set ativa = false where id in (:ids)")
    void desativar(Collection<Long> ids);
}
