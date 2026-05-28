const API_URL = "/api/sessions";

const sessionListNode = document.getElementById("session-list");
const statusLineNode = document.getElementById("status-line");
const sessionForm = document.getElementById("session-form");
const filterButtons = Array.from(document.querySelectorAll(".btn-filter"));
const cardTemplate = document.getElementById("session-card-template");
const formTitleNode = document.getElementById("form-title");
const formSubmitNode = document.getElementById("form-submit");
const cancelEditNode = document.getElementById("cancel-edit");
const formFeedbackNode = document.getElementById("form-feedback");
const statusFieldNode = document.getElementById("status-field");
const seatsAvailableInput = sessionForm.elements.seatsAvailable;

const statNodes = {
    total: document.getElementById("stat-total"),
    coming: document.getElementById("stat-coming"),
    sale: document.getElementById("stat-sale"),
    archived: document.getElementById("stat-archived"),
    sold: document.getElementById("stat-sold"),
    revenue: document.getElementById("stat-revenue")
};

let sessions = [];
let currentFilter = "ALL";
let editingSessionId = null;

const statusTitleMap = {
    COMING_SOON: "СКОРО",
    ON_SALE: "В ПРОДАЖЕ",
    ARCHIVED: "АРХИВ"
};

const badgeClassMap = {
    COMING_SOON: "badge-coming",
    ON_SALE: "badge-sale",
    ARCHIVED: "badge-archived"
};

const numberFormat = new Intl.NumberFormat("ru-RU");
const currencyFormat = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0
});

