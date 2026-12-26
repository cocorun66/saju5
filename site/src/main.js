import { calculateSaju } from "ssaju";

const $ = (id) => document.getElementById(id);
const form = $("form");
const errorBox = $("error");
const resultBox = $("result");

// 윤달 체크는 음력일 때만 보이게
form.addEventListener("change", () => {
  const lunar = form.calendar.value === "lunar";
  $("leapWrap").hidden = !lunar;
  if (!lunar) $("leap").checked = false;
});

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const ELEMENT_CLASS = { 목: "wood", 화: "fire", 토: "earth", 금: "metal", 수: "water" };
const STRENGTH_KO = { strong: "강함", weak: "약함", neutral: "중간" };
const COLS = [
  ["hour", "시주", "태어난 시"],
  ["day", "일주", "나 자신"],
  ["month", "월주", "태어난 달"],
  ["year", "연주", "태어난 해"],
];

form.addEventListener("submit", (e) => {
  e.preventDefault();
  errorBox.hidden = true;

  const date = $("date").value;
  const time = $("time").value;
  if (!date || !time) return showError("생년월일과 태어난 시각을 모두 넣어 주세요.");

  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  try {
    const r = calculateSaju({
      year, month, day, hour, minute,
      gender: form.gender.value,
      calendar: form.calendar.value,
      leap: $("leap").checked,
      timezone: "Asia/Seoul",
    });
    render(r);
  } catch (err) {
    showError("계산할 수 없는 날짜입니다. 입력을 확인해 주세요. (" + (err?.message || err) + ")");
  }
});

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.hidden = false;
  resultBox.hidden = true;
}

function pillarCell(char, ko, element, yinYang) {
  const cls = ELEMENT_CLASS[element] || "";
  return `<div class="char ${cls}"><span class="han">${esc(char)}</span><span class="sub">${esc(ko)} · ${esc(element)}${yinYang ? "/" + esc(yinYang) : ""}</span></div>`;
}

function render(r) {
  const d = r.pillarDetails;
  const inp = r.input;
  const calLabel = inp.calendar === "lunar" ? `음력${inp.leap ? "(윤달)" : ""}` : "양력";
  const solarNote =
    inp.calendar === "lunar"
      ? ` <span class="muted">(양력 ${r.solar.year}.${r.solar.month}.${r.solar.day})</span>`
      : "";
  const pad = (n) => String(n).padStart(2, "0");

  const pillarsHtml = `
    <div class="pillars">
      ${COLS.map(
        ([k, name, desc]) => `
        <div class="pillar ${k === "day" ? "me" : ""}">
          <div class="pname">${name}<small>${desc}</small></div>
          <div class="tg">${esc(r.tenGods[k].stem)}</div>
          ${pillarCell(d[k].stem, d[k].stemKo, d[k].element.stem, d[k].yinYang.stem)}
          ${pillarCell(d[k].branch, d[k].branchKo, d[k].element.branch, d[k].yinYang.branch)}
          <div class="tg">${esc(r.tenGods[k].branch)}</div>
        </div>`
      ).join("")}
    </div>`;

  const fe = r.fiveElements;
  const total = Object.values(fe).reduce((a, b) => a + b, 0) || 1;
  const elementsHtml = ["목", "화", "토", "금", "수"]
    .map((el) => {
      const n = fe[el] ?? 0;
      return `<div class="bar-row"><span class="bar-label ${ELEMENT_CLASS[el]}-text">${el}</span>
        <span class="bar"><span class="fill ${ELEMENT_CLASS[el]}" style="width:${(n / total) * 100}%"></span></span>
        <span class="bar-n">${n}</span></div>`;
    })
    .join("");

  const adv = r.advanced;
  const gil = adv.sinsal.gilsin.length ? adv.sinsal.gilsin.join(", ") : "-";
  const hyung = adv.sinsal.hyungsin.length ? adv.sinsal.hyungsin.join(", ") : "-";

  const cur = r.daeun.current;
  const daeunHtml = r.daeun.list
    .map(
      (it) => `<tr class="${cur && it.startAge === cur.startAge ? "now" : ""}">
        <td>${it.startAge}세</td><td>${it.startYear}</td><td class="han-sm">${esc(it.ganzhi)}</td>
        <td>${esc(it.stemTenGod)} / ${esc(it.branchTenGod)}</td></tr>`
    )
    .join("");

  const seyunHtml = r.seyun
    .map(
      (it) => `<tr class="${it.year === r.currentYear ? "now" : ""}">
        <td>${it.year}</td><td class="han-sm">${esc(it.ganzhi)}</td>
        <td>${esc(it.tenGodStem)} / ${esc(it.tenGodBranch)}</td></tr>`
    )
    .join("");

  resultBox.innerHTML = `
    <div class="card">
      <h2>사주 원국</h2>
      <p class="summary">
        ${calLabel} ${inp.year}.${inp.month}.${inp.day} ${pad(inp.hour)}:${pad(inp.minute)}${solarNote} · ${esc(inp.gender)} · 만 ${r.currentAge}세
      </p>
      ${pillarsHtml}
      <p class="muted small">가운데 큰 글자가 사주 여덟 글자(위: 천간, 아래: 지지)이고, 위아래 작은 글씨는 '나(일간)'와의 관계(십성)입니다.</p>
    </div>

    <div class="card grid2">
      <div>
        <h2>오행 분포</h2>
        ${elementsHtml}
      </div>
      <div>
        <h2>한눈에 보기</h2>
        <dl class="facts">
          <dt>나(일간)</dt><dd>${esc(d.day.stem)} (${esc(d.day.stemKo)}${esc(d.day.element.stem)})</dd>
          <dt>일간 강약</dt><dd>${STRENGTH_KO[adv.dayStrength.strength] || "-"} (${adv.dayStrength.score})</dd>
          <dt>격국</dt><dd>${esc(adv.geukguk)}</dd>
          <dt>용신</dt><dd>${esc(adv.yongsin.join(", ") || "-")}</dd>
          <dt>공망</dt><dd>${esc(r.gongmang.branches.map((b, i) => `${b}(${r.gongmang.branchesKo[i]})`).join(", "))}</dd>
          <dt>길신</dt><dd>${esc(gil)}</dd>
          <dt>흉신</dt><dd>${esc(hyung)}</dd>
        </dl>
      </div>
    </div>

    <div class="card">
      <h2>풀이</h2>
      <p class="interp">${esc(adv.interpretation).replace(/\n+/g, "<br />")}</p>
    </div>

    <div class="card grid2">
      <div>
        <h2>대운 <small>10년 단위 흐름</small></h2>
        <table><thead><tr><th>나이</th><th>시작</th><th>간지</th><th>십성</th></tr></thead><tbody>${daeunHtml}</tbody></table>
      </div>
      <div>
        <h2>세운 <small>해마다의 흐름</small></h2>
        <table><thead><tr><th>연도</th><th>간지</th><th>십성</th></tr></thead><tbody>${seyunHtml}</tbody></table>
      </div>
    </div>`;

  resultBox.hidden = false;
  resultBox.scrollIntoView({ behavior: "smooth", block: "start" });
}
