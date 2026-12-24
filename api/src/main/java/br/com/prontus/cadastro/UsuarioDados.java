package br.com.prontus.cadastro;

/** O que sai da API sobre uma pessoa. A senha nunca vai junto. */
public record UsuarioDados(long id, String nome, String login, Perfil perfil, boolean ativo) {

    public static UsuarioDados de(Usuario u) {
        return new UsuarioDados(u.getId(), u.getNome(), u.getLogin(), u.getPerfil(), u.isAtivo());
    }
}
