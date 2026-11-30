package com.ecomarket.api.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Envia correos por SMTP. Si no hay servidor configurado (MAIL_HOST vacio), escribe el
 * mensaje en el log para poder probar el flujo en desarrollo sin exponerlo al cliente.
 */
@Service
public class CorreoService {

    private static final Logger LOG = LoggerFactory.getLogger(CorreoService.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String remitente;
    private final boolean smtpConfigurado;

    public CorreoService(
            ObjectProvider<JavaMailSender> mailSender,
            @Value("${app.mail.from:EcoMarket <no-responder@ecomarket.local>}") String remitente,
            @Value("${spring.mail.host:}") String host
    ) {
        this.mailSender = mailSender;
        this.remitente = remitente;
        this.smtpConfigurado = host != null && !host.isBlank();
    }

    /** Devuelve true si el correo salio por SMTP. Nunca lanza excepciones al llamador. */
    public boolean enviar(String destino, String asunto, String texto) {
        JavaMailSender sender = smtpConfigurado ? mailSender.getIfAvailable() : null;
        if (sender == null) {
            LOG.warn("SMTP no configurado (MAIL_HOST). Correo para {} | {}\n{}", destino, asunto, texto);
            return false;
        }
        try {
            SimpleMailMessage mensaje = new SimpleMailMessage();
            mensaje.setFrom(remitente);
            mensaje.setTo(destino);
            mensaje.setSubject(asunto);
            mensaje.setText(texto);
            sender.send(mensaje);
            return true;
        } catch (MailException exception) {
            LOG.error("No se pudo enviar el correo '{}' a {}: {}", asunto, destino, exception.getMessage());
            return false;
        }
    }
}
