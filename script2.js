// 🔑 Your unique OpenWeather API key (keep secret in production)
    const API_KEY = "7ff0db620c9c0b6057b609ca649b0a2c"; 

    //  Latitude coordinate for Indrayani Nagar, Pune
    const LAT = 18.6355899;  

    //  Longitude coordinate for Indrayani Nagar, Pune
    const LON = 73.8364901;  

     //  Function triggered on button click
    function getWeatherData() {
      //  API URL
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${LAT}&lon=${LON}&appid=${API_KEY}&units=metric`;

      // 📡 jQuery AJAX request
      $.ajax({
        url: url,             // API URL
        method: "GET",        // Request type
        dataType: "json",     // Response type
        success: function(data) {
          console.log("Weather Data:", data); // Full weather data
          console.log("Real Feel (Feels Like):", data.main.feels_like + "°C"); // Real feel
        },
        error: function(status, error) {
          console.error("Error fetching weather:", status, error); //  Handle errors
        }
      });
    }

    //in javascript .then() is a fundamental method used with promise to handle the eventual results of asyncronous operation