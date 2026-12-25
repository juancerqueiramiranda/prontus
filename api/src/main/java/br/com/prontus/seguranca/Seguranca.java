package br.com.prontus.seguranca;

import br.com.prontus.cadastro.Usuarios;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
class Seguranca {

    @Bean
    PasswordEncoder senhas() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    SecurityFilterChain regras(HttpSecurity http, Sessao sessao, Usuarios usuarios) throws Exception {
        return http
                // A sessão vai em cookie, então todo pedido que muda algo precisa provar que saiu do site.
                .csrf(CsrfConfigurer::spa)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new FiltroDeSessao(sessao, usuarios), AuthorizationFilter.class)
                .authorizeHttpRequests(r -> r
                        .requestMatchers(HttpMethod.POST, "/api/entrar", "/api/cadastro").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/api/usuarios/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/salas/*/rondas").hasAnyRole("TECNICO", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/salas").authenticated()
                        .requestMatchers("/api/salas/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/ajustes").hasRole("ADMIN")
                        .requestMatchers("/api/equipe").hasAnyRole("TECNICO", "ADMIN")
                        .anyRequest().authenticated())
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .build();
    }
}
