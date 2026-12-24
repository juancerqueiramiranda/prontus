package br.com.prontus.cadastro;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface Salas extends JpaRepository<Sala, Long> {

    List<Sala> findAllByOrderByNome();

    boolean existsByNomeIgnoreCase(String nome);
}
