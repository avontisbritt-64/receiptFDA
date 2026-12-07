const US_STATES = {
    AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
    CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
    HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
    KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
    MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
    MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
    NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio",
    OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
    SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
    VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
    DC: "District of Columbia"
};

const STATE_KEY = "user_state";
const HISTORY_KEY = "scan_history";
const select = document.getElementById("state-select");
const form = document.getElementById("receipt-form");
const resultsEl = document.getElementById("results");

const homeScreen = document.getElementById("home-screen");
const scanButton = document.getElementById("scan-button");
const historyList = document.querySelector(".history-list");
let scanHistory = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

const scannerScreen = document.getElementById("scanner-screen");
const appHeader = document.querySelector(".app-header h1");
const homeButton = document.getElementById("home-button");

const reviewScreen = document.getElementById("review-screen");
const backToHomeButton = document.getElementById("back-to-home-button");

for (const [code, name] of Object.entries(US_STATES)) {
    const opt = document.createElement("option");
    opt.value = code;
    opt.textContent = name;
    select.appendChild(opt);
}

const saved = localStorage.getItem(STATE_KEY);
if (saved && US_STATES[saved]) select.value = saved;

select.addEventListener("change", () => {
    if (select.value) localStorage.setItem(STATE_KEY, select.value);
    else localStorage.removeItem(STATE_KEY);
});

scanButton.addEventListener("click", () => {
    homeButton.hidden = false;
    homeScreen.hidden = true;
    scannerScreen.hidden = false;
    appHeader.textContent = "Scanner";
});

homeButton.addEventListener("click", () => {
    homeButton.hidden = true;
    scannerScreen.hidden = true;
    homeScreen.hidden = false;
    appHeader.textContent = "Home";
});

backToHomeButton.addEventListener("click", () => {
    reviewScreen.hidden = true;
    homeScreen.hidden = false;
    appHeader.textContent = "Home";
});

function displayHistory() {
    historyList.innerHTML = scanHistory.length > 0
        ? scanHistory.map(scan => `
            <div class="history-entry">
                <span>${scan.date}</span>
                <span><strong>${scan.fileName}</strong></span>
                <span>${scan.itemCount} items</span>
                <span>${scan.recallCount} alerts</span>
            </div>
        `).join("")
        : "<p>No recent scans.</p>";
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    resultsEl.textContent = "Scanning receipt and checking recalls...";

    const formData = new FormData(form);
    const receiptFile = formData.get("receipt");

    try {
        const res = await fetch("/api/check", { method: "POST", body: formData });
        const data = await res.json();

        console.log(data);

        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

        const identifiedItems = data.results
            .map(result => `<p>${result.item}</p>`)
            .join("");

        document.getElementById("identified-items").innerHTML = identifiedItems;

        const allRecalls = data.results.flatMap(result => result.recalls);

        scanHistory.unshift({
            date: new Date().toLocaleDateString(),
            fileName: receiptFile.name,
            itemCount: data.results.length,
            recallCount: allRecalls.length
        });

        scanHistory = scanHistory.slice(0, 5);

        localStorage.setItem(HISTORY_KEY, JSON.stringify(scanHistory));

        displayHistory();

        const matchedRecalls = allRecalls.length > 0
            ? allRecalls.map((recall, index) => `
        <div class="recall-item">
            <p><strong>${index + 1}. Product:</strong> ${recall.product}</p>
            <p><strong>Reason:</strong> ${recall.reason}</p>
            <p><strong>Company:</strong> ${recall.firm}</p>
        </div>
    `).join("")
            : "<p>No matching recalls found.</p>";

        document.getElementById("matched-recalls").innerHTML = matchedRecalls;

        resultsEl.textContent = "";
        homeButton.hidden = true;
        scannerScreen.hidden = true;
        reviewScreen.hidden = false;
        appHeader.textContent = "Review";

        /*
        resultsEl.innerHTML = `<pre>${JSON.stringify(data.results, null, 2)}</pre>`;
        */
    } catch (err) {
        resultsEl.textContent = `Error: ${err.message}`;
    }
});