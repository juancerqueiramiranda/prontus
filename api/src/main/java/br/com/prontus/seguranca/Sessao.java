package br.com.prontus.seguranca;

import br.com.prontus.cadastro.Usuario;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.Optional;

/** Cria e lê o cookie de quem entrou. O JavaScript da página não enxerga esse cookie. */
@Component
class Sessao {

    static final String COOKIE = "prontus";
    private static final Duration VALIDADE = Duration.ofHours(12);
    private static final String MARCA = "marca";

    /** O que veio no cookie. A marca muda junto com a senha, então trocar a senha derruba as sessões antigas. */
    record Lida(long usuarioId, String marca) {

        boolean valePara(Usuario u) {
            return marcaDe(u).equals(marca);
        }
    }

    private final JwtEncoder assinar;
    private final JwtDecoder conferir;
    private final Clock relogio;
    private final boolean seguro;

    Sessao(Configuracao config, Clock relogio) {
        SecretKey chave = chave(config.segredo());
        this.assinar = new NimbusJwtEncoder(new ImmutableSecret<>(chave));
        this.conferir = NimbusJwtDecoder.withSecretKey(chave).macAlgorithm(MacAlgorithm.HS256).build();
        this.relogio = relogio;
        this.seguro = config.cookieSeguro();
    }

    private static SecretKey chave(String segredo) {
        byte[] bytes;
        if (segredo == null || segredo.isBlank()) {
            LoggerFactory.getLogger(Sessao.class).warn("PRONTUS_SEGREDO não definido: usando um temporário. Todos saem quando o servidor reinicia.");
            bytes = new byte[32];
            new SecureRandom().nextBytes(bytes);
        } else {
            bytes = segredo.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < 32) {
                throw new IllegalStateException("PRONTUS_SEGREDO precisa ter 32 caracteres ou mais.");
            }
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    ResponseCookie abrir(Usuario u) {
        var agora = relogio.instant();
        var dados = JwtClaimsSet.builder().subject(Long.toString(u.getId())).claim(MARCA, marcaDe(u)).issuedAt(agora).expiresAt(agora.plus(VALIDADE)).build();
        var token = assinar.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), dados)).getTokenValue();
        return cookie(token, VALIDADE);
    }

    ResponseCookie fechar() {
        return cookie("", Duration.ZERO);
    }

    private ResponseCookie cookie(String valor, Duration duracao) {
        return ResponseCookie.from(COOKIE, valor).httpOnly(true).secure(seguro).sameSite("Strict").path("/api").maxAge(duracao).build();
    }

    Optional<Lida> ler(HttpServletRequest pedido) {
        Cookie[] cookies = pedido.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        for (Cookie c : cookies) {
            if (COOKIE.equals(c.getName()) && !c.getValue().isEmpty()) {
                try {
                    var dados = conferir.decode(c.getValue());
                    return Optional.of(new Lida(Long.parseLong(dados.getSubject()), dados.getClaimAsString(MARCA)));
                } catch (JwtException | NumberFormatException e) {
                    return Optional.empty();
                }
            }
        }
        return Optional.empty();
    }

    /** Um pedaço do resumo da senha guardada. Não serve para descobrir a senha nem o que está no banco. */
    private static String marcaDe(Usuario u) {
        try {
            byte[] resumo = MessageDigest.getInstance("SHA-256").digest(u.getSenhaHash().getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(resumo).substring(0, 16);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
