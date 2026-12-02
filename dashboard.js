// 1. Dates and first-visit demo data
const STORAGE_KEY = "petcare-v1-data";
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const fallbackPhotos = { Dog: "assets/dog.webp", Cat: "assets/cat.webp", Rabbit: "assets/rabbit.webp" };

// Use local calendar dates. UTC dates can be a day off near midnight.
function dateFromToday(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatDate(value, formatter = fullDate) {
  return formatter.format(new Date(`${value}T12:00`));
}

function appointmentTime(appointment) {
  return new Date(`${appointment.date}T${appointment.time}`).getTime();
}

function createDemoData() {
  return {
    pets: [
      { id: "milo", name: "Milo", type: "Dog", breed: "Golden Retriever", age: 3, gender: "Male", photo: "" },
      { id: "luna", name: "Luna", type: "Cat", breed: "Domestic Shorthair", age: 2, gender: "Female", photo: "" }
    ],
    vaccines: [
      { id: "demo-v1", petId: "milo", name: "Annual booster", given: dateFromToday(-355), due: dateFromToday(10), notes: "Bring Milo’s vaccination card." },
      { id: "demo-v2", petId: "luna", name: "Feline booster", given: dateFromToday(-342), due: dateFromToday(23), notes: "" }
    ],
    appointments: [
      { id: "demo-a1", petId: "luna", clinic: "Greenfield Vets", date: dateFromToday(5), time: "10:30", reason: "Annual health check" },
      { id: "demo-a2", petId: "milo", clinic: "Greenfield Vets", date: dateFromToday(-7), time: "14:00", reason: "Dental check" }
    ]
  };
}

// 2. Read and write the three lists together as one JSON object.
const storageNote = document.querySelector("#storage-note");
let storageAvailable = true;

function warnAboutStorage() {
  storageAvailable = false;
  storageNote.hidden = false;
}

function loadData() {
  let saved;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    warnAboutStorage();
    return createDemoData();
  }
  if (saved) {
    try {
      const data = JSON.parse(saved);
      if (Array.isArray(data.pets) && Array.isArray(data.vaccines) && Array.isArray(data.appointments)) return data;
    } catch {
      // Ignore parse errors and fall back to demo data.
    }
  }
  const demo = createDemoData();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
  } catch {
    warnAboutStorage();
  }
  return demo;
}

let data = loadData();

function saveData(nextData, form, message) {
  if (storageAvailable) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    } catch (error) {
      if (error.name === "QuotaExceededError") {
        showError(form, "This browser’s storage is full. Try a smaller photo or remove an old record.");
        return;
      }
      warnAboutStorage();
    }
  }
  data = nextData;
  form.closest("dialog").close();
  renderDashboard();
  notify(message);
}

// 3. Navigation: one dashboard page, with one section visible at a time.
const ownerNav = document.querySelector("#owner-nav");
const ownerMenu = document.querySelector("#owner-menu");
const panels = document.querySelectorAll(".panel");
const navLinks = ownerNav.querySelectorAll('a[href^="#"]');

function setOwnerMenu(open) {
  ownerMenu.setAttribute("aria-expanded", String(open));
  ownerMenu.setAttribute("aria-label", open ? "Close dashboard navigation" : "Open dashboard navigation");
  ownerMenu.querySelector("use").setAttribute("href", `assets/icons.svg#${open ? "close" : "menu"}`);
  ownerNav.classList.toggle("is-open", open);
}

function showPanel(moveFocus = false) {
  // The skip link should move focus without switching the visible section.
  if (location.hash === "#dashboard-main") return;
  let selected = location.hash.slice(1) || "overview";
  if (![...panels].some((panel) => panel.id === selected)) selected = "overview";
  for (const panel of panels) panel.hidden = panel.id !== selected;
  for (const link of navLinks) {
    if (link.hash === `#${selected}`) {
      link.setAttribute("aria-current", "page");
      document.querySelector("#breadcrumb-name").textContent = link.textContent.trim();
    } else {
      link.removeAttribute("aria-current");
    }
  }
  setOwnerMenu(false);
  if (moveFocus) {
    document.querySelector(`#${selected} h1`).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

ownerMenu.addEventListener("click", () => setOwnerMenu(ownerMenu.getAttribute("aria-expanded") === "false"));
ownerNav.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) showPanel(true);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && ownerMenu.getAttribute("aria-expanded") === "true") {
    setOwnerMenu(false);
    ownerMenu.focus();
  }
});
matchMedia("(max-width: 720px)").addEventListener("change", () => setOwnerMenu(false));
window.addEventListener("hashchange", () => showPanel(true));