const formatDate = (value) => {
    const date = new Date(value);
    return new Intl.DateTimeFormat("ru-RU", {
        year: "numeric",
        month: "long",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
};

const toInputDateTime = (value) => {
    if (!value) {
        return "";
    }
    const asString = String(value);
    if (asString.includes("T")) {
        return asString.slice(0, 16);
    }
    return asString;
};

const createActionButton = (label, className, onClick, disabled = false) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `btn ${className}`;
    button.textContent = label;
    if (disabled) {
        button.disabled = true;
        button.classList.add("btn-disabled");
    } else {
        button.addEventListener("click", onClick);
    }
    return button;
};

const clearFieldErrors = () => {
    for (const input of sessionForm.querySelectorAll("input, select")) {
        input.classList.remove("input-error");
    }
    for (const node of sessionForm.querySelectorAll(".field-error")) {
        node.textContent = "";
    }
};

const showFormMessage = (message, isError = true) => {
    formFeedbackNode.hidden = false;
    formFeedbackNode.textContent = message;
    formFeedbackNode.classList.toggle("error", isError);
    formFeedbackNode.classList.toggle("success", !isError);
};

const hideFormMessage = () => {
    formFeedbackNode.hidden = true;
    formFeedbackNode.textContent = "";
    formFeedbackNode.classList.remove("error", "success");
};

const applyFieldErrors = (errors) => {
    for (const [field, message] of Object.entries(errors)) {
        const input = sessionForm.querySelector(`[name="${field}"]`);
        const errorNode = sessionForm.querySelector(`[data-error-for="${field}"]`);
        if (input) {
            input.classList.add("input-error");
        }
        if (errorNode) {
            errorNode.textContent = message;
        }
    }
};

const resetFormToCreateMode = () => {
    editingSessionId = null;
    formTitleNode.textContent = "Создать сеанс";
    formSubmitNode.textContent = "Создать";
    cancelEditNode.hidden = true;
    statusFieldNode.hidden = true;
    seatsAvailableInput.readOnly = false;
    sessionForm.reset();
    clearFieldErrors();
    hideFormMessage();
};

const startEditing = (session) => {
    editingSessionId = session.id;
    formTitleNode.textContent = `Редактировать сеанс #${session.id}`;
    formSubmitNode.textContent = "Сохранить";
    cancelEditNode.hidden = false;
    statusFieldNode.hidden = false;
    seatsAvailableInput.readOnly = true;
    clearFieldErrors();
    hideFormMessage();

    sessionForm.elements.title.value = session.title ?? "";
    sessionForm.elements.genre.value = session.genre ?? "";
    sessionForm.elements.hallNumber.value = session.hallNumber ?? "";
    sessionForm.elements.startAt.value = toInputDateTime(session.startAt);
    sessionForm.elements.durationMinutes.value = session.durationMinutes ?? "";
    sessionForm.elements.ageRating.value = session.ageRating ?? "";
    sessionForm.elements.ticketPrice.value = session.ticketPrice ?? "";
    sessionForm.elements.seatsAvailable.value = session.seatsAvailable ?? "";
    sessionForm.elements.status.value = session.status ?? "COMING_SOON";
};

const readBasePayload = () => {
    const formData = new FormData(sessionForm);
    return {
        title: formData.get("title")?.toString().trim(),
        genre: formData.get("genre")?.toString().trim(),
        hallNumber: Number(formData.get("hallNumber")),
        startAt: formData.get("startAt"),
        durationMinutes: Number(formData.get("durationMinutes")),
        ageRating: formData.get("ageRating")?.toString().trim(),
        ticketPrice: Number(formData.get("ticketPrice")),
        seatsAvailable: Number(formData.get("seatsAvailable"))
    };
};

const validatePayload = (payload, isEditing) => {
    const errors = {};

    if (!payload.title || payload.title.length < 2) {
        errors.title = "Название должно быть не короче 2 символов";
    }
    if (!payload.genre || payload.genre.length < 2) {
        errors.genre = "Жанр должен быть не короче 2 символов";
    }
    if (!Number.isInteger(payload.hallNumber) || payload.hallNumber < 1) {
        errors.hallNumber = "Номер зала должен быть целым числом больше 0";
    }
    if (!payload.startAt) {
        errors.startAt = "Укажите дату и время начала";
    } else if (!isEditing && new Date(payload.startAt).getTime() <= Date.now()) {
        errors.startAt = "Для нового сеанса дата должна быть в будущем";
    }
    if (!Number.isFinite(payload.durationMinutes) || payload.durationMinutes < 30 || payload.durationMinutes > 300) {
        errors.durationMinutes = "Длительность должна быть от 30 до 300 минут";
    }
    if (!payload.ageRating) {
        errors.ageRating = "Укажите возрастной рейтинг";
    }
    if (!Number.isFinite(payload.ticketPrice) || payload.ticketPrice < 1) {
        errors.ticketPrice = "Цена билета должна быть не меньше 1";
    }
    if (!Number.isFinite(payload.seatsAvailable) || payload.seatsAvailable < 0) {
        errors.seatsAvailable = "Доступные места не могут быть отрицательными";
    }

    if (isEditing) {
        const status = sessionForm.elements.status.value;
        if (!status) {
            errors.status = "Укажите статус сеанса";
        }
    }

    return errors;
};

const readCreatePayload = () => readBasePayload();

const readUpdatePayload = () => {
    const base = readBasePayload();
    return {
        title: base.title,
        genre: base.genre,
        hallNumber: base.hallNumber,
        startAt: base.startAt,
        durationMinutes: base.durationMinutes,
        ageRating: base.ageRating,
        ticketPrice: base.ticketPrice,
        status: sessionForm.elements.status.value
    };
};

const extractApiPayload = async (response) => {
    try {
        return await response.json();
    } catch {
        return null;
    }
};

const renderStats = () => {
    const total = sessions.length;
    const coming = sessions.filter((session) => session.status === "COMING_SOON").length;
    const sale = sessions.filter((session) => session.status === "ON_SALE").length;
    const archived = sessions.filter((session) => session.status === "ARCHIVED").length;

    let soldTickets = 0;
    let estimatedRevenue = 0;
    for (const session of sessions) {
        const totalSeats = Number(session.seatsTotal ?? session.seatsAvailable ?? 0);
        const availableSeats = Number(session.seatsAvailable ?? 0);
        const sold = Math.max(0, totalSeats - availableSeats);
        soldTickets += sold;
        estimatedRevenue += sold * Number(session.ticketPrice ?? 0);
    }

    statNodes.total.textContent = numberFormat.format(total);
    statNodes.coming.textContent = numberFormat.format(coming);
    statNodes.sale.textContent = numberFormat.format(sale);
    statNodes.archived.textContent = numberFormat.format(archived);
    statNodes.sold.textContent = numberFormat.format(soldTickets);
    statNodes.revenue.textContent = currencyFormat.format(estimatedRevenue);
};

const renderCards = () => {
    const visible = currentFilter === "ALL"
        ? sessions
        : sessions.filter((session) => session.status === currentFilter);

    sessionListNode.innerHTML = "";
    statusLineNode.textContent = visible.length
        ? `Показано сеансов: ${visible.length}`
        : "";

    if (visible.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "По выбранному фильтру сеансов нет";
        sessionListNode.append(empty);
        return;
    }

    for (const session of visible) {
        const fragment = cardTemplate.content.cloneNode(true);
        const titleNode = fragment.querySelector("h3");
        const badgeNode = fragment.querySelector(".badge");
        const metaNode = fragment.querySelector(".meta");
        const actionsNode = fragment.querySelector(".card-actions");

        titleNode.textContent = session.title;
        badgeNode.textContent = statusTitleMap[session.status] ?? session.status;
        badgeNode.classList.add(badgeClassMap[session.status] ?? "badge-archived");

        const fields = [
            ["Жанр", session.genre],
            ["Зал", `№${session.hallNumber}`],
            ["Начало", formatDate(session.startAt)],
            ["Длительность", `${session.durationMinutes} мин`],
            ["Возраст", session.ageRating],
            ["Цена", `${session.ticketPrice} ₽`],
            ["Мест доступно", `${session.seatsAvailable}`],
            ["Мест всего", `${session.seatsTotal ?? session.seatsAvailable}`]
        ];

        for (const [key, value] of fields) {
            const li = document.createElement("li");
            li.textContent = `${key}: ${value}`;
            metaNode.append(li);
        }

        if (session.status === "ON_SALE") {
            const soldOut = Number(session.seatsAvailable) <= 0;
            actionsNode.append(
                createActionButton(
                    soldOut ? "Билеты закончились" : "Купить билет",
                    "btn-buy",
                    () => buyTicket(session.id),
                    soldOut
                )
            );
        }

        if (session.status !== "ON_SALE") {
            actionsNode.append(
                createActionButton("В продажу", "btn-sale", () => updateStatus(session.id, "ON_SALE"))
            );
        }

        if (session.status !== "ARCHIVED") {
            actionsNode.append(
                createActionButton("В архив", "btn-archive", () => updateStatus(session.id, "ARCHIVED"))
            );
        }

        actionsNode.append(
            createActionButton("Редактировать", "btn-edit", () => startEditing(session))
        );
        actionsNode.append(
            createActionButton("Удалить", "btn-delete", () => removeSession(session.id))
        );

        sessionListNode.append(fragment);
    }
};

const loadSessions = async () => {
    const response = await fetch(API_URL);
    if (!response.ok) {
        throw new Error("Не удалось загрузить сеансы");
    }
    sessions = await response.json();
    renderStats();
    renderCards();
};

const showActionError = async (response, fallbackMessage) => {
    const payload = await extractApiPayload(response);
    alert(payload?.message ?? fallbackMessage);
};

const updateStatus = async (id, status) => {
    const response = await fetch(`${API_URL}/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
    });
    if (!response.ok) {
        await showActionError(response, "Не удалось изменить статус");
        return;
    }
    await loadSessions();
};

const buyTicket = async (id) => {
    const response = await fetch(`${API_URL}/${id}/buy-ticket`, {
        method: "POST"
    });
    if (!response.ok) {
        await showActionError(response, "Не удалось купить билет");
        return;
    }
    await loadSessions();
};

const removeSession = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!response.ok) {
        await showActionError(response, "Не удалось удалить сеанс");
        return;
    }
    if (editingSessionId === id) {
        resetFormToCreateMode();
    }
    await loadSessions();
};

sessionForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearFieldErrors();
    hideFormMessage();

    const isEditing = editingSessionId !== null;
    const previewPayload = readBasePayload();
    const clientErrors = validatePayload(previewPayload, isEditing);
    if (Object.keys(clientErrors).length > 0) {
        applyFieldErrors(clientErrors);
        showFormMessage("Проверьте корректность заполнения формы", true);
        return;
    }

    const payload = isEditing ? readUpdatePayload() : readCreatePayload();
    const url = isEditing ? `${API_URL}/${editingSessionId}` : API_URL;
    const method = isEditing ? "PATCH" : "POST";

    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errorPayload = await extractApiPayload(response);
        if (errorPayload?.errors) {
            applyFieldErrors(errorPayload.errors);
        }
        showFormMessage(errorPayload?.message ?? "Не удалось сохранить сеанс", true);
        return;
    }

    resetFormToCreateMode();
    await loadSessions();
});

cancelEditNode.addEventListener("click", () => {
    resetFormToCreateMode();
});

for (const button of filterButtons) {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;
        for (const candidate of filterButtons) {
            candidate.classList.toggle("active", candidate === button);
        }
        renderCards();
    });
}

resetFormToCreateMode();
loadSessions().catch((error) => {
    console.error(error);
    statusLineNode.textContent = "Не удалось получить данные с backend";
});
