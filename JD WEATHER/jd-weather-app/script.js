// Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const errorMessage = document.getElementById('error-message');
const loader = document.getElementById('loader');
const weatherContent = document.getElementById('weather-content');

// Weather Data Elements
const cityNameEl = document.getElementById('city-name');
const currentDateEl = document.getElementById('current-date');
const tempValueEl = document.getElementById('temp-value');
const weatherDescEl = document.getElementById('weather-description');
const windSpeedEl = document.getElementById('wind-speed');
const humidityEl = document.getElementById('humidity');
const feelsLikeEl = document.getElementById('feels-like');
const forecastContainer = document.getElementById('forecast-container');
const weatherIconMain = document.getElementById('weather-icon-main');

// Map WMO Weather codes to descriptive text and Lucide icon names
function getWeatherMapping(code) {
    if (code === 0) return { desc: 'Clear sky', icon: 'sun', theme: 'weather-clear' };
    if (code >= 1 && code <= 3) return { desc: 'Cloudy', icon: 'cloud', theme: 'weather-cloudy' };
    if (code >= 45 && code <= 48) return { desc: 'Fog', icon: 'cloud-fog', theme: 'weather-cloudy' };
    if (code >= 51 && code <= 67) return { desc: 'Rain', icon: 'cloud-rain', theme: 'weather-rain' };
    if (code >= 71 && code <= 77) return { desc: 'Snow', icon: 'snowflake', theme: 'weather-snow' };
    if (code >= 80 && code <= 82) return { desc: 'Heavy Rain', icon: 'cloud-lightning', theme: 'weather-rain' };
    if (code >= 95 && code <= 99) return { desc: 'Thunderstorm', icon: 'cloud-lightning', theme: 'weather-rain' };
    return { desc: 'Unknown', icon: 'cloud', theme: 'weather-cloudy' };
}

function formatDate(dateString) {
    const options = { weekday: 'short', day: 'numeric', month: 'short' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

function getDayName(dateString) {
    const options = { weekday: 'short' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

async function fetchWeather(city) {
    try {
        // Show loader
        weatherContent.classList.add('hidden');
        loader.classList.remove('hidden');
        errorMessage.classList.add('hidden');

        // 1. Get Coordinates from City Name
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error('City not found');
        }

        const location = geoData.results[0];
        const lat = location.latitude;
        const lon = location.longitude;
        const resolvedCityName = location.name;

        // 2. Get Weather Data
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
        const weatherData = await weatherRes.json();

        // 3. Update UI
        updateUI(resolvedCityName, weatherData);

    } catch (error) {
        console.error(error);
        errorMessage.textContent = error.message;
        errorMessage.classList.remove('hidden');
        setTimeout(() => errorMessage.classList.add('hidden'), 3000);
        
        // Hide loader, show old content if it exists
        loader.classList.add('hidden');
        if (cityNameEl.textContent) weatherContent.classList.remove('hidden');
    }
}

function updateUI(city, data) {
    const current = data.current;
    const daily = data.daily;
    const mapping = getWeatherMapping(current.weather_code);

    // Update Theme
    document.body.className = mapping.theme;

    // Update Current Weather
    cityNameEl.textContent = city;
    currentDateEl.textContent = formatDate(current.time);
    tempValueEl.textContent = Math.round(current.temperature_2m);
    weatherDescEl.textContent = mapping.desc;
    windSpeedEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
    humidityEl.textContent = `${current.relative_humidity_2m}%`;
    feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;

    // Update Main Icon
    weatherIconMain.innerHTML = `<i data-lucide="${mapping.icon}"></i>`;

    // Update Forecast
    forecastContainer.innerHTML = '';
    // Display next 5 days (skipping today which is index 0)
    for (let i = 1; i <= 5; i++) {
        if (!daily.time[i]) break;
        
        const dayCode = daily.weather_code[i];
        const dayMap = getWeatherMapping(dayCode);
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);
        
        const cardHtml = `
            <div class="forecast-item">
                <div class="forecast-day">${getDayName(daily.time[i])}</div>
                <div class="forecast-icon">
                    <i data-lucide="${dayMap.icon}"></i>
                </div>
                <div class="forecast-temp">${maxTemp}°</div>
            </div>
        `;
        forecastContainer.insertAdjacentHTML('beforeend', cardHtml);
    }

    // Re-initialize icons for newly injected HTML
    lucide.createIcons();

    // Toggle Visibility
    loader.classList.add('hidden');
    weatherContent.classList.remove('hidden');
}

// Event Listeners
searchBtn.addEventListener('click', () => {
    const val = cityInput.value.trim();
    if (val) fetchWeather(val);
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const val = cityInput.value.trim();
        if (val) fetchWeather(val);
    }
});

// Initial Fetch
fetchWeather('Taipei');
