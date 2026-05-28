package com.example.cinema.service;

import com.example.cinema.dto.CreateMovieSessionRequest;
import com.example.cinema.dto.UpdateMovieSessionRequest;
import com.example.cinema.model.MovieSession;
import com.example.cinema.model.SessionStatus;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MovieSessionService {

    private final ObjectMapper objectMapper;
    private final Map<Long, MovieSession> sessions = new ConcurrentHashMap<>();
    private final AtomicLong idSequence = new AtomicLong(0);

    public MovieSessionService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void loadInitialData() {
        ClassPathResource resource = new ClassPathResource("data/sessions.json");
        try (InputStream inputStream = resource.getInputStream()) {
            List<MovieSession> initialData = objectMapper.readValue(inputStream, new TypeReference<>() {});
            for (MovieSession session : initialData) {
                if (session.getSeatsTotal() == null) {
                    session.setSeatsTotal(session.getSeatsAvailable());
                }
                sessions.put(session.getId(), session);
                idSequence.set(Math.max(idSequence.get(), session.getId()));
            }
        } catch (IOException e) {
            throw new IllegalStateException("Cannot load initial sessions data", e);
        }
    }

    public List<MovieSession> findAll() {
        return sessions.values().stream()
                .sorted(Comparator.comparing(MovieSession::getStartAt).thenComparing(MovieSession::getId))
                .toList();
    }

    public MovieSession create(CreateMovieSessionRequest request) {
        validateNoHallOverlap(
                null,
                request.getHallNumber(),
                request.getStartAt(),
                request.getDurationMinutes()
        );

        MovieSession session = new MovieSession();
        session.setId(idSequence.incrementAndGet());
        session.setTitle(request.getTitle());
        session.setGenre(request.getGenre());
        session.setHallNumber(request.getHallNumber());
        session.setStartAt(request.getStartAt());
        session.setDurationMinutes(request.getDurationMinutes());
        session.setAgeRating(request.getAgeRating());
        session.setTicketPrice(request.getTicketPrice());
        session.setSeatsTotal(request.getSeatsAvailable());
        session.setSeatsAvailable(request.getSeatsAvailable());
        session.setStatus(SessionStatus.COMING_SOON);
        sessions.put(session.getId(), session);
        return session;
    }

    public MovieSession update(long id, UpdateMovieSessionRequest request) {
        MovieSession current = sessions.get(id);
        if (current == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Сеанс не найден");
        }

        validateNoHallOverlap(
                id,
                request.getHallNumber(),
                request.getStartAt(),
                request.getDurationMinutes()
        );

        if (current.getSeatsAvailable() != null
                && current.getSeatsAvailable() == 0
                && request.getStatus() == SessionStatus.ON_SALE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Нельзя перевести в продажу сеанс без доступных мест"
            );
        }

        current.setTitle(request.getTitle());
        current.setGenre(request.getGenre());
        current.setHallNumber(request.getHallNumber());
        current.setStartAt(request.getStartAt());
        current.setDurationMinutes(request.getDurationMinutes());
        current.setAgeRating(request.getAgeRating());
        current.setTicketPrice(request.getTicketPrice());
        current.setStatus(request.getStatus());
        return current;
    }

    public MovieSession updateStatus(long id, SessionStatus newStatus) {
        MovieSession current = sessions.get(id);
        if (current == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Сеанс не найден");
        }
        if (newStatus == SessionStatus.ON_SALE
                && (current.getSeatsAvailable() == null || current.getSeatsAvailable() <= 0)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Нельзя перевести в продажу сеанс без доступных мест"
            );
        }
        current.setStatus(newStatus);
        return current;
    }

    public MovieSession buyTicket(long id) {
        MovieSession current = sessions.get(id);
        if (current == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Сеанс не найден");
        }
        if (current.getStatus() != SessionStatus.ON_SALE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Билет можно купить только у сеанса со статусом \"В продаже\"");
        }
        Integer seats = current.getSeatsAvailable();
        if (seats == null || seats <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Свободных мест больше нет");
        }
        current.setSeatsAvailable(seats - 1);
        if (current.getSeatsAvailable() == 0) {
            current.setStatus(SessionStatus.ARCHIVED);
        }
        return current;
    }

    public void delete(long id) {
        if (sessions.remove(id) == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Сеанс не найден");
        }
    }

    public List<MovieSession> findByStatus(SessionStatus status) {
        List<MovieSession> result = new ArrayList<>();
        for (MovieSession session : findAll()) {
            if (session.getStatus() == status) {
                result.add(session);
            }
        }
        return result;
    }

    private void validateNoHallOverlap(
            Long ignoreSessionId,
            Integer hallNumber,
            LocalDateTime startAt,
            Integer durationMinutes
    ) {
        LocalDateTime newEnd = startAt.plusMinutes(durationMinutes);
        for (MovieSession existing : sessions.values()) {
            if (ignoreSessionId != null && Objects.equals(existing.getId(), ignoreSessionId)) {
                continue;
            }
            if (existing.getStatus() == SessionStatus.ARCHIVED) {
                continue;
            }
            if (!Objects.equals(existing.getHallNumber(), hallNumber)) {
                continue;
            }
            LocalDateTime existingStart = existing.getStartAt();
            LocalDateTime existingEnd = existingStart.plusMinutes(existing.getDurationMinutes());

            boolean intersects = startAt.isBefore(existingEnd) && existingStart.isBefore(newEnd);
            if (intersects) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "В зале №" + hallNumber + " уже есть сеанс в это время: " + existing.getTitle()
                );
            }
        }
    }
}
