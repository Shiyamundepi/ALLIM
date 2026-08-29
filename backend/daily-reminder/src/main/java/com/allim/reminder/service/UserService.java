package com.allim.reminder.service;

import com.allim.reminder.dto.AuthResponse;
import com.allim.reminder.dto.LoginRequest;
import com.allim.reminder.dto.SignupRequest;
import com.allim.reminder.exception.DuplicateEmailException;
import com.allim.reminder.exception.InvalidCredentialsException;
import com.allim.reminder.exception.UnauthorizedException;
import com.allim.reminder.model.User;
import com.allim.reminder.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Autowired
    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public AuthResponse signup(SignupRequest request) {
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Password and Confirm Password do not match");
        }

        if (userRepository.existsByEmail(request.getEmail().toLowerCase().trim())) {
            throw new DuplicateEmailException("An account with this email already exists");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(request.getEmail().toLowerCase().trim());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setAuthToken(generateToken());

        User saved = userRepository.save(user);

        return new AuthResponse(saved.getId(), saved.getName(), saved.getEmail(), saved.getAuthToken());
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail().toLowerCase().trim())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        // Issue a fresh token on every login
        user.setAuthToken(generateToken());
        userRepository.save(user);

        return new AuthResponse(user.getId(), user.getName(), user.getEmail(), user.getAuthToken());
    }

    public void logout(String token) {
        User user = userRepository.findByAuthToken(token)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired session"));
        user.setAuthToken(null);
        userRepository.save(user);
    }

    /**
     * Looks up the currently logged-in user from the token sent in the
     * Authorization header. Every reminder endpoint calls this first so
     * that a user can never read or modify another user's data.
     */
    public User getUserByToken(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("You must be logged in to perform this action");
        }
        return userRepository.findByAuthToken(token.trim())
                .orElseThrow(() -> new UnauthorizedException("Session expired. Please log in again"));
    }

    private String generateToken() {
        return UUID.randomUUID().toString().replace("-", "");
    }
}
