/* ============================================
   WEATHER CARD DATA BINDER (jQuery Version)
   --------------------------------------------
   - Fetches current weather from OpenWeather
   - Parses and converts units for your UI
   - Updates the DOM elements by ID
   - Includes detailed comments on every line
   ============================================ */

// Run the code only after the full HTML (DOM) is ready to be manipulated
$(document).ready(function () {
  "use strict"; // Enables stricter JavaScript rules to catch common mistakes

  /* -----------------------------
     1) CONFIGURATION / CONSTANTS
     ----------------------------- */

  const API_KEY = "7ff0db620c9c0b6057b609ca649b0a2c"; // Your OpenWeather API key (keep private in production)
  const LAT = 18.6355899;  // Latitude for Indryaninagar, Pune
  const LON = 73.8364901;  // Longitude for Indryaninagar, Pune

  // Base endpoint for OpenWeather "Current Weather Data" API
  const BASE_URL = "https://api.openweathermap.org/data/2.5/weather";

  // Build the full request URL with query parameters (lat, lon, and appid)
  // Note: Default units from OpenWeather are in Kelvin (for temp) and m/s (for wind)
  const REQUEST_URL = `${BASE_URL}?lat=${LAT}&lon=${LON}&appid=${API_KEY}`;

  /* -----------------------------
     2) HELPER FUNCTIONS
     ----------------------------- */

  // Convert temperature from Kelvin → Celsius, rounded to whole number (string)
  function KtoC(kelvinValue) {
    // Subtract 273.15 to convert Kelvin to Celsius, then round to 0 decimals
    return (kelvinValue - 273.15).toFixed(0);
  }

  // Convert wind speed from meters/second (m/s) → kilometers/hour (km/h), returns integer
  function mpsToKmh(mps) {
    // 1 m/s = 3.6 km/h; Math.round for whole number speed
    return Math.round(mps * 3.6);
  }

  // Convert wind direction degrees (0–360) → 16-point compass label (N, NNE, NE, ... WNW, NNW)
  function degToCompass16(deg) {
    // Ordered list of 16 compass directions, each covering 22.5°
    const dirs = [
      "N", "NNE", "NE", "ENE",
      "E", "ESE", "SE", "SSE",
      "S", "SSW", "SW", "WSW",
      "W", "WNW", "NW", "NNW"
    ];
    // Shift by half-sector (11.25°) so boundaries map correctly, then find index
    const idx = Math.floor((deg + 11.25) / 22.5) % 16;
    // Return the corresponding compass label
    return dirs[idx];
  }

  // Format a UNIX timestamp (seconds) into a readable time string
  // Here we force Asia/Kolkata to match your local time requirement
  function formatTimeIST(unixSeconds) {
    // Multiply by 1000 because JS Date expects milliseconds
    return new Date(unixSeconds * 1000).toLocaleString("en-US", {
      hour: "2-digit",   // 2-digit hour
      minute: "2-digit", // 2-digit minute
      hour12: true,      // AM/PM format
      timeZone: "Asia/Kolkata" // Force to IST
    });
  }

  /* -----------------------------
     3) OPTIONAL: CACHE SELECTORS
     -----------------------------
     This avoids repeatedly querying the DOM.
     It's clearer and a bit faster when updating multiple times.
  */
  const $city        = $("#city");         // Heading text element
  const $time        = $("#time");         // Time display (top right)
  const $temp        = $("#temp");         // Big temperature value
  const $realFeel    = $("#realFeel");     // RealFeel® line (left column)
  const $shade       = $("#realFeelShade");// RealFeel Shade™ value (right column)
  const $wind        = $("#wind");         // Wind row (right column)
  const $windGusts   = $("#windGusts");    // Wind Gusts row (right column)
  const $humidity    = $("#humidity");     // Humidity row (right column)
  const $minMaxTemp  = $("#minMaxTemp");   // Min/Max row (right column)

  /* -----------------------------
     4) MAKE THE AJAX REQUEST
     ----------------------------- */

  $.ajax({
    url: REQUEST_URL,      // The full API URL we built above
    method: "GET",         // HTTP method (GET to fetch data)
    dataType: "json"       // Expect a JSON response back
  })
  // If the request is successful, this function runs with the API response object
  .done(function (response) {
    // Log the raw response to the console so you can inspect fields if needed
    console.log("OpenWeather response:", response);

    /* -----------------------------
       5) READ & CONVERT THE DATA
       ----------------------------- */

    // Current temperature → Celsius (string with no decimals)
    const tempC = KtoC(response.main.temp);

    // "Feels like" temperature → Celsius
    const feelsLikeC = KtoC(response.main.feels_like);

    // Minimum and maximum temperature → Celsius
    const minC = KtoC(response.main.temp_min);
    const maxC = KtoC(response.main.temp_max);

    // Humidity in percent as provided by API
    const humidityPct = response.main.humidity;

    // Wind speed in km/h (convert from m/s)
    const windKmh = mpsToKmh(response.wind.speed);

    // Wind direction in degrees (0–360)
    const windDeg = response.wind.deg;

    // Convert numeric wind direction to compass (e.g., WSW)
    const windDirLabel = degToCompass16(windDeg);

    // Wind gusts (m/s) may be missing in free tier; use a safe fallback if undefined
    const gustMps = typeof response.wind.gust === "number" ? response.wind.gust : null;

    // Gusts in km/h; if not provided by API, estimate as 1.5 × steady wind speed
    const gustKmh = gustMps ? mpsToKmh(gustMps) : Math.round(windKmh * 1.5);

    // Format the "current time" value (response.dt) into an IST time string
    const timeIST = formatTimeIST(response.dt);

    // Static heading text as per your requirement
    const headingText = "Indryaninagar Pune";

    /* -----------------------------
       6) UPDATE THE UI (DOM)
       ----------------------------- */

    // Set the heading: "CURRENT WEATHER: Indryaninagar Pune"
    $city.html("CURRENT WEATHER: " + headingText);

    // Set the time at the top-right of the card (in IST)
    $time.html(timeIST);

    // Set the big temperature text.
    // We keep the ° and C wrapped in spans so your CSS can style them (size, position, color).
    $temp.html(`${tempC}<span class="degree">°</span><span class="celsius">C</span>`);

    // Set the RealFeel® line below the temperature on the left
    // The small ® is styled via .reg-symbol in your CSS
    $realFeel.html(`RealFeel<span class="reg-symbol">®</span> ${feelsLikeC}°`);

    // Set RealFeel Shade™ value on the right column.
    // We reuse feels_like here to match your design; if you later have a shade-specific value, replace it here.
    $shade.html(`${feelsLikeC}°`);

    // Set Wind row: show direction (compass) + speed in km/h (e.g., "WSW 19 km/h")
    $wind.html(`${windDirLabel} ${windKmh} km/h`);

    // Set Wind Gusts row (either real gust from API or estimated fallback)
    $windGusts.html(`${gustKmh} km/h`);

    // Set Humidity row (percentage)
    $humidity.html(`${humidityPct}%`);

    // Set Min / Max row (e.g., "22° / 28°")
    $minMaxTemp.html(`${minC}° / ${maxC}°`);
  })
  // If the request fails (network issue, bad key, etc.), this function runs
  .fail(function (jqXHR, textStatus, errorThrown) {
    // Log a clear error message so you can debug easily in the browser console
    console.error("OpenWeather request failed:", textStatus, errorThrown);

    // Provide safe fallback placeholders so your card still looks neat even if API fails
    $city.html("CURRENT WEATHER: Indryaninagar Pune");                     // Keep the heading static
    $time.html("--:--");                                                   // No time available
    $temp.html(`--<span class="degree">°</span><span class="celsius">C</span>`); // Placeholder temp
    $realFeel.html(`RealFeel<span class="reg-symbol">®</span> --°`);       // Placeholder RealFeel
    $shade.html(`--°`);                                                    // Placeholder Shade
    $wind.html(`-- km/h`);                                                 // Placeholder wind
    $windGusts.html(`-- km/h`);                                            // Placeholder gusts
    $humidity.html(`--%`);                                                 // Placeholder humidity
    $minMaxTemp.html(`--° / --°`);                                         // Placeholder min/max
  });
});
