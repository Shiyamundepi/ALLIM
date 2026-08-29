package com.allim.reminder.service;

import com.allim.reminder.dto.ReminderRequest;
import com.allim.reminder.exception.ResourceNotFoundException;
import com.allim.reminder.exception.UnauthorizedException;
import com.allim.reminder.model.Reminder;
import com.allim.reminder.model.User;
import com.allim.reminder.repository.ReminderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ReminderService {

    private final ReminderRepository reminderRepository;

    @Autowired
    public ReminderService(ReminderRepository reminderRepository) {
        this.reminderRepository = reminderRepository;
    }

    public List<Reminder> getAllReminders(Long userId) {
        return reminderRepository.findByUserIdOrderByDateAscTimeAsc(userId);
    }

    public Reminder createReminder(User user, ReminderRequest request) {
        Reminder reminder = new Reminder();
        reminder.setTitle(request.getTitle().trim());
        reminder.setDate(request.getDate());
        reminder.setTime(request.getTime());
        reminder.setDescription(request.getDescription());
        reminder.setCompleted(false);
        reminder.setUser(user);
        return reminderRepository.save(reminder);
    }

    public Reminder updateReminder(Long userId, Long reminderId, ReminderRequest request) {
        Reminder reminder = getOwnedReminder(userId, reminderId);
        reminder.setTitle(request.getTitle().trim());
        reminder.setDate(request.getDate());
        reminder.setTime(request.getTime());
        reminder.setDescription(request.getDescription());
        return reminderRepository.save(reminder);
    }

    public void deleteReminder(Long userId, Long reminderId) {
        Reminder reminder = getOwnedReminder(userId, reminderId);
        reminderRepository.delete(reminder);
    }

    public Reminder toggleComplete(Long userId, Long reminderId) {
        Reminder reminder = getOwnedReminder(userId, reminderId);
        reminder.setCompleted(!reminder.isCompleted());
        return reminderRepository.save(reminder);
    }

    /**
     * Fetches a reminder by id and verifies it belongs to the given user.
     * - If the reminder doesn't exist at all -> 404 Not Found
     * - If it exists but belongs to someone else -> 403 Forbidden
     */
    private Reminder getOwnedReminder(Long userId, Long reminderId) {
        Reminder reminder = reminderRepository.findById(reminderId)
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found"));

        if (!reminder.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You are not authorized to access this reminder");
        }
        return reminder;
    }
}
