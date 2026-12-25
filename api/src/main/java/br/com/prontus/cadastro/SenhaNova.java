package br.com.prontus.cadastro;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;

/** Regra de toda senha criada aqui. O BCrypt só aceita 72 bytes, e letra com acento ocupa dois. */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SenhaNova.Regra.class)
public @interface SenhaNova {

    String message() default "A senha precisa ter de 8 a 72 caracteres. Letra com acento conta como dois.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Regra implements ConstraintValidator<SenhaNova, String> {

        @Override
        public boolean isValid(String senha, ConstraintValidatorContext contexto) {
            return senha != null && senha.length() >= 8 && senha.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }
}
