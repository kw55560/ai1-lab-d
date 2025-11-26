const API_KEY = "d1db750fd5004ba2b5a121330251203";

// Pobieranie aktualnej pogody + prognozy 3-dniowej (XMLHttpRequest dla pogody obecnej)
function fetchWeather(city) {
    return new Promise((resolve, reject) => {
        console.log(`Pobieranie aktualnej pogody dla miasta: ${city}`);
        
        // XMLHttpRequest
        const xhr = new XMLHttpRequest();
        const currentUrl = `http://api.weatherapi.com/v1/current.json?key=${API_KEY}&q=${city}&lang=pl`;

        xhr.open("GET", currentUrl);
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                const data = JSON.parse(xhr.responseText);

                if (data.error) {
                    console.error("Błąd API:", data.error.message);
                    reject(data.error.message);
                    return;
                }

                const weather = {
                    city: data.location.name,
                    country: data.location.country,
                    temperature: data.current.temp_c,
                    condition: data.current.condition.text,
                    icon: data.current.condition.icon.split("/").pop().replace(".png", "")
                };

                console.log("Aktualna pogoda:", weather);

                //  fetch
                fetch(`http://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${city}&days=5&lang=pl`)
                    .then(res => res.json())
                    .then(forecastData => {
                        if (forecastData.error) throw forecastData.error.message;

                        const forecast = forecastData.forecast.forecastday.map(day => ({
                            date: day.date,
                            temp: day.day.avgtemp_c,
                            icon: day.day.condition.icon.split("/").pop().replace(".png", "")
                        }));

                        console.log("Prognoza 5-dniowa:", forecast);
                        resolve({ weather, forecast });
                    })
                    .catch(err => {
                        console.error("Błąd pobierania prognozy:", err);
                        reject(err);
                    });
            } else {
                console.error(`Błąd połączenia: ${xhr.status}`);
                reject(`Błąd połączenia: ${xhr.status}`);
            }
        };
        xhr.onerror = () => {
            console.error("Błąd sieciowy podczas pobierania aktualnej pogody");
            reject("Błąd sieciowy podczas pobierania aktualnej pogody");
        };
        xhr.send();
    });
}

// Pobieranie pogody historycznej
async function fetchHistory(city, date) {
    console.log(`Pobieranie historycznej pogody dla miasta: ${city}, data: ${date}`);
    const url = `http://api.weatherapi.com/v1/history.json?key=${API_KEY}&q=${city}&dt=${date}&lang=pl`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.error) {
        console.error("Błąd API:", data.error.message);
        throw data.error.message;
    }

    const day = data.forecast.forecastday[0];
    const history = {
        city: data.location.name,
        country: data.location.country,
        temperature: day.day.avgtemp_c,
        condition: day.day.condition.text,
        icon: day.day.condition.icon.split("/").pop().replace(".png", ""),
        date
    };

    console.log("Pobrana pogoda historyczna:", history);
    return history;
}

// Obsługa formularza
document.getElementById("weatherForm").addEventListener("submit", async e => {
    e.preventDefault();

    const city = document.getElementById("city").value;
    const date = document.getElementById("date").value;
    const errorBox = document.getElementById("error");
    const resultBox = document.getElementById("result");

    errorBox.style.display = "none";
    resultBox.innerHTML = "";

    try {
        if (date) {
            const hist = await fetchHistory(city, date);
            resultBox.innerHTML = `
            <div class="historical-panel">
                <h2>Historyczna pogoda w ${hist.city}, ${hist.date}</h2>
                <h3>${hist.temperature}°C</h3>
                <p>${hist.condition}</p>
                <img src="http://cdn.weatherapi.com/weather/128x128/day/${hist.icon}.png">
            </div>`;
        } else {
            const { weather, forecast } = await fetchWeather(city);

            let forecastHTML = "<div class='forecast-items'>";
            forecast.forEach(day => {
                forecastHTML += `
                <div class="forecast-item">
                    <p>${day.date}</p>
                    <img src="http://cdn.weatherapi.com/weather/128x128/day/${day.icon}.png">
                    <p>${day.temp}°C</p>
                </div>`;
            });
            forecastHTML += "</div>";

            resultBox.innerHTML = `
            <div class="weather-panel">
                <h2>${weather.city}, ${weather.country}</h2>
                <h3>${weather.temperature}°C</h3>
                <p>${weather.condition}</p>
                <img src="http://cdn.weatherapi.com/weather/128x128/day/${weather.icon}.png">
            </div>
            <div class="forecast">
                <h3>Prognoza na kolejne dni:</h3>
                ${forecastHTML}
            </div>`;
        }
    } catch (err) {
        console.error("Wystąpił błąd:", err);
        errorBox.innerText = err;
        errorBox.style.display = "block";
    }
});
