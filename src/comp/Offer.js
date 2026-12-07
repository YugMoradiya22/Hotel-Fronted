import React, { useState } from 'react';
import '../Componentcss/OffersHero.css';
import { Link } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

function OffersHero() {
  const [subscribed, setSubscribed] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(30);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Subscription failed");
      }
      if (typeof data.discountPercent === "number") {
        setDiscountPercent(data.discountPercent);
      }
      setSubscribed(true);
      setEmail("");
    } catch (err) {
      setError(err.message || "Could not save subscription. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="offers-hero-section">
      {/* 1. The Background Image Container */}
      <div className="hero-image-container">
        <img 
          src="https://images.unsplash.com/photo-1618773928121-c32242e63f39?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80" 
          alt="Luxury hotel pool at sunset" 
          className="hero-bg-img"
        />
        <div className="hero-overlay"></div>
      </div>

      {/* 2. The Floating Content Card */}
      <div className="hero-content-wrapper">
        <div className="hero-text-card">
          <span className="offer-tag">✨ Seasonal Privileges</span>
          
          <h2 className="hero-headline font-serif">
            Unlock Your Next <span className="highlight-text italic">Dream Stay</span> for Less.
          </h2>
          
          <p className="hero-subtext">
            Experience world-class luxury without compromise. Save up to {discountPercent}% on signature suites and enjoy complimentary gourmet breakfast and airport chauffeur on select stays.
          </p>
          
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs font-semibold mb-4 border border-red-200">
              ⚠️ {error}
            </div>
          )}

          {subscribed ? (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-semibold mb-4 border border-emerald-200">
              ✓ Thank you! Your {discountPercent}% VIP Seasonal Privilege discount is saved and will auto-apply at checkout when booking with your email.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex gap-2 mb-4">
              <input
                type="email"
                placeholder="Enter email for VIP offers"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="text-xs p-2.5 rounded-lg border border-slate-300 flex-1 outline-none text-slate-800"
              />
              <button
                type="submit"
                disabled={submitting}
                className="text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-slate-950 px-4 rounded-lg transition-colors disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Claim"}
              </button>
            </form>
          )}

          <div className="hero-actions">
            <Link to="/rooms" className="btn-hero-primary no-underline text-center">
              View All Offers & Suites
            </Link>
            <Link to="/contact" className="btn-hero-secondary no-underline text-center">
              Contact Concierge
            </Link>
          </div>

          <p className="offer-disclaimer">Seasonal offers apply to direct reservations. T&Cs apply.</p>
        </div>
      </div>
    </section>
  );
}

export default OffersHero;