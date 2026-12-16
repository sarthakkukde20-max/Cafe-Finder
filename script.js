
// =====================================
// CAFE FINDER - MAIN JAVASCRIPT
// =====================================

// STEP 1: Configuration

const DEMO_MODE = false;

// When DEMO_MODE is false, add your Google API key.
const GOOGLE_API_KEY = "YOUR_GOOGLE_MAPS_API_KEY";

// STEP 2: HTML elements

const cafeList = document.getElementById("cafeList");
const searchInput = document.getElementById("searchInput");
const locationBtn = document.getElementById("locationBtn");
const ratingFilter = document.getElementById("ratingFilter");
const statusText = document.getElementById("status");
const resultCount = document.getElementById("resultCount");

// STEP 3: Sample cafe data

const demoCafes = [
  {
    id: "c1",
    name: "The Coffee House",
    address: "Dharampeth, Nagpur",
    rating: 4.5,
    reviews: 120,
    latitude: 21.1458,
    longitude: 79.0882
  },
  {
    id: "c2",
    name: "Cafe Mocha",
    address: "Civil Lines, Nagpur",
    rating: 4.2,
    reviews: 85,
    latitude: 21.1530,
    longitude: 79.0750
  },
  {
    id: "c3",
    name: "Brewberrys Cafe",
    address: "Ramdaspeth, Nagpur",
    rating: 4.7,
    reviews: 210,
    latitude: 21.1370,
    longitude: 79.0800
  },
  {
    id: "c4",
    name: "Coffee Culture",
    address: "Sadar, Nagpur",
    rating: 3.9,
    reviews: 65,
    latitude: 21.1570,
    longitude: 79.0830
  }
];


// STEP 4: Application data

let allCafes = [];
let map = null;
let markers = [];

let favorites = JSON.parse(
  localStorage.getItem("cafeFavorites") || "[]"
);

// STEP 5: Display cafe cards

function displayCafes(cafes) {

  cafeList.innerHTML = "";

  resultCount.textContent =
    `${cafes.length} cafes found`;

  if (cafes.length === 0) {

    cafeList.innerHTML =
      '<div class="empty-state">No cafes found. Try another search.</div>';

    return;
  }

  cafes.forEach((cafe) => {

    const card = document.createElement("article");
    card.className = "cafe-card";

    const title = document.createElement("h3");
    title.textContent = "☕ " + cafe.name;

    const address = document.createElement("p");
    address.textContent = "📍 " + cafe.address;

    const rating = document.createElement("p");
    rating.textContent =
      `⭐ ${cafe.rating || "No rating"} (${cafe.reviews || 0} reviews)`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const mapsLink = document.createElement("a");

    const destination = cafe.latitude && cafe.longitude
      ? `${cafe.latitude},${cafe.longitude}`
      : cafe.address;

    mapsLink.href = cafe.googleMapsURI ||
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

    mapsLink.target = "_blank";
    mapsLink.rel = "noopener noreferrer";
    mapsLink.textContent = "Get Directions →";

    const favoriteButton = document.createElement("button");
    favoriteButton.className = "favorite-btn";

    favoriteButton.textContent =
      favorites.includes(cafe.id) ? "❤️ Saved" : "♡ Save";

    favoriteButton.addEventListener("click", () => {
      toggleFavorite(cafe.id);
    });

    actions.append(mapsLink, favoriteButton);
    card.append(title, address, rating, actions);

    cafeList.appendChild(card);

  });
}

// STEP 6: Search cafes by name

function filterCafes() {

  const searchValue =
    searchInput.value.toLowerCase().trim();

  const minimumRating =
    Number(ratingFilter.value);

  const filteredCafes = allCafes.filter((cafe) => {

    const matchesName =
      cafe.name.toLowerCase().includes(searchValue);

    const matchesRating =
      (cafe.rating || 0) >= minimumRating;

    return matchesName && matchesRating;

  });

  displayCafes(filteredCafes);
}

// STEP 7: Save favorite cafes

function toggleFavorite(cafeId) {

  if (favorites.includes(cafeId)) {

    favorites = favorites.filter(
      id => id !== cafeId
    );

  } else {

    favorites.push(cafeId);

  }

  localStorage.setItem(
    "cafeFavorites",
    JSON.stringify(favorites)
  );

  filterCafes();
}

// STEP 8: Display sample cafes

