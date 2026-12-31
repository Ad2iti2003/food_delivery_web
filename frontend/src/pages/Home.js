import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import Hero from "../Components/Hero";
import HowItWorks from "../Components/HowItWorks";
import PopularItems from "../Components/PopularItems";
import FeaturedRestaurants from "../Components/FeaturedRestaurants";
import Categories from "../Components/Categories";
import PromoBanner from "../Components/PromoBanner";
import AppInstall from "../Components/AppInstall";
import Footer from "../Components/Footer";
import API_BASE_URL from "../config";

export default function Home() {
  const resultsRef = useRef(null);

  const [restaurants, setRestaurants] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [coords, setCoords] = useState(null);
  const [radiusKm, setRadiusKm] = useState(15);
  const [hasSearched, setHasSearched] = useState(false);

  const fetchNearby = useCallback(async ({ lat = null, lng = null, q = "", radius = 15 } = {}) => {
    try {
      setLoading(true);
      setError("");
      const params = {};
      if (lat !== null && lng !== null) {
        params.lat = lat;
        params.lng = lng;
        params.radiusKm = radius;
      }
      if (q) {
        params.q = q;
      }

      const res = await axios.get(`${API_BASE_URL}/api/restaurant/nearby`, {
        params
      });

      setRestaurants(res.data.restaurants || []);
      setItems(res.data.items || []);
    } catch (err) {
      console.error("Failed to fetch nearby restaurants:", err);
      setError("Could not load restaurants right now. Please try again.");
      setRestaurants([]);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  const scrollToResults = () => {
    if (resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSearchLocation = async (queryText) => {
    setHasSearched(Boolean(queryText));
    setLocationLabel(queryText);

    if (!queryText) {
      setCoords(null);
      await fetchNearby();
      return;
    }

    scrollToResults();

    // Try geocoding typed address via OpenStreetMap Nominatim for accurate distance matching
    let foundCoords = null;
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(queryText)}`
      );
      const geoData = await geoRes.json();
      if (Array.isArray(geoData) && geoData.length > 0) {
        foundCoords = {
          lat: Number(geoData[0].lat),
          lng: Number(geoData[0].lon)
        };
      }
    } catch (err) {
      console.warn("Geocoding skipped, falling back to text search:", err.message);
    }

    setCoords(foundCoords);
    await fetchNearby({
      lat: foundCoords ? foundCoords.lat : null,
      lng: foundCoords ? foundCoords.lng : null,
      q: queryText,
      radius: radiusKm
    });
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let label = "your current location";
        try {
          const revRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const revData = await revRes.json();
          const addr = revData?.address || {};
          label =
            addr.suburb ||
            addr.city ||
            addr.town ||
            addr.village ||
            revData?.display_name ||
            label;
        } catch {
          // keep default label
        } finally {
          setLocating(false);
        }

        setCoords({ lat: latitude, lng: longitude });
        setLocationLabel(label);
        setHasSearched(true);
        scrollToResults();
        await fetchNearby({
          lat: latitude,
          lng: longitude,
          q: label !== "your current location" ? label : "",
          radius: radiusKm
        });
      },
      () => {
        setLocating(false);
        setError("Location permission denied. You can type your city or pincode instead.");
      },
      { enableHighAccuracy: true }
    );
  };

  const handleRadiusChange = async (newRadius) => {
    setRadiusKm(newRadius);
    if (coords) {
      await fetchNearby({
        lat: coords.lat,
        lng: coords.lng,
        q: locationLabel,
        radius: newRadius
      });
    }
  };

  const handleResetLocation = async () => {
    setCoords(null);
    setLocationLabel("");
    setHasSearched(false);
    await fetchNearby();
  };

  return (
    <>
      <Hero
        onSearchLocation={handleSearchLocation}
        onUseCurrentLocation={handleUseCurrentLocation}
        locating={locating}
        loading={loading}
        restaurantCount={restaurants.length}
        itemCount={items.length}
      />
      <div ref={resultsRef}>
        <FeaturedRestaurants
          restaurants={restaurants}
          loading={loading}
          error={error}
          locationLabel={locationLabel}
          hasSearched={hasSearched}
          hasCoords={Boolean(coords)}
          radiusKm={radiusKm}
          onRadiusChange={handleRadiusChange}
          onReset={handleResetLocation}
        />
      </div>
      <PopularItems
        items={items}
        loading={loading}
        locationLabel={locationLabel}
        hasSearched={hasSearched}
      />
      <HowItWorks />
      <Categories />
      <PromoBanner />
      <AppInstall />
      <Footer />
    </>
  );
}
