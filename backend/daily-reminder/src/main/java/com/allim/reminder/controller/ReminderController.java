package com.allim.reminder.controller;

import com.allim.reminder.dto.ApiResponse;
import com.allim.reminder.dto.ReminderRequest;
import com.allim.reminder.model.Reminder;
import com.allim.reminder.model.User;
import com.allim.reminder.service.ReminderService;
import com.allim.reminder.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

    private final ReminderService reminderService;
    private final UserService userService;

    @Autowired
    public ReminderController(ReminderService reminderService, UserService userService) {
        this.reminderService = reminderService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Reminder>>> getAllReminders(
            @RequestHeader("Authorization") String token) {
        User user = userService.getUserByToken(token);
        List<Reminder> reminders = reminderService.getAllReminders(user.getId());
        return ResponseEntity.ok(ApiResponse.success("Reminders fetched successfully", reminders));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Reminder>> createReminder(
            @RequestHeader("Authorization") String token,
            @Valid @RequestBody ReminderRequest request) {
        User user = userService.getUserByToken(token);
        Reminder reminder = reminderService.createReminder(user, request);
        return ResponseEntity.ok(ApiResponse.success("Reminder added successfully", reminder));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Reminder>> updateReminder(
            @RequestHeader("Authorization") String token,
            @PathVariable Long id,
            @Valid @RequestBody ReminderRequest request) {
        User user = userService.getUserByToken(token);
        Reminder reminder = reminderService.updateReminder(user.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.success("Reminder updated successfully", reminder));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Object>> deleteReminder(
            @RequestHeader("Authorization") String token,
            @PathVariable Long id) {
        User user = userService.getUserByToken(token);
        reminderService.deleteReminder(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.success("Reminder deleted successfully", null));
    }

    @PutMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<Reminder>> toggleComplete(
            @RequestHeader("Authorization") String token,
            @PathVariable Long id) {
        User user = userService.getUserByToken(token);
        Reminder reminder = reminderService.toggleComplete(user.getId(), id);
        return ResponseEntity.ok(ApiResponse.success("Reminder status updated", reminder));
    }
}
