package br.com.prontus.chamado;

import br.com.prontus.Problema;
import org.springframework.http.HttpStatus;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

/** Uma foto que chegou da tela, já conferida. O tipo vem dos primeiros bytes, e não do que o pedido diz que é. */
record Foto(String tipo, byte[] conteudo) {

    static final int POR_CHAMADO = 3;
    /** A tela reduz a foto antes de enviar, então ela chega bem menor do que isto. */
    static final int TAMANHO_MAXIMO = 600_000;

    /** Recebe o endereço "data:image/jpeg;base64,..." que o navegador monta. */
    static Foto ler(String texto) {
        int virgula = texto.indexOf(";base64,");
        if (!texto.startsWith("data:") || virgula < 0) {
            throw recusada("Não consegui ler a foto. Tente JPG ou PNG.");
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(texto.substring(virgula + 8));
        } catch (IllegalArgumentException e) {
            throw recusada("Não consegui ler a foto. Tente JPG ou PNG.");
        }
        if (bytes.length > TAMANHO_MAXIMO) {
            throw recusada("A foto é grande demais. Tente outra.");
        }
        return new Foto(tipoDe(bytes), bytes);
    }

    private static String tipoDe(byte[] b) {
        if (comeca(b, 0, "\u00ff\u00d8\u00ff")) {
            return "image/jpeg";
        }
        if (comeca(b, 0, "\u0089PNG\r\n\u001a\n")) {
            return "image/png";
        }
        if (comeca(b, 0, "RIFF") && comeca(b, 8, "WEBP")) {
            return "image/webp";
        }
        throw recusada("Este arquivo não é uma foto. Tente JPG ou PNG.");
    }

    private static boolean comeca(byte[] b, int onde, String marca) {
        byte[] m = marca.getBytes(StandardCharsets.ISO_8859_1);
        return b.length >= onde + m.length && java.util.Arrays.equals(b, onde, onde + m.length, m, 0, m.length);
    }

    private static Problema recusada(String mensagem) {
        return new Problema(HttpStatus.BAD_REQUEST, mensagem);
    }
}
