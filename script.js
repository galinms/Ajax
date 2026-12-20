const URL =
  "https://raw.githubusercontent.com/RFUNN/JSON_Data/main/climate.json";
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DEFAULT_CITY_ID = 1;

let cities = [];
let chart = null;

loadClimate();

async function loadClimate() {
  try {
    const response = await fetch(URL);
    if (!response.ok) {
      throw new Error("Ошибка загрузки JSON: " + response.status);
    }

    const raw = await response.json();
    const records = Array.isArray(raw)
      ? raw
      : raw.cities || raw.data || raw.climate || [];

    cities = records.filter(
      (item) => Array.isArray(item.monthlyAvg) && item.monthlyAvg.length > 0,
    );

    if (!cities.length) {
      throw new Error("В JSON не найдено городов с массивом monthlyAvg");
    }

    populateSelect(cities);

    const select = document.getElementById("city-select");
    const preferred = cities.find((c) => Number(c.id) === DEFAULT_CITY_ID);
    select.value = String(preferred ? preferred.id : cities[0].id);

    renderCity(select.value);
  } catch (error) {
    console.error(error);
    document.getElementById("my_data").innerHTML =
      "<tr><td>Ошибка загрузки данных</td></tr>";
  }
}

function getCityName(city) {
  return city.city || city.name || city.City || city.city_name || "City";
}

function populateSelect(list) {
  const select = document.getElementById("city-select");

  select.innerHTML = list
    .map((city) => {
      const name = getCityName(city);
      return `<option value="${city.id}">${city.id} — ${name}</option>`;
    })
    .join("");

  select.addEventListener("change", () => renderCity(select.value));
}

function renderCity(id) {
  const city = cities.find((c) => String(c.id) === String(id)) || cities[0];

  if (!city) return;

  const cityName = getCityName(city);

  try {
    const high = getSeries(city, "high");
    const low = getSeries(city, "low");

    if (!high || !low) {
      throw new Error("Не удалось найти массивы High/Low в JSON");
    }

    renderTable(MONTHS, high, low);
    renderChart(cityName, MONTHS, high, low);
  } catch (error) {
    console.error(error);
    document.getElementById("my_data").innerHTML =
      "<tr><td>Ошибка данных для города</td></tr>";
  }
}

function getSeries(city, key) {
  if (!Array.isArray(city.monthlyAvg)) return null;

  const series = city.monthlyAvg.map((row) => row[key]);

  if (!series.some((v) => v !== undefined && v !== null)) return null;

  return series;
}

function renderTable(months, high, low) {
  let html = `
            <tr>
                <th>Month</th>
                <th>High</th>
                <th>Low</th>
            </tr>
        `;

  for (let i = 0; i < months.length; i++) {
    html += `
                <tr>
                    <td>${months[i]}</td>
                    <td>${high[i] ?? ""}</td>
                    <td>${low[i] ?? ""}</td>
                </tr>
            `;
  }

  document.getElementById("my_data").innerHTML = html;
}

function renderChart(cityName, months, high, low) {
  const ctx = document.getElementById("line-chart");

  if (chart) {
    chart.destroy();
  }

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: months,
      datasets: [
        {
          label: "High",
          data: high,
          borderColor: "red",
          backgroundColor: "rgba(255, 0, 0, 0.1)",
          borderWidth: 2,
          pointRadius: 2,
          fill: false,
        },
        {
          label: "Low",
          data: low,
          borderColor: "blue",
          backgroundColor: "rgba(0, 0, 255, 0.1)",
          borderWidth: 2,
          pointRadius: 2,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      legend: {
        display: true,
      },
      title: {
        display: true,
        text: "Temperature: " + cityName,
      },
    },
  });
}