// 4. Small helpers for drawing cards with safe, plain text.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeIcon(name) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  const use = document.createElementNS(svgNS, "use");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `assets/icons.svg#${name}`);
  svg.append(use);
  return svg;
}

function petName(id) {
  const pet = data.pets.find((item) => item.id === id);
  return pet ? pet.name : "Unknown pet";
}

function emptyState(icon, title, description, linkText, destination) {
  const box = makeElement("div", "empty-state");
  box.append(makeIcon(icon), makeElement("strong", "", title), makeElement("p", "", description));
  if (destination) {
    const link = makeElement("a", "text-link", linkText);
    link.href = destination;
    box.append(link);
  }
  return box;
}

function deleteButton(kind, id, label) {
  const button = makeElement("button", "icon-button record-delete");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(makeIcon("trash"));
  button.addEventListener("click", () => confirmDelete(kind, id));
  return button;
}

function renderPets(container, pets) {
  container.replaceChildren();
  if (!pets.length) {
    container.append(emptyState("paw", "No pet profiles yet", "Choose Add Pet to create your first profile."));
    return;
  }
  for (const pet of pets) {
    const card = document.querySelector("#pet-template").content.cloneNode(true);
    card.querySelector(".pet-name").textContent = pet.name;
    card.querySelector(".pet-type").textContent = pet.type;
    card.querySelector(".pet-breed").textContent = pet.breed;
    const age = Number(pet.age) === 0 ? "Under 1 year" : `${pet.age} ${Number(pet.age) === 1 ? "year" : "years"} old`;
    card.querySelector(".pet-meta").textContent = `${age} · ${pet.gender}`;
    const image = card.querySelector("img");
    const source = pet.photo || fallbackPhotos[pet.type];
    if (source) {
      image.alt = pet.photo ? `Photo of ${pet.name}` : `Sample ${pet.type.toLowerCase()} photo`;
      image.addEventListener("error", () => { image.hidden = true; });
      image.src = source;
    } else {
      image.hidden = true;
    }
    const edit = card.querySelector(".edit-pet");
    edit.setAttribute("aria-label", `Edit ${pet.name}`);
    edit.addEventListener("click", () => openPetForm(pet));
    const remove = card.querySelector(".delete-pet");
    remove.setAttribute("aria-label", `Delete ${pet.name}`);
    remove.addEventListener("click", () => confirmDelete("pets", pet.id));
    container.append(card);
  }
}

function dateColumn(label, value) {
  const column = makeElement("div", "record-date");
  column.append(makeElement("span", "", label), makeElement("strong", "", value));
  return column;
}

function renderVaccines() {
  const list = document.querySelector("#vaccine-list");
  list.replaceChildren();
  if (!data.vaccines.length) {
    list.append(emptyState("syringe", "No vaccinations recorded", "Add a vaccination to track its next due date."));
  }
  const today = dateFromToday();
  const soon = dateFromToday(30);
  const sorted = [...data.vaccines].sort((a, b) => a.due.localeCompare(b.due));
  for (const record of sorted) {
    const card = makeElement("article", "record");
    const main = makeElement("div", "record-main");
    let label = "Upcoming";
    let style = "";
    if (record.due < today) { label = "Overdue"; style = " badge-overdue"; }
    else if (record.due === today) { label = "Due today"; style = " badge-soon"; }
    else if (record.due <= soon) { label = "Due soon"; style = " badge-soon"; }
    main.append(makeElement("h3", "", record.name), makeElement("p", "", petName(record.petId)), makeElement("span", `badge${style}`, label));
    card.append(main, dateColumn("Vaccinated on", formatDate(record.given)), dateColumn("Next due", formatDate(record.due)), deleteButton("vaccines", record.id, `Delete ${record.name}`));
    if (record.notes) card.append(makeElement("p", "record-note", `Notes: ${record.notes}`));
    list.append(card);
  }
}

function renderAppointments(container, appointments, upcoming) {
  container.replaceChildren();
  if (!appointments.length) {
    container.append(upcoming
      ? emptyState("calendar", "No upcoming visits", "Add an appointment to keep the details handy.")
      : emptyState("calendar", "No past visits", "Completed dates will appear here."));
  }
  for (const appointment of appointments) {
    const card = makeElement("article", "record");
    const main = makeElement("div", "record-main");
    main.append(makeElement("h3", "", appointment.clinic), makeElement("p", "", petName(appointment.petId)));
    card.append(main, dateColumn("Date", formatDate(appointment.date)), dateColumn("Time", appointment.time), deleteButton("appointments", appointment.id, `Delete ${appointment.reason}`), makeElement("p", "record-note", `Reason: ${appointment.reason}`));
    container.append(card);
  }
}

