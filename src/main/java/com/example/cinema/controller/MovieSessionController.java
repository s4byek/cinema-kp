package com.example.cinema.controller;

import com.example.cinema.dto.CreateMovieSessionRequest;
import com.example.cinema.dto.UpdateMovieSessionRequest;
import com.example.cinema.dto.UpdateStatusRequest;
import com.example.cinema.model.MovieSession;
import com.example.cinema.model.SessionStatus;
import com.example.cinema.service.MovieSessionService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sessions")
public class MovieSessionController {

    private final MovieSessionService service;

    public MovieSessionController(MovieSessionService service) {
        this.service = service;
    }

    @GetMapping
    public List<MovieSession> getAll(@RequestParam(required = false) SessionStatus status) {
        if (status == null) {
            return service.findAll();
        }
        return service.findByStatus(status);
    }

    @PostMapping
    public MovieSession create(@Valid @RequestBody CreateMovieSessionRequest request) {
        return service.create(request);
    }

    @PatchMapping("/{id}")
    public MovieSession update(@PathVariable long id, @Valid @RequestBody UpdateMovieSessionRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public MovieSession updateStatus(@PathVariable long id, @Valid @RequestBody UpdateStatusRequest request) {
        return service.updateStatus(id, request.getStatus());
    }

    @PostMapping("/{id}/buy-ticket")
    public MovieSession buyTicket(@PathVariable long id) {
        return service.buyTicket(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
