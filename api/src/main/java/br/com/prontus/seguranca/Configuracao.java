package br.com.prontus.seguranca;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("prontus")
record Configuracao(String segredo, boolean cookieSeguro, Admin admin) {

    record Admin(String nome, String login, String senha) {
    }
}
