/*
  File: script.js
  Purpose: Handles fetching weather data from OpenWeatherMap, processing it,
           and injecting it into the DOM inside index.html.
  Notes:
    - Uses jQuery for AJAX and DOM manipulation.
    - Default location set to Pune via latitude/longitude.
    - API key is defined in API_KEY constant; keep it private in production.
    - No logic changed, only comments added for learning.
*/

$(document).ready(function () {
  "use strict";

  // API key for OpenWeatherMap (used by current and forecast endpoints)
  const API_KEY = "7ff0db620c9c0b6057b609ca649b0a2c";

  // Default city coordinates (Pune). These are used on initial load.
  let currentLat = 18.6355899;
  let currentLon = 73.8364901;

  // Convert temperature from Kelvin (OpenWeatherMap default) to Celsius.
  // Returns a string already rounded to 0 decimal places via toFixed(0).
  function convertKelvinToCelsius(k) {
    return (k - 273.15).toFixed(0);
  }

  // Convert speed from meters per second (m/s) to kilometers per hour (km/h).
  // Multiply by 3.6 and round to nearest integer.
  function convertMpsToKmh(mps) {
    return Math.round(mps * 3.6);
  }

  // Convert wind direction degrees (0-360) to compass points (e.g., N, NE, E).
  function convertDegToCompass(deg) {
    const dirs = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
    // Map degree to one of 16 compass directions.
    return dirs[Math.floor((deg + 11.25) / 22.5) % 16];
  }

  // Format UNIX timestamp (seconds) to a human-readable IST time string.
  // Uses Asia/Kolkata timezone explicitly.
  function formatTimeIST(unix) {
    return new Date(unix * 1000).toLocaleString("en-US", {
      hour:"2-digit", minute:"2-digit", hour12:true, timeZone:"Asia/Kolkata"
    });
  }

  // Build the icon URL for OpenWeatherMap weather icons.
  function getIcon(code) {
    return `https://openweathermap.org/img/wn/${code}@2x.png`;
  }

  // Fetch and render both current weather and forecast for given coordinates.
  // lat, lon are numbers; cityName is optional and used to override displayed name.
  function fetchWeather(lat, lon, cityName = "") {
    // Current weather endpoint (returns current conditions)
    const currentURL = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}`;
    // 5-day forecast endpoint (3-hourly steps)
    const forecastURL = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}`;

    // Fetch current weather JSON
    $.getJSON(currentURL, function(res) {
      // Update city display. If caller provided cityName, use it; otherwise use API response name.
      $("#city").html(`CURRENT WEATHER: ${cityName || res.name}`);

      // Update time using the response 'dt' (timestamp)
      $("#time").html(formatTimeIST(res.dt));

      // Update main temperature; convert Kelvin to Celsius and include degree and label markup.
      $("#temp").html(`${convertKelvinToCelsius(res.main.temp)}<span class="degree">°</span><span class="celsius">C</span>`);

      // Update RealFeel / feels_like temperature
      $("#realFeel").html(`RealFeel<span class="reg-symbol">®</span> ${convertKelvinToCelsius(res.main.feels_like)}°`);

      // Update RealFeel Shade (duplicate of feels_like in this UI)
      $("#realFeelShade").html(`${convertKelvinToCelsius(res.main.feels_like)}°`);

      // Update wind: show compass direction and converted speed (km/h)
      $("#wind").html(`${convertDegToCompass(res.wind.deg)} ${convertMpsToKmh(res.wind.speed)} km/h`);

      // Update wind gusts: if gust provided use it; otherwise estimate ~1.5x speed
      $("#windGusts").html(`${res.wind.gust ? convertMpsToKmh(res.wind.gust) : Math.round(convertMpsToKmh(res.wind.speed)*1.5)} km/h`);

      // Update humidity percentage
      $("#humidity").html(`${res.main.humidity}%`);

      // Update min and max temperatures
      $("#minMaxTemp").html(`${convertKelvinToCelsius(res.main.temp_min)}° / ${convertKelvinToCelsius(res.main.temp_max)}°`);

      // Set the weather icon image src using the first weather item icon code
      $("#weatherIcon").attr("src", getIcon(res.weather[0].icon));
    });

    // Fetch forecast JSON (3-hourly entries for 5 days)
    $.getJSON(forecastURL, function(forecast) {
      // ---- Hourly (show first 7 entries) ----
      // Clear previous hourly content
      $("#hourlyWeather").html("");
      // Take first 7 forecast entries and create hour-item blocks
      forecast.list.slice(0,7).forEach(item=>{
        // Create markup for each hour with time, icon, temp, humidity
        $("#hourlyWeather").append(`
          <div class="hour-item">
            <div class="hour-time">${new Date(item.dt*1000).toLocaleTimeString("en-US",{hour:"numeric",hour12:true,timeZone:"Asia/Kolkata"})}</div>
            <img src="${getIcon(item.weather[0].icon)}" alt="">
            <div class="hour-temp">${convertKelvinToCelsius(item.main.temp)}°</div>
            <div class="hour-humidity">💧${item.main.humidity}%</div>
          </div>
        `);
      });

      // ---- Daily (group forecast entries by weekday) ----
      // Clear previous daily content
      $("#dailyForecast").html("");
      // Group forecast items by weekday string (Mon, Tue, etc.)
      const dailyGroups = {};
      forecast.list.forEach(item=>{
        const day = new Date(item.dt*1000).toLocaleDateString("en-US",{weekday:"short", timeZone:"Asia/Kolkata"});
        if(!dailyGroups[day]) dailyGroups[day]=[];
        dailyGroups[day].push(item);
      });

      // Iterate over first 5 days from grouped data
      Object.keys(dailyGroups).slice(0,5).forEach(day=>{
        const dayData = dailyGroups[day];
        // Find min and max temps in Kelvin for the day, then convert when rendering
        const min = Math.min(...dayData.map(i=>i.main.temp_min));
        const max = Math.max(...dayData.map(i=>i.main.temp_max));
        // Choose an icon from the first entry of the day for representative image
        const icon = dayData[0].weather[0].icon;
        // Average humidity across the day's entries, rounded
        const hum = Math.round(dayData.reduce((s,i)=>s+i.main.humidity,0)/dayData.length);

        // Append a forecast-day row with day name, icon, min/max and humidity
        $("#dailyForecast").append(`
          <div class="forecast-day">
            <span class="day-name">${day}</span>
            <img src="${getIcon(icon)}" alt="">
            <span class="temp-range">${convertKelvinToCelsius(min)}° / ${convertKelvinToCelsius(max)}°</span>
            <span class="humidity">💧${hum}%</span>
          </div>
        `);
      });
    });
  }

  // Initial load: fetch weather for default coordinates (Pune)
  fetchWeather(currentLat,currentLon,"Pune");

  // Search city logic bound to #searchBtn click
  $("#searchBtn").on("click", function(){
    // Read value from input and trim whitespace
    const cityName = $("#cityInput").val().trim();
    // If empty input, do nothing
    if(!cityName) return;

    // Geo API URL to resolve city name to coordinates (limit 5 results)
    const geoURL = `https://api.openweathermap.org/geo/1.0/direct?q=${cityName}&limit=5&appid=${API_KEY}`;

    // Call Geo API using jQuery getJSON
    $.getJSON(geoURL, function(res){
      if(res.length > 0){
        // If multiple results, build suggestion HTML so user can pick correct city
        let suggestionHtml = "";
        res.forEach(city=>{
          suggestionHtml += `
            <div class="suggestion-item" data-lat="${city.lat}" data-lon="${city.lon}" data-name="${city.name}">
              ${city.name}${city.state ? ", " + city.state : ""}, ${city.country}
            </div>
          `;
        });

        // Remove any previous suggestions element
        $("#citySuggestions").remove();
        // Insert new suggestion box right after #cityInput
        $("#cityInput").after(`<div id="citySuggestions" class="suggestions">${suggestionHtml}</div>`);

        // Attach click handler to each suggestion item to fetch weather for selected coordinates
        $(".suggestion-item").on("click", function(){
          // Read lat, lon and display name from data attributes on clicked element
          const lat = $(this).data("lat");
          const lon = $(this).data("lon");
          const name = $(this).data("name");
          // Fetch weather for selected location and pass the name to show in header
          fetchWeather(lat, lon, name);
          // Remove suggestion list after selection
          $("#citySuggestions").remove();
        });

      } else {
        // No results found for entered city name
        alert("City not found!");
      }
    });
  });

});
