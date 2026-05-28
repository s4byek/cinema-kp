package com.example.cinema.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CreateMovieSessionRequest {

    @NotBlank(message = "Укажите название фильма")
    private String title;

    @NotBlank(message = "Укажите жанр")
    private String genre;

    @NotNull(message = "Укажите номер зала")
    @Min(value = 1, message = "Номер зала должен быть больше 0")
    private Integer hallNumber;

    @NotNull(message = "Укажите дату и время начала")
    @Future(message = "Дата начала должна быть в будущем")
    private LocalDateTime startAt;

    @NotNull(message = "Укажите длительность")
    @Min(value = 30, message = "Длительность должна быть не меньше 30 минут")
    @Max(value = 300, message = "Длительность должна быть не больше 300 минут")
    private Integer durationMinutes;

    @NotBlank(message = "Укажите возрастной рейтинг")
    private String ageRating;

    @NotNull(message = "Укажите цену билета")
    @DecimalMin(value = "1.00", message = "Цена билета должна быть не меньше 1")
    private BigDecimal ticketPrice;

    @NotNull(message = "Укажите количество доступных мест")
    @Min(value = 0, message = "Доступные места не могут быть отрицательными")
    private Integer seatsAvailable;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getGenre() {
        return genre;
    }

    public void setGenre(String genre) {
        this.genre = genre;
    }

    public Integer getHallNumber() {
        return hallNumber;
    }

    public void setHallNumber(Integer hallNumber) {
        this.hallNumber = hallNumber;
    }

    public LocalDateTime getStartAt() {
        return startAt;
    }

    public void setStartAt(LocalDateTime startAt) {
        this.startAt = startAt;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public String getAgeRating() {
        return ageRating;
    }

    public void setAgeRating(String ageRating) {
        this.ageRating = ageRating;
    }

    public BigDecimal getTicketPrice() {
        return ticketPrice;
    }

    public void setTicketPrice(BigDecimal ticketPrice) {
        this.ticketPrice = ticketPrice;
    }

    public Integer getSeatsAvailable() {
        return seatsAvailable;
    }

    public void setSeatsAvailable(Integer seatsAvailable) {
        this.seatsAvailable = seatsAvailable;
    }
}
