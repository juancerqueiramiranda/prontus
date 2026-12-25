package br.com.prontus.chamado;

import br.com.prontus.cadastro.TipoDeLugar;
import br.com.prontus.cadastro.Usuario;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** O formato que as telas recebem (o mesmo de web/src/dominio.ts). */
final class Dados {

    private Dados() {
    }

    record Pessoa(long id, String nome) {
        static Pessoa de(Usuario u) {
            return u == null ? null : new Pessoa(u.getId(), u.getNome());
        }
    }

    record Lugar(long id, TipoDeLugar tipo, String nome, String local) {
    }

    record Tipo(long id, String nome) {
    }

    record Resumo(long id, Lugar sala, Tipo categoria, Pessoa solicitante, Pessoa tecnico, String descricao, boolean salaUtilizavel,
                  Prioridade prioridade, LocalDate prazo, Status status, Instant abertoEm, Instant prontoEm, Instant encerradoEm, int versao, Long ultimaFala) {
        static Resumo de(Chamado c) {
            return de(c, null);
        }

        /** A última fala é a de outra pessoa: serve para a tela avisar que chegou resposta. */
        static Resumo de(Chamado c, Long ultimaFala) {
            return new Resumo(c.getId(), new Lugar(c.getSala().getId(), c.getSala().getTipo(), c.getSala().getNome(), c.getSala().getLocal()),
                    new Tipo(c.getCategoria().getId(), c.getCategoria().getNome()), Pessoa.de(c.getSolicitante()), Pessoa.de(c.getTecnico()),
                    c.getDescricao(), c.isSalaUtilizavel(), c.getPrioridade(), c.getPrazo(), c.getStatus(), c.getAbertoEm(), c.getProntoEm(), c.getEncerradoEm(), c.getVersao(), ultimaFala);
        }
    }

    record Fala(long id, Pessoa autor, String texto, boolean interno, Instant em) {
        static Fala de(Comentario c) {
            return new Fala(c.getId(), Pessoa.de(c.getAutor()), c.getTexto(), c.isInterno(), c.getCriadoEm());
        }
    }

    record Mudanca(long id, Pessoa autor, String campo, String de, String para, Instant em) {
        static Mudanca de(Evento e) {
            return new Mudanca(e.getId(), Pessoa.de(e.getAutor()), e.getCampo(), e.getValorAntigo(), e.getValorNovo(), e.getCriadoEm());
        }
    }

    record Vizinho(long id, String categoria, Instant abertoEm, Status status) {
        static Vizinho de(Chamado c) {
            return new Vizinho(c.getId(), c.getCategoria().getNome(), c.getAbertoEm(), c.getStatus());
        }
    }

    record Completo(long id, Lugar sala, Tipo categoria, Pessoa solicitante, Pessoa tecnico, String descricao, boolean salaUtilizavel,
                    Prioridade prioridade, LocalDate prazo, Status status, Instant abertoEm, Instant prontoEm, Instant encerradoEm, int versao,
                    List<Fala> comentarios, List<Mudanca> eventos, List<String> fotos, List<Vizinho> historicoSala) {
        static Completo de(Chamado c, List<Fala> falas, List<Mudanca> eventos, List<String> fotos, List<Vizinho> sala) {
            var r = Resumo.de(c);
            return new Completo(r.id(), r.sala(), r.categoria(), r.solicitante(), r.tecnico(), r.descricao(), r.salaUtilizavel(), r.prioridade(), r.prazo(), r.status(),
                    r.abertoEm(), r.prontoEm(), r.encerradoEm(), r.versao(), falas, eventos, fotos, sala);
        }
    }
}
