(() => {
  "use strict";

  // Cała aplikacja działa w przeglądarce. Poniżej zapamiętujemy klucze,
  // pod którymi przeglądarka przechowuje bieżący i zapisane rozkłady.
  const SPREADS_STORAGE_KEY = "tarot_spreads";
  const CURRENT_SPREAD_STORAGE_KEY = "tarot_current_spread";
  const CARD_BACK_IMAGE = "../cards/CardBacks.jpg";

  // Każdy numer oznacza liczbę kart, a lista pokazuje, w których rzędach je ułożyć.
  // Na przykład [[0, 1], [2]] to dwa rzędy: dwie karty, a pod nimi jedna.
  const LAYOUTS = {
    1: [[0]],
    2: [[0, 1]],
    3: [[0, 1, 2]],
    4: [[0, 1, 2, 3]],
    5: [[3], [0, 1, 2], [4]],
    6: [[0, 1, 2], [3, 4, 5]],
    7: [[0, 1, 2, 3], [4, 5, 6]],
    8: [[0, 1, 2, 3], [4, 5, 6, 7]],
    9: [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
  };
  const POSITION_LABELS = {
    1: ["Karta dnia"],
    2: ["Sytuacja", "Rada"],
    3: ["Przeszłość", "Teraźniejszość", "Przyszłość"],
    4: ["Sytuacja", "Przeszkoda", "Rada", "Wynik"],
    5: ["Przeszłość", "Teraźniejszość", "Przyszłość", "Cel", "Podłoże"],
    6: ["Przeszłość", "Teraźniejszość", "Przyszłość", "Wyzwanie", "Otoczenie", "Wynik"],
    7: ["Przeszłość", "Teraźniejszość", "Przyszłość", "Wyzwanie", "Otoczenie", "Nadzieje i obawy", "Wynik"],
    8: ["Ja", "Druga strona", "Podłoże", "Przeszłość", "Teraźniejszość", "Przeszkoda", "Rada", "Wynik"],
    9: ["Przeszłość", "Teraźniejszość", "Przyszłość", "Umysł", "Serce", "Ciało", "Wyzwanie", "Rada", "Wynik"],
    10: [
      "Sytuacja i serce sprawy",
      "Wyzwanie lub przeszkoda",
      "Podstawa sytuacji",
      "Przeszłość",
      "Świadome myśli i cel",
      "Najbliższa przyszłość",
      "Ty i Twoje podejście",
      "Otoczenie i inni ludzie",
      "Nadzieje i obawy",
      "Możliwy wynik"
    ]
  };

  // Pobieramy z HTML miejsca, które będziemy później uzupełniać.
  // Dzięki temu nie musimy za każdym razem szukać ich po całej stronie.
  const elements = {
    numbers: document.getElementById("numbers"),
    celticButton: document.getElementById("celtic-button"),
    name: document.getElementById("spread-name"),
    allowReversed: document.getElementById("allow-reversed"),
    savedList: document.getElementById("saved-list"),
    title: document.getElementById("spread-title"),
    meta: document.getElementById("spread-meta"),
    board: document.getElementById("board"),
    details: document.getElementById("details"),
    toast: document.getElementById("toast")
  };

  const deck = Object.entries(window.TAROT_CARDS || {}).map(([id, card]) => ({ id, ...card }));
  // To są informacje o bieżącym rozkładzie i o tym, co pokazujemy na ekranie.
  let selectedCount = 3;
  let currentSpread = null;
  let toastTimer;
  let savedSpreads = loadSavedSpreads();

  // Pokazuje krótką wiadomość, na przykład „Rozkład zapisany”.
  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.style.display = "block";
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      elements.toast.style.display = "none";
    }, 2400);
  }

  function loadSavedSpreads() {
    try {
      // Dane w pamięci przeglądarki są tekstem, więc JSON.parse zamienia je z powrotem w listę.
      const saved = window.localStorage.getItem(SPREADS_STORAGE_KEY);
      if (saved === null) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new TypeError("Nieprawidłowy format zapisanych rozkładów.");
      return parsed;
    } catch (error) {
      console.error("Nie udało się odczytać zapisanych rozkładów.", error);
      showToast("Nie udało się odczytać zapisanych rozkładów.");
      return [];
    }
  }

  function persistSavedSpreads() {
    try {
      // JSON.stringify zamienia listę na tekst, który localStorage potrafi zapamiętać.
      window.localStorage.setItem(SPREADS_STORAGE_KEY, JSON.stringify(savedSpreads));
      return true;
    } catch (error) {
      console.error("Nie udało się zapisać rozkładów w przeglądarce.", error);
      showToast("Nie udało się zapisać rozkładów w przeglądarce.");
      return false;
    }
  }

  function loadCurrentSpread() {
    try {
      const saved = window.localStorage.getItem(CURRENT_SPREAD_STORAGE_KEY);
      if (saved === null) return null;
      const parsed = JSON.parse(saved);
      if (
        !parsed ||
        !Number.isInteger(parsed.count) ||
        parsed.count < 1 ||
        parsed.count > 10 ||
        !Array.isArray(parsed.cards) ||
        parsed.cards.length !== parsed.count
      ) {
        throw new TypeError("Nieprawidłowy format bieżącego rozkładu.");
      }
      // Sprawdzamy dane, zanim użyjemy ich do narysowania kart.
      return parsed;
    } catch (error) {
      console.error("Nie udało się odczytać bieżącego rozkładu.", error);
      return null;
    }
  }

  function persistCurrentSpread() {
    if (!currentSpread) return;
    try {
      // Dzięki temu po ponownym otwarciu strony możemy wrócić do tej samej sesji.
      window.localStorage.setItem(CURRENT_SPREAD_STORAGE_KEY, JSON.stringify(currentSpread));
    } catch (error) {
      console.error("Nie udało się zapisać bieżącego rozkładu w przeglądarce.", error);
      showToast("Nie udało się zapisać bieżącej sesji w przeglądarce.");
    }
  }

  function setSelectedCount(count) {
    selectedCount = count;
    // Zaznaczamy wybrany numer również dla czytników ekranu.
    for (const button of elements.numbers.children) {
      button.setAttribute("aria-pressed", String(Number(button.textContent) === count));
    }
    elements.celticButton.setAttribute("aria-pressed", String(count === 10));
  }

  function makeCardElement(cardState, index) {
    const card = window.TAROT_CARDS[cardState.id];
    if (!card) throw new Error(`Brak danych karty: ${cardState.id}`);
    const positionName = POSITION_LABELS[currentSpread.count][index];

    const slot = document.createElement("article");
    slot.className = currentSpread.count === 10
      ? `card-slot celtic-position-${index + 1}`
      : "card-slot";
    slot.title = positionName;

    const position = document.createElement("span");
    position.className = "position-label";
    position.textContent = String(index + 1);
    slot.append(position);

    const button = document.createElement("button");
    button.className = "card-button";
    button.type = "button";
    button.setAttribute(
      "aria-label",
      cardState.open
        ? `Ukryj kartę ${index + 1}: ${positionName}, ${card.name}`
        : `Odkryj kartę ${index + 1}: ${positionName}`
    );

    const image = document.createElement("img");
    image.className = `card-art${cardState.open && cardState.reversed ? " reversed" : ""}`;
    image.src = cardState.open ? card.image : CARD_BACK_IMAGE;
    image.alt = cardState.open ? card.name : "Zakryta karta tarota";
    button.append(image);
    button.addEventListener("click", () => {
      // Kliknięcie odwraca widoczność karty; potem odświeżamy ekran i zapisujemy zmianę.
      cardState.open = !cardState.open;
      render();
      persistCurrentSpread();
    });
    slot.append(button);

    const caption = document.createElement("div");
    caption.className = "card-caption";
    const captionName = document.createElement("strong");
    captionName.textContent = cardState.open ? card.name : `Karta ${index + 1}`;
    const captionHint = document.createElement("span");
    captionHint.textContent = cardState.open
      ? (cardState.reversed ? "odwrócona" : "prosto")
      : "Kliknij, aby odkryć";
    caption.append(captionName, captionHint);
    slot.append(caption);
    return slot;
  }

  function makeDetailElement(cardState, index) {
    const card = window.TAROT_CARDS[cardState.id];
    const detail = document.createElement("article");
    detail.className = "detail";

    const position = document.createElement("div");
    position.className = "detail-position";
    position.textContent = `Karta ${index + 1} · ${POSITION_LABELS[currentSpread.count][index]}`;
    const content = document.createElement("div");
    if (!cardState.open) {
      // Nie zdradzamy znaczenia, dopóki osoba korzystająca z aplikacji nie odkryje karty.
      const hidden = document.createElement("span");
      hidden.className = "meaning";
      hidden.textContent = "Odkryj kartę, aby zobaczyć jej znaczenie.";
      content.append(hidden);
    } else {
      const title = document.createElement("h3");
      title.textContent = card.name;
      const orientation = document.createElement("em");
      orientation.className = "orientation";
      orientation.textContent = cardState.reversed ? "odwrócona" : "prosto";
      title.append(orientation);

      const meaningLabel = document.createElement("p");
      meaningLabel.className = "meaning-label";
      meaningLabel.textContent = cardState.reversed ? "Znaczenie odwrócone" : "Znaczenie";

      const meaning = document.createElement("p");
      meaning.className = "meaning";
      meaning.textContent = cardState.reversed ? card.reversed : card.meaning;
      content.append(title, meaningLabel, meaning);
    }
    detail.append(position, content);
    return detail;
  }

  function formatSpreadDate(timestamp, includeTime = true) {
    const options = includeTime
      ? { dateStyle: "long", timeStyle: "short" }
      : { dateStyle: "short" };
    return new Intl.DateTimeFormat("pl-PL", options).format(new Date(timestamp));
  }

  function render() {
    if (!currentSpread) return;

    // Najpierw ustawiamy tytuł, datę i szerokość kart dla wybranego układu.
    elements.title.textContent = currentSpread.name || (currentSpread.count === 10 ? "Krzyż celtycki" : "Rozkład");
    elements.meta.textContent =
      `${currentSpread.count} ${currentSpread.count === 1 ? "karta" : currentSpread.count < 5 ? "karty" : "kart"}` +
      ` · ${formatSpreadDate(currentSpread.date)}`;

    elements.board.replaceChildren();

    if (currentSpread.count === 10) {
      // Krzyż celtycki układa karty w krzyż i w osobny, pionowy rząd.
      elements.board.classList.add("celtic-board");
      for (let index = 0; index < currentSpread.cards.length; index += 1) {
        elements.board.append(makeCardElement(currentSpread.cards[index], index));
      }
    } else {
      elements.board.classList.remove("celtic-board");
      const rows = LAYOUTS[currentSpread.count];
      const columns = Math.max(...rows.map((row) => row.length));
      const cardWidth = `min(150px, calc((100cqw - ${(columns - 1) * 14}px - 24px) / ${columns}))`;
      elements.board.style.setProperty("--card-width", cardWidth);

      for (const rowIndexes of rows) {
        const row = document.createElement("div");
        row.className = "spread-row";
        for (const index of rowIndexes) row.append(makeCardElement(currentSpread.cards[index], index));
        elements.board.append(row);
      }
    }

    // Pod planszą pokazujemy opisy w tej samej kolejności co wylosowane karty.
    elements.details.replaceChildren(
      ...currentSpread.cards.map((cardState, index) => makeDetailElement(cardState, index))
    );
  }

  function drawSpread() {
    // Tasujemy kopię talii, żeby nie zmieniać oryginalnej kolejności kart.
    const shuffledDeck = [...deck];
    for (let index = shuffledDeck.length - 1; index > 0; index -= 1) {
      // Wybieramy losową kartę z jeszcze nieprzetasowanej części i zamieniamy ją miejscami.
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffledDeck[index], shuffledDeck[swapIndex]] = [shuffledDeck[swapIndex], shuffledDeck[index]];
    }

    // Bierzemy tyle pierwszych kart, ile wybrano, i zapisujemy ich stan.
    currentSpread = {
      count: selectedCount,
      name: elements.name.value.trim(),
      date: Date.now(),
      allowReversed: elements.allowReversed.checked,
      cards: shuffledDeck.slice(0, selectedCount).map(({ id }) => ({
        id,
        reversed: elements.allowReversed.checked && Math.random() < 0.35,
        open: false
      }))
    };
    render();
    persistCurrentSpread();
  }

  function listSavedSpreads() {
    // Czyścimy listę na ekranie, żeby narysować ją ponownie z aktualnych danych.
    elements.savedList.replaceChildren();
    if (savedSpreads.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-list";
      empty.textContent = "Brak zapisanych rozkładów.";
      elements.savedList.append(empty);
      return;
    }

    for (const spread of savedSpreads) {
      const item = document.createElement("div");
      item.className = "saved-item";
      const nameBlock = document.createElement("div");
      nameBlock.className = "saved-name";
      const name = document.createElement("strong");
      name.textContent = spread.name || "Bez nazwy";
      const date = document.createElement("small");
      date.textContent = `${spread.count} kart · ${formatSpreadDate(spread.date, false)}`;
      nameBlock.append(name, date);

      const loadButton = document.createElement("button");
      loadButton.type = "button";
      loadButton.textContent = "Wczytaj";
      loadButton.addEventListener("click", () => {
        // Kopiujemy zapis, aby późniejsze odkrywanie kart nie zmieniło oryginalnego zapisu.
        currentSpread = JSON.parse(JSON.stringify(spread));
        setSelectedCount(currentSpread.count);
        elements.name.value = currentSpread.name || "";
        if (typeof currentSpread.allowReversed === "boolean") {
          elements.allowReversed.checked = currentSpread.allowReversed;
        }
        render();
        persistCurrentSpread();
        showToast("Wczytano rozkład.");
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.setAttribute("aria-label", `Usuń rozkład ${spread.name || "Bez nazwy"}`);
      deleteButton.textContent = "Usuń";
      deleteButton.addEventListener("click", () => {
        // Zostawiamy wszystkie rozkłady poza tym, który właśnie usuwamy.
        savedSpreads = savedSpreads.filter((saved) => saved.uid !== spread.uid);
        if (persistSavedSpreads()) {
          listSavedSpreads();
          showToast("Usunięto zapisany rozkład.");
        }
      });
      item.append(nameBlock, loadButton, deleteButton);
      elements.savedList.append(item);
    }
  }

  function saveCurrentSpread() {
    if (!currentSpread) return;
    // Jeśli nie wpisano nazwy, tworzymy ją na podstawie daty losowania.
    currentSpread.name = elements.name.value.trim() ||
      `${currentSpread.count === 10 ? "Krzyż celtycki" : "Rozkład"} ${formatSpreadDate(currentSpread.date, false)}`;
    elements.name.value = currentSpread.name;
    const savedCopy = JSON.parse(JSON.stringify(currentSpread));
    // Każdy zapis dostaje własny identyfikator, nawet gdy ma taką samą nazwę.
    savedCopy.uid = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    savedSpreads.unshift(savedCopy);
    if (persistSavedSpreads()) {
      listSavedSpreads();
      render();
      showToast("Rozkład zapisany.");
    } else {
      savedSpreads.shift();
    }
  }

  // Tworzymy przyciski od 1 do 9. Po kliknięciu losujemy nowy rozkład.
  for (let count = 1; count <= 9; count += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(count);
    button.setAttribute("aria-label", `${count} ${count === 1 ? "karta" : count < 5 ? "karty" : "kart"}`);
    button.addEventListener("click", () => {
      setSelectedCount(count);
      drawSpread();
    });
    elements.numbers.append(button);
  }

  document.getElementById("draw-button").addEventListener("click", drawSpread);
  elements.celticButton.addEventListener("click", () => {
    setSelectedCount(10);
    drawSpread();
  });
  document.getElementById("save-button").addEventListener("click", saveCurrentSpread);
  document.getElementById("print-button").addEventListener("click", () => window.print());
  document.getElementById("reveal-button").addEventListener("click", () => {
    if (!currentSpread) return;
    // Odkrywamy wszystkie karty naraz.
    currentSpread.cards.forEach((card) => {
      card.open = true;
    });
    render();
    persistCurrentSpread();
  });
  elements.name.addEventListener("input", () => {
    if (!currentSpread) return;
    // Tytuł zmienia się od razu, gdy wpisujesz nową nazwę.
    currentSpread.name = elements.name.value.trim();
    elements.title.textContent = currentSpread.name || (currentSpread.count === 10 ? "Krzyż celtycki" : "Rozkład");
    persistCurrentSpread();
  });
  elements.allowReversed.addEventListener("change", () => {
    if (!currentSpread) return;
    currentSpread.allowReversed = elements.allowReversed.checked;
    persistCurrentSpread();
  });

  // Przy starcie odtwarzamy zapisane rozkłady i ostatnią sesję.
  setSelectedCount(selectedCount);
  listSavedSpreads();
  if (deck.length !== 78) {
    console.error(`Oczekiwano 78 kart, wczytano ${deck.length}.`);
    showToast("Nie udało się wczytać pełnej talii kart.");
  }
  currentSpread = loadCurrentSpread();
  if (currentSpread) {
    setSelectedCount(currentSpread.count);
    elements.name.value = currentSpread.name || "";
    if (typeof currentSpread.allowReversed === "boolean") {
      elements.allowReversed.checked = currentSpread.allowReversed;
    }
    render();
  } else {
    drawSpread();
  }
})();