function renderReminders(container, reminders) {
  container.replaceChildren();
  if (!reminders.length) {
    container.append(emptyState("bell", "You’re all caught up", "Future vaccinations and appointments will appear here.", "See vaccinations", "#vaccinations"));
  }
  for (const item of reminders) {
    const card = makeElement("article", "reminder");
    const icon = makeElement("span", `stat-icon ${item.icon === "syringe" ? "peach" : "sage"}`);
    icon.append(makeIcon(item.icon));
    const detail = makeElement("div", "reminder-body");
    detail.append(makeElement("strong", "", item.title), makeElement("span", "", `${petName(item.petId)} · ${item.label}`));
    const date = makeElement("div", "reminder-date", formatDate(item.date, container.id === "preview-reminders" ? shortDate : fullDate));
    if (item.time) date.append(makeElement("span", "", item.time));
    card.append(icon, detail, date);
    container.append(card);
  }
}

function renderDashboard() {
  const now = Date.now();
  const upcomingVaccines = data.vaccines.filter((item) => item.due >= dateFromToday());
  const upcomingVisits = data.appointments.filter((item) => appointmentTime(item) >= now).sort((a, b) => appointmentTime(a) - appointmentTime(b));
  const pastVisits = data.appointments.filter((item) => appointmentTime(item) < now).sort((a, b) => appointmentTime(b) - appointmentTime(a));
  const reminders = [];
  for (const vaccine of upcomingVaccines) {
    reminders.push({ icon: "syringe", title: vaccine.name, label: "Vaccination", petId: vaccine.petId, date: vaccine.due, time: "" });
  }
  for (const visit of upcomingVisits) {
    reminders.push({ icon: "calendar", title: visit.reason, label: "Vet appointment", petId: visit.petId, date: visit.date, time: visit.time });
  }
  reminders.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  document.querySelector("#pet-count").textContent = data.pets.length;
  document.querySelector("#vaccine-count").textContent = upcomingVaccines.length;
  document.querySelector("#appointment-count").textContent = upcomingVisits.length;
  document.querySelector("#reminder-count").textContent = reminders.length;
  renderPets(document.querySelector("#preview-pets"), data.pets.slice(0, 2));
  renderPets(document.querySelector("#pet-list"), data.pets);
  renderVaccines();
  renderAppointments(document.querySelector("#upcoming-appointments"), upcomingVisits, true);
  renderAppointments(document.querySelector("#past-appointments"), pastVisits, false);
  renderReminders(document.querySelector("#preview-reminders"), reminders.slice(0, 3));
  renderReminders(document.querySelector("#reminder-list"), reminders);
}

// 5. Open the forms and use the browser's built-in input validation.
const petForm = document.querySelector("#pet-form");
const vaccineForm = document.querySelector("#vaccine-form");
const appointmentForm = document.querySelector("#appointment-form");
const deleteForm = document.querySelector("#delete-form");
let editingPetId = null;
let pendingDelete = null;
let toastTimer;

function notify(message) {
  const toast = document.querySelector("#toast");
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 5500);
}

function showError(form, message = "") {
  const error = form.querySelector(".form-error");
  error.textContent = message;
  error.hidden = !message;
}

function openPetForm(pet) {
  petForm.reset();
  showError(petForm);
  editingPetId = pet ? pet.id : null;
  document.querySelector("#pet-form-title").textContent = pet ? "Edit pet" : "Add pet";
  if (pet) {
    petForm.elements.petName.value = pet.name;
    petForm.elements.petType.value = pet.type;
    petForm.elements.breed.value = pet.breed;
    petForm.elements.age.value = pet.age;
    petForm.elements.gender.value = pet.gender;
  }
  petForm.closest("dialog").showModal();
}

function openRecordForm(form) {
  if (!data.pets.length) {
    notify("Add a pet profile before adding a record.");
    return;
  }
  form.reset();
  showError(form);
  const select = form.elements.petId;
  select.replaceChildren(new Option("Choose a pet", ""));
  for (const pet of data.pets) select.add(new Option(pet.name, pet.id));
  if (form === vaccineForm) form.elements.given.max = dateFromToday();
  if (form === appointmentForm) form.elements.date.min = dateFromToday();
  form.closest("dialog").showModal();
}

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => {
    if (button.dataset.open === "pet") openPetForm();
    if (button.dataset.open === "vaccine") openRecordForm(vaccineForm);
    if (button.dataset.open === "appointment") openRecordForm(appointmentForm);
  });
}

for (const button of document.querySelectorAll("[data-close]")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}

// The FileReader converts an optional photo to text so localStorage can save it.
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", reject);
    reader.readAsDataURL(file);
  });
}

petForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(petForm);
  const fields = new FormData(petForm);
  const name = fields.get("petName").trim();
  const breed = fields.get("breed").trim();
  if (!name || !breed) return showError(petForm, "Enter a name and breed, not just spaces.");
  const existing = data.pets.find((pet) => pet.id === editingPetId);
  let photo = existing ? existing.photo : "";
  const upload = petForm.elements.photo.files[0];
  if (upload) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(upload.type) || upload.size > 500 * 1024) {
      return showError(petForm, "Choose a JPG, PNG or WebP image no larger than 500 KB.");
    }
    const submit = petForm.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      photo = await readPhoto(upload);
    } catch {
      return showError(petForm, "That photo couldn’t be read. Try another image.");
    } finally {
      submit.disabled = false;
    }
    if (!petForm.closest("dialog").open) return;
  }
  const pet = {
    id: existing ? existing.id : crypto.randomUUID(),
    name, breed, photo,
    type: fields.get("petType"),
    age: Number(fields.get("age")),
    gender: fields.get("gender")
  };
  const pets = existing ? data.pets.map((item) => item.id === pet.id ? pet : item) : [...data.pets, pet];
  saveData({ ...data, pets }, petForm, existing ? `${name}’s profile updated.` : `${name} added.`);
});

vaccineForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showError(vaccineForm);
  const fields = new FormData(vaccineForm);
  const name = fields.get("vaccineName").trim();
  const given = fields.get("given");
  const due = fields.get("due");
  if (!name) return showError(vaccineForm, "Enter a vaccine name, not just spaces.");
  if (due <= given) return showError(vaccineForm, "The next vaccination date must be after the date given.");
  const record = { id: crypto.randomUUID(), petId: fields.get("petId"), name, given, due, notes: fields.get("notes").trim() };
  saveData({ ...data, vaccines: [...data.vaccines, record] }, vaccineForm, "Vaccination added.");
});

appointmentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showError(appointmentForm);
  const fields = new FormData(appointmentForm);
  const clinic = fields.get("clinic").trim();
  const reason = fields.get("reason").trim();
  if (!clinic || !reason) return showError(appointmentForm, "Enter a clinic and reason, not just spaces.");
  const appointment = { id: crypto.randomUUID(), petId: fields.get("petId"), clinic, reason, date: fields.get("date"), time: fields.get("time") };
  if (appointmentTime(appointment) < Date.now()) return showError(appointmentForm, "Choose an appointment time in the future.");
  saveData({ ...data, appointments: [...data.appointments, appointment] }, appointmentForm, "Vet appointment added.");
});

// 6. Confirm before deleting; remove related health records if a pet is deleted.
function confirmDelete(kind, id) {
  const item = data[kind].find((record) => record.id === id);
  if (!item) return;
  pendingDelete = { kind, id };
  showError(deleteForm);
  const titles = { pets: "Delete pet profile?", vaccines: "Delete vaccination?", appointments: "Delete appointment?" };
  const name = kind === "appointments" ? item.reason : item.name;
  document.querySelector("#delete-title").textContent = titles[kind];
  document.querySelector("#delete-description").textContent = kind === "pets"
    ? `Delete ${name} and all of their vaccination and appointment records? This can’t be undone.`
    : `Remove “${name}” from your dashboard? This can’t be undone.`;
  deleteForm.closest("dialog").showModal();
}

deleteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!pendingDelete) return;
  const { kind, id } = pendingDelete;
  const nextData = { ...data, [kind]: data[kind].filter((record) => record.id !== id) };
  const messages = { pets: "Pet profile and related records deleted.", vaccines: "Vaccination deleted.", appointments: "Vet appointment deleted." };
  if (kind === "pets") {
    nextData.vaccines = data.vaccines.filter((record) => record.petId !== id);
    nextData.appointments = data.appointments.filter((record) => record.petId !== id);
  }
  saveData(nextData, deleteForm, messages[kind]);
});

// Services show demo contacts only. They never send a booking.
for (const button of document.querySelectorAll("[data-service]")) {
  button.addEventListener("click", () => {
    const walker = button.dataset.service === "walker";
    document.querySelector("#service-title").textContent = walker ? "Pet Walker" : "Pet Sitter";
    document.querySelector("#service-contact").textContent = walker
      ? "Meadow Walks · walks@petcare.example"
      : "Cosy Paws · sitting@petcare.example";
    document.querySelector("#service-dialog").showModal();
  });
}

const todayLabel = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
document.querySelector("#today-label").textContent = todayLabel.format(new Date()).toUpperCase();
renderDashboard();
showPanel();
