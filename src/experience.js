import { courseData } from "./content.js";

const $ = id => document.getElementById(id);
let selectedLevel = "B1";
let progress = { completed: [] };
let user = null;

const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function levelStats(level) {
  const units = courseData[level]?.units || [];
  const lessons = units.flatMap(unit => unit.lessons);
  const done = lessons.filter(lesson => progress.completed.includes(lesson.id)).length;
  return { units, lessons, done, total: lessons.length, percent: lessons.length ? Math.round(done / lessons.length * 100) : 0 };
}

function render() {
  const stats = levelStats(selectedLevel);
  const allDone = progress.completed.length;
  $("learning-xp").textContent = `${allDone * 10} puntos`;
  $("learning-done").textContent = allDone;
  $("learning-percent").textContent = `${stats.percent}%`;
  $("route-title").textContent = `Ruta ${selectedLevel}`;
  $("route-count").textContent = `${stats.units.filter(u => u.lessons.every(l => progress.completed.includes(l.id))).length}/12 unidades`;

  const next = stats.lessons.find(lesson => !progress.completed.includes(lesson.id)) || stats.lessons[0];
  $("next-title").textContent = next ? next.title : "¡Has completado este nivel!";
  $("next-description").textContent = next ? `${next.skill} · ${next.duration || 10} minutos · ${selectedLevel}` : "Puedes repasar cualquier unidad o comenzar el otro nivel.";
  $("continue-learning").textContent = next && progress.completed.includes(next.id) ? "Repasar una lección →" : "Continuar aprendiendo →";
  $("continue-learning").onclick = () => next ? openLesson(selectedLevel, stats.units.findIndex(u => u.lessons.some(l => l.id === next.id)), next.id) : switchLevel(selectedLevel === "B1" ? "B2" : "B1");

  $("learning-route").innerHTML = stats.units.map((unit, index) => {
    const total = unit.lessons.length;
    const done = unit.lessons.filter(l => progress.completed.includes(l.id)).length;
    const complete = done === total && total > 0;
    const current = !complete && done > 0 || (!complete && stats.units.slice(0,index).every(u => u.lessons.every(l => progress.completed.includes(l.id))));
    return `<button class="route-unit ${complete ? "is-complete" : ""} ${current ? "is-current" : ""}" data-route-unit="${index}" aria-label="Unidad ${index+1}: ${safe(unit.title)}">
      <span class="route-unit-number">${complete ? "✓" : String(index+1).padStart(2,"0")}</span>
      <strong>Unidad ${index+1}</strong><small>${safe(unit.title.replace(/^Unit\\s*\\d+\\s*:\\s*/i,""))}</small>
      <span class="route-unit-progress">${done}/${total} actividades</span>
    </button>`;
  }).join("");

  document.querySelectorAll("[data-route-unit]").forEach(button => button.addEventListener("click", () => {
    const index = Number(button.dataset.routeUnit);
    const lesson = stats.units[index].lessons.find(l => !progress.completed.includes(l.id)) || stats.units[index].lessons[0];
    if (lesson) openLesson(selectedLevel, index, lesson.id);
  }));
}

function switchLevel(level) {
  selectedLevel = level;
  document.querySelectorAll("[data-learning-level]").forEach(button => button.classList.toggle("active", button.dataset.learningLevel === level));
  render();
}

function openLesson(level, unitIndex, lessonId) {
  // Reutiliza el navegador de curso y el visor de lecciones existente.
  const levelButton = document.querySelector(`[data-level="${level}"]`);
  if (!levelButton) return;
  levelButton.click();
  const unitButton = document.querySelector(`[data-unit="${unitIndex}"]`);
  unitButton?.click();
  const lessonIndex = (courseData[level].units[unitIndex]?.lessons || []).findIndex(l => l.id === lessonId);
  document.querySelector(`[data-lesson="${lessonIndex}"]`)?.click();
}

document.querySelectorAll("[data-learning-level]").forEach(button => button.addEventListener("click", () => switchLevel(button.dataset.learningLevel)));
window.addEventListener("ea-progress-updated", event => {
  progress = event.detail?.progress || progress;
  render();
});
window.addEventListener("ea-user-ready", event => {
  user = event.detail?.user || null;
  if (user) {
    const display = user.displayName || user.email?.split("@")[0] || "estudiante";
    $("student-name").textContent = display.split(/[._-]/)[0];
  }
});
switchLevel("B1");
