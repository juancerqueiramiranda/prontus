package br.com.prontus.cadastro;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface Usuarios extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByLogin(String login);

    List<Usuario> findAllByOrderByNome();

    List<Usuario> findByAtivoTrueAndPerfilNotOrderByNome(Perfil perfil);

    boolean existsByLogin(String login);

    @Query(value = "select count(*) from usuario where criado_em > :desde", nativeQuery = true)
    long criadosDesde(Instant desde);
}
