package br.com.prontus.cadastro;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AjustesGuardados extends JpaRepository<Ajustes, Short> {

    default Ajustes atuais() {
        return findById(Ajustes.UNICO).orElseThrow();
    }
}
