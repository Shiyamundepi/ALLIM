package com.allim.reminder;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * ALLIM - Daily Reminder System
 * Main entry point for the Spring Boot backend.
 */
@SpringBootApplication
public class DailyReminderApplication {

    public static void main(String[] args) {
        SpringApplication.run(DailyReminderApplication.class, args);
        System.out.println("=================================================");
        System.out.println(" ALLIM Backend is running on http://localhost:8080");
        System.out.println("=================================================");
    }
}