function startDemo() {

  allCafes = demoCafes;

  displayCafes(allCafes);

  statusText.textContent =
    "Demo mode: Sample cafe information is displayed.";

}

// STEP 9: Load Google Maps

function loadGoogleMaps() {

  return new Promise((resolve, reject) => {

    if (window.google?.maps?.importLibrary) {
      resolve();
      return;
    }

    window.initCafeMap = resolve;

    const script = document.createElement("script");

    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_API_KEY)}&loading=async&callback=initCafeMap&libraries=places,marker`;

    script.async = true;

    script.onerror = () => {
      reject(new Error("Google Maps could not load."));
    };

    document.head.appendChild(script);

  });
}

// STEP 10: Initialize Google Maps

async function initializeMap(location) {

  const { Map } =
    await google.maps.importLibrary("maps");

  const { AdvancedMarkerElement } =
    await google.maps.importLibrary("marker");

  const mapElement =
    document.getElementById("map");

  mapElement.innerHTML = "";

  map = new Map(mapElement, {

    center: location,

    zoom: 14,

    mapId: "DEMO_MAP_ID",

    mapTypeControl: false

  });

  return AdvancedMarkerElement;

}

// STEP 11: Find nearby cafes using Google Places API

async function findNearbyCafes(location) {

  try {

    statusText.textContent =
      "Searching for nearby cafes...";

    const { Place } =
      await google.maps.importLibrary("places");

    const AdvancedMarkerElement =
      await initializeMap(location);

    // Remove previous markers
    markers.forEach(marker => {
      marker.map = null;
    });

    markers = [];

    const request = {

      fields: [
        "displayName",
        "location",
        "formattedAddress",
        "rating",
        "userRatingCount",
        "googleMapsURI"
      ],

      locationRestriction: {

        center: location,

        radius: 5000

      },

      includedPrimaryTypes: ["cafe"],

      maxResultCount: 20,

      rankPreference: "POPULARITY"

    };

    const { places } =
      await Place.searchNearby(request);

    allCafes = (places || []).map((place) => ({

      id: place.id,

      name: place.displayName || "Unnamed Cafe",

      address: place.formattedAddress || "Address unavailable",

      rating: place.rating || 0,

      reviews: place.userRatingCount || 0,

      latitude: place.location?.lat(),

      longitude: place.location?.lng(),

      googleMapsURI: place.googleMapsURI

    }));

    // Create markers on map

    allCafes.forEach((cafe) => {

      if (!cafe.latitude || !cafe.longitude) {
        return;
      }

      const marker = new AdvancedMarkerElement({

        map: map,

        position: {
          lat: cafe.latitude,
          lng: cafe.longitude
        },

        title: cafe.name

      });

      markers.push(marker);

    });

    filterCafes();

    statusText.textContent =
      `${allCafes.length} nearby cafes discovered!`;

  } catch (error) {

    console.error(error);

    statusText.textContent =
      "Unable to find cafes. Check your API setup and try again.";

  }

}

// STEP 12: Get user's current location

function findMyLocation() {

  if (!navigator.geolocation) {

    statusText.textContent =
      "Your browser does not support location services.";

    return;

  }

  statusText.textContent =
    "Requesting your location...";

  navigator.geolocation.getCurrentPosition(

    async (position) => {

      const location = {

        lat: position.coords.latitude,

        lng: position.coords.longitude

      };

      if (DEMO_MODE) {

        statusText.textContent =
          "Location detected! Showing sample cafes.";

        return;

      }

      if (
        GOOGLE_API_KEY === "YOUR_GOOGLE_MAPS_API_KEY" ||
        !GOOGLE_API_KEY
      ) {

        statusText.textContent =
          "Please configure your Google Maps API key.";

        return;

      }

      try {

        await loadGoogleMaps();

        await findNearbyCafes(location);

      } catch (error) {

        console.error(error);

        statusText.textContent =
          "Google Maps failed to load. Check your API key.";

      }

    },

    (error) => {

      statusText.textContent =
        "Location permission denied or unavailable. Please allow location access.";

    },

    {
      enableHighAccuracy: true,
      timeout: 10000
    }

  );

}

// STEP 13: Event listeners

searchInput.addEventListener(
  "input",
  filterCafes
);

ratingFilter.addEventListener(
  "change",
  filterCafes
);

locationBtn.addEventListener(
  "click",
  findMyLocation
);

// STEP 14: Start application

startDemo();
