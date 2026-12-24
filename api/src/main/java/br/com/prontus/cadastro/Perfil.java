package br.com.prontus.cadastro;

public enum Perfil {
    SOLICITANTE, TECNICO, ADMIN;

    public boolean daTI() {
        return this != SOLICITANTE;
    }
}
