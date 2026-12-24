package br.com.prontus.cadastro;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface Categorias extends JpaRepository<Categoria, Long> {

    List<Categoria> findByAtivaTrueOrderById();
}
