package br.com.prontus.seguranca;

import br.com.prontus.cadastro.Perfil;
import br.com.prontus.cadastro.Usuario;
import br.com.prontus.cadastro.Usuarios;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Com o banco vazio ninguém conseguiria entrar: cria a conta de admin que veio na configuração. */
@Component
class PrimeiroAdmin implements ApplicationRunner {

    private final Usuarios usuarios;
    private final PasswordEncoder senhas;
    private final Configuracao.Admin admin;

    PrimeiroAdmin(Usuarios usuarios, PasswordEncoder senhas, Configuracao config) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.admin = config.admin();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (admin.login().isBlank() || usuarios.count() > 0) {
            return;
        }
        if (admin.senha().length() < 8) {
            throw new IllegalStateException("PRONTUS_ADMIN_SENHA precisa ter 8 caracteres ou mais.");
        }
        usuarios.save(new Usuario(admin.nome(), admin.login(), senhas.encode(admin.senha()), Perfil.ADMIN));
        LoggerFactory.getLogger(PrimeiroAdmin.class).info("Conta de admin criada para {}.", admin.login());
    }
}
