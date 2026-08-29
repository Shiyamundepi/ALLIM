package com.allim.reminder.repository;

import com.allim.reminder.model.Reminder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReminderRepository extends JpaRepository<Reminder, Long> {

    List<Reminder> findByUserIdOrderByDateAscTimeAsc(Long userId);

    Optional<Reminder> findByIdAndUserId(Long id, Long userId);
}
