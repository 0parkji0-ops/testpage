// null이면 실제 시각을 사용합니다. 테스트 예: "2026-12-12T10:20:00+09:00" (지정한 시각에 고정).
const TEST_NOW = null;

const themeButton = document.querySelector(".theme-toggle");
const themeLabel = themeButton.querySelector(".theme-label");
const themeIcon = themeButton.querySelector(".theme-icon");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const themeStorageKey = "maso-festival-theme";
let selectedTheme = null;

try {
  const savedTheme = window.localStorage.getItem(themeStorageKey);
  if (savedTheme === "light" || savedTheme === "dark") {
    selectedTheme = savedTheme;
  }
} catch (error) {
  console.warn("저장된 화면 모드를 읽을 수 없습니다. 기기의 화면 설정을 사용합니다.", error);
}

function applyTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.theme = theme;
  themeLabel.textContent = dark ? "라이트 모드" : "다크 모드";
  themeIcon.textContent = dark ? "☀" : "☾";
  themeButton.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#0c1914" : "#00765b");
}

themeButton.addEventListener("click", () => {
  selectedTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(selectedTheme);
  try {
    window.localStorage.setItem(themeStorageKey, selectedTheme);
  } catch (error) {
    console.warn("화면 모드 선택을 저장할 수 없습니다.", error);
    window.alert("화면 모드는 변경되었지만 선택을 저장하지 못했습니다. 브라우저의 저장 설정을 확인해주세요.");
  }
});

systemTheme.addEventListener("change", (event) => {
  if (selectedTheme === null) {
    applyTheme(event.matches ? "dark" : "light");
  }
});

applyTheme(selectedTheme ?? (systemTheme.matches ? "dark" : "light"));
themeButton.hidden = false;

const festivalStart = Date.parse("2026-12-12T10:00:00+09:00");
const festivalEnd = Date.parse("2026-12-12T15:00:00+09:00");
const testTimestamp = TEST_NOW === null ? null : Date.parse(TEST_NOW);

if (testTimestamp !== null && !Number.isFinite(testTimestamp)) {
  throw new Error("TEST_NOW에 시간대가 포함된 올바른 날짜와 시각을 지정해주세요.");
}

const schedule = [
  { start: "10:00", end: "10:20", title: "개회(학생자치회 진행)", place: "체육관 2층 대강당(마소홀)" },
  { start: "10:20", end: "12:20", title: "1차 부스 운영", place: "4개 부스" },
  { start: "12:20", end: "13:10", title: "점심(급식)", place: "급식실" },
  { start: "13:10", end: "14:40", title: "2차 부스 운영", place: "4개 부스" },
  { start: "14:40", end: "15:00", title: "폐회·정리, 만족도 설문", place: "각 부스·교실" },
].map((event) => ({
  ...event,
  start: Date.parse(`2026-12-12T${event.start}:00+09:00`),
  end: Date.parse(`2026-12-12T${event.end}:00+09:00`),
}));

const status = document.querySelector("#festival-status");
const countdown = document.querySelector("#countdown");
const banner = document.querySelector("#current-event");
const countdownFields = ["days", "hours", "minutes", "seconds"].map((id) => document.getElementById(id));

function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function updateFestival() {
  const now = testTimestamp === null ? Date.now() : testTimestamp;
  const beforeStart = now < festivalStart;
  const inProgress = now >= festivalStart && now < festivalEnd;

  countdown.hidden = !beforeStart;
  setText(status, beforeStart ? "행사 시작까지" : inProgress ? "축제 진행 중" : "축제가 종료되었습니다");

  if (beforeStart) {
    const remaining = Math.ceil((festivalStart - now) / 1000);
    const values = [
      Math.floor(remaining / 86400),
      Math.floor((remaining % 86400) / 3600),
      Math.floor((remaining % 3600) / 60),
      remaining % 60,
    ];
    values.forEach((value, index) => setText(countdownFields[index], String(value).padStart(2, "0")));
  }

  banner.hidden = !inProgress;
  if (inProgress) {
    const current = schedule.find((event) => now >= event.start && now < event.end);
    if (!current) {
      throw new Error("현재 시각에 해당하는 축제 일정이 없습니다.");
    }
    setText(banner, `지금 진행 중: ${current.title} (${current.place})`);
  } else {
    setText(banner, "");
  }
}

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");
const menuLabel = menuButton.querySelector(".menu-label");
const desktopMenu = window.matchMedia("(min-width: 900px)");

function setMenuOpen(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuLabel.textContent = open ? "메뉴 닫기" : "메뉴 열기";
  navigation.dataset.collapsed = String(!open);
}

function updateMenu() {
  const restoreDesktopFocus = document.activeElement === menuButton && desktopMenu.matches;
  if (navigation.contains(document.activeElement) && !desktopMenu.matches) {
    menuButton.hidden = false;
    menuButton.focus();
  }
  setMenuOpen(desktopMenu.matches);
  menuButton.hidden = desktopMenu.matches;
  if (restoreDesktopFocus) {
    navigation.querySelector("a").focus();
  }
}

menuButton.addEventListener("click", () => {
  setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a") && !desktopMenu.matches) {
    setMenuOpen(false);
    menuButton.focus();
  }
});

document.querySelectorAll("[data-preparing]").forEach((button) => {
  button.addEventListener("click", () => {
    if (navigation.contains(button) && !desktopMenu.matches) {
      setMenuOpen(false);
      menuButton.focus();
    }
    window.alert("준비중입니다.");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !desktopMenu.matches && menuButton.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuButton.focus();
  }
});

desktopMenu.addEventListener("change", updateMenu);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && status) updateFestival();
});
updateMenu();
if (status) {
  updateFestival();
  window.setInterval(updateFestival, 1000);
}
