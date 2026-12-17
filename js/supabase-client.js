/* ==========================================================================
   Shared Supabase Client & Helpers — The Car Castle, Goa
   Used by both the public website and the Owner Admin Panel.
   ========================================================================== */

(function () {
  const SUPABASE_URL = "https://scociaoahftnjodcltom.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_H7Q72iMtJbRQVz366el3zw__KXYhsQ3";

  let clientInstance = null;

  function getClient() {
    if (clientInstance) return clientInstance;
    if (window.supabase && typeof window.supabase.createClient === "function") {
      clientInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      return clientInstance;
    }
    return null;
  }

  function formatVehicleRow(row) {
    if (!row) return null;
    const dailyPrice = Number(row.daily_price ?? row.dailyPrice ?? 0);
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      brand: row.brand || "",
      model: row.model || "",
      year: row.year || 2024,
      registrationNumber: row.registration_number || "",
      category: row.category || "suvs",
      categoryLabel: row.category_label || "SUVs",
      transmission: row.transmission || "Manual / Auto",
      fuelType: row.fuel_type || "Petrol",
      seats: Number(row.seats) || 5,
      luggage: Number(row.luggage) || 2,
      dailyPrice,
      weekendPrice: row.weekend_price ?? null,
      pricePerDay: dailyPrice,
      priceLabel: `From ₹${dailyPrice.toLocaleString("en-IN")}/day`,
      image: row.image || "assets/images/cars/suv.webp",
      gallery: Array.isArray(row.gallery) ? row.gallery : [],
      description: row.description || "",
      features: row.features || "",
      available: row.available !== false,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async function fetchPublicVehicles({ availableOnly = true } = {}) {
    const sb = getClient();
    if (!sb) return null;
    let query = sb.from("vehicles").select("*").order("created_at", { ascending: true });
    if (availableOnly) query = query.eq("available", true);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(formatVehicleRow);
  }

  async function submitPublicEnquiry(payload) {
    const sb = getClient();
    if (!sb) return null;
    const code = `ENQ-${Date.now().toString().slice(-6)}`;
    const utm = window.CarCastleTracking?.getAttribution?.() || {};
    const row = {
      enquiry_code: code,
      customer_name: String(payload.customerName || "").trim(),
      phone: String(payload.phone || "").trim(),
      email: String(payload.email || "").trim(),
      preferred_car: String(payload.preferredCar || "Self-Drive Car").trim(),
      pickup_date: String(payload.pickupDate || ""),
      dropoff_date: String(payload.dropoffDate || ""),
      pickup_location: String(payload.pickupLocation || "Goa"),
      message: String(payload.message || "").trim(),
      utm_source: utm.utm_source || "",
      utm_medium: utm.utm_medium || "",
      utm_campaign: utm.utm_campaign || "",
      landing_page: utm.landing_page || window.location.pathname,
      status: "New"
    };
    const { data, error } = await sb.from("enquiries").insert(row).select().single();
    if (error) throw error;
    window.CarCastleTracking?.trackEvent?.("generate_lead", {
      enquiry_id: code,
      vehicle_id: row.preferred_car
    });
    return data;
  }

  async function fetchPublicSettings() {
    const sb = getClient();
    if (!sb) return null;
    const { data, error } = await sb.from("settings").select("*").eq("key", "global").maybeSingle();
    if (error) throw error;
    return data;
  }

  async function fetchPublishedPosts() {
    const sb = getClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("blog_posts")
      .select("*")
      .eq("published", true)
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function fetchPostBySlug(slug) {
    const sb = getClient();
    if (!sb || !slug) return null;
    const { data, error } = await sb
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  window.CarCastleSupabase = {
    SUPABASE_URL,
    getClient,
    formatVehicleRow,
    fetchPublicVehicles,
    submitPublicEnquiry,
    fetchPublicSettings,
    fetchPublishedPosts,
    fetchPostBySlug
  };
})();
