package br.com.prontus.seguranca;

import br.com.prontus.cadastro.Usuario;
import br.com.prontus.cadastro.Usuarios;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Descobre quem fez o pedido. A pessoa é buscada no banco a cada vez, então
 * bloquear alguém, mudar o perfil ou trocar a senha vale na hora, sem esperar a sessão vencer.
 */
class FiltroDeSessao extends OncePerRequestFilter {

    private final Sessao sessao;
    private final Usuarios usuarios;

    FiltroDeSessao(Sessao sessao, Usuarios usuarios) {
        this.sessao = sessao;
        this.usuarios = usuarios;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest pedido, HttpServletResponse resposta, FilterChain resto) throws ServletException, IOException {
        sessao.ler(pedido).flatMap(s -> usuarios.findById(s.usuarioId()).filter(s::valePara)).filter(Usuario::isAtivo).ifPresent(u -> {
            var quem = new Logado(u.getId(), u.getNome(), u.getPerfil());
            var acesso = UsernamePasswordAuthenticationToken.authenticated(quem, null, AuthorityUtils.createAuthorityList("ROLE_" + u.getPerfil()));
            var contexto = SecurityContextHolder.createEmptyContext();
            contexto.setAuthentication(acesso);
            SecurityContextHolder.setContext(contexto);
        });
        resto.doFilter(pedido, resposta);
    }
}
