const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const errorMessage = document.getElementById('error-message');
const weatherDataSection = document.getElementById('weather-data');
const loadingSection = document.getElementById('loading');

// Display elements
const cityNameEl = document.getElementById('city-name');
const dateTimeEl = document.getElementById('date-time');
const weatherIconEl = document.getElementById('weather-icon');
const tempValueEl = document.getElementById('temp-value');
const weatherDescEl = document.getElementById('weather-desc');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const pressureEl = document.getElementById('pressure');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // Try to get user location on load
    getUserLocation();
    setInterval(updateTime, 60000); // Update time every minute
});

searchBtn.addEventListener('click', () => {
    if (cityInput.value.trim() !== '') {
        fetchWeatherByCity(cityInput.value.trim());
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && cityInput.value.trim() !== '') {
        fetchWeatherByCity(cityInput.value.trim());
    }
});

locationBtn.addEventListener('click', getUserLocation);

function updateTime() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    dateTimeEl.innerText = now.toLocaleDateString('en-US', options);
}

function showLoading() {
    loadingSection.classList.remove('hidden');
    weatherDataSection.classList.add('hidden');
    errorMessage.classList.add('error-hidden');
}

function showData() {
    loadingSection.classList.add('hidden');
    weatherDataSection.classList.remove('hidden');
}

function showError(msg) {
    loadingSection.classList.add('hidden');
    weatherDataSection.classList.add('hidden');
    errorMessage.innerText = msg;
    errorMessage.classList.remove('error-hidden');
}

// 1. Fetch Coordinates from City Name using Open-Meteo Geocoding
async function fetchWeatherByCity(city) {
    showLoading();
    try {
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const geoData = await geoResponse.json();
        
        if (!geoData.results || geoData.results.length === 0) {
            showError("City not found. Please try again.");
            return;
        }

        const location = geoData.results[0];
        fetchWeatherData(location.latitude, location.longitude, `${location.name}${location.country ? ', ' + location.country : ''}`);
    } catch (error) {
        showError("Failed to fetch location. Check your connection.");
        console.error(error);
    }
}

// Get user coordinates for local weather
function getUserLocation() {
    showLoading();
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                // Reverse geocode to get city name (Using a free API, e.g. Open-Meteo reverse not fully supported, so we will use Nominatim or just print coordinates briefly)
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                reverseGeocode(lat, lon);
            },
            (error) => {
                console.warn("Geolocation denied or error. Falling back to default.");
                fetchWeatherByCity('London'); // Fallback
            }
        );
    } else {
        fetchWeatherByCity('London');
    }
}

async function reverseGeocode(lat, lon) {
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`);
        const data = await res.json();
        const city = data.address.city || data.address.town || data.address.village || data.address.county || "Your Location";
        fetchWeatherData(lat, lon, city);
    } catch (e) {
        fetchWeatherData(lat, lon, "Local Area");
    }
}

// 2. Fetch Weather Data using Open-Meteo API
async function fetchWeatherData(lat, lon, cityName) {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,snowfall,weather_code,surface_pressure,wind_speed_10m&timezone=auto`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        updateUI(data.current, cityName);
    } catch (error) {
        showError("Failed to fetch weather data.");
        console.error(error);
    }
}

// WMO Weather interpretation codes
function getWeatherDetails(code) {
    const weatherCodes = {
        0: { desc: 'Clear sky', icon: 'clear-day.svg' },
        1: { desc: 'Mainly clear', icon: 'clear-day.svg' },
        2: { desc: 'Partly cloudy', icon: 'partly-cloudy-day.svg' },
        3: { desc: 'Overcast', icon: 'cloudy.svg' },
        45: { desc: 'Fog', icon: 'fog.svg' },
        48: { desc: 'Depositing rime fog', icon: 'fog.svg' },
        51: { desc: 'Light drizzle', icon: 'drizzle.svg' },
        53: { desc: 'Moderate drizzle', icon: 'drizzle.svg' },
        55: { desc: 'Dense drizzle', icon: 'drizzle.svg' },
        56: { desc: 'Light freezing drizzle', icon: 'hail.svg' },
        57: { desc: 'Dense freezing drizzle', icon: 'hail.svg' },
        61: { desc: 'Slight rain', icon: 'rain.svg' },
        63: { desc: 'Moderate rain', icon: 'rain.svg' },
        65: { desc: 'Heavy rain', icon: 'rain.svg' },
        66: { desc: 'Light freezing rain', icon: 'hail.svg' },
        67: { desc: 'Heavy freezing rain', icon: 'hail.svg' },
        71: { desc: 'Slight snow fall', icon: 'snow.svg' },
        73: { desc: 'Moderate snow fall', icon: 'snow.svg' },
        75: { desc: 'Heavy snow fall', icon: 'snow.svg' },
        77: { desc: 'Snow grains', icon: 'snow.svg' },
        80: { desc: 'Slight rain showers', icon: 'rain.svg' },
        81: { desc: 'Moderate rain showers', icon: 'rain.svg' },
        82: { desc: 'Violent rain showers', icon: 'rain.svg' },
        85: { desc: 'Slight snow showers', icon: 'snow.svg' },
        86: { desc: 'Heavy snow showers', icon: 'snow.svg' },
        95: { desc: 'Thunderstorm', icon: 'thunderstorms.svg' },
        96: { desc: 'Thunderstorm with slight hail', icon: 'thunderstorms-rain.svg' },
        99: { desc: 'Thunderstorm with heavy hail', icon: 'thunderstorms-rain.svg' }
    };
    
    // Default fallback
    return weatherCodes[code] || { desc: 'Unknown Weather', icon: 'cloudy.svg' };
}

function updateUI(current, cityName) {
    cityNameEl.innerText = cityName;
    updateTime();
    
    tempValueEl.innerText = Math.round(current.temperature_2m);
    feelsLikeEl.innerText = Math.round(current.apparent_temperature) + '°';
    humidityEl.innerText = current.relative_humidity_2m + '%';
    windSpeedEl.innerText = current.wind_speed_10m + ' km/h';
    pressureEl.innerText = current.surface_pressure + ' hPa';
    
    const weatherInfo = getWeatherDetails(current.weather_code);
    weatherDescEl.innerText = weatherInfo.desc;
    
    // We are going to use local custom icons or rely on a fallback URL.
    // For a highly dynamic visual without local SVGs, let's use an online open source animated SVG weather icon set initially.
    // Alternatively, we use a generic image based on description keywords.
    const iconBaseUrl = "https://bmcdn.nl/assets/weather-icons/v3.0/fill/svg/";
    weatherIconEl.src = `${iconBaseUrl}${weatherInfo.icon}`;
    
    cityInput.value = '';
    showData();
}
