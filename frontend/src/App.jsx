import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";

// Layout
import PublicLayout from "./layouts/PublicLayout";

// Lazy loaded pages
const HomePage = lazy(() => import("./pages/HomePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const SportsPage = lazy(() => import("./pages/SportPage"));

const BasketballPage = lazy(() =>
  import("./pages/SportDetailPage").then((m) => ({
    default: m.BasketballPage,
  })),
);

const PickleballPage = lazy(() =>
  import("./pages/SportDetailPage").then((m) => ({
    default: m.PickleballPage,
  })),
);

const TaekwondoPage = lazy(() =>
  import("./pages/SportDetailPage").then((m) => ({
    default: m.TaekwondoPage,
  })),
);

const BookCourtPage = lazy(() => import("./pages/BookingCourtPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));

export default function App() {
  return (
    <Suspense fallback={<div className="text-center py-10">Loading...</div>}>
      <Routes>
        {/* PUBLIC ROUTES */}
        <Route
          path="/"
          element={
            <PublicLayout>
              <HomePage />
            </PublicLayout>
          }
        />

        <Route
          path="/about"
          element={
            <PublicLayout>
              <AboutPage />
            </PublicLayout>
          }
        />

        <Route
          path="/sports"
          element={
            <PublicLayout>
              <SportsPage />
            </PublicLayout>
          }
        />

        <Route
          path="/sports/basketball"
          element={
            <PublicLayout>
              <BasketballPage />
            </PublicLayout>
          }
        />

        <Route
          path="/sports/pickleball"
          element={
            <PublicLayout>
              <PickleballPage />
            </PublicLayout>
          }
        />

        <Route
          path="/sports/taekwondo"
          element={
            <PublicLayout>
              <TaekwondoPage />
            </PublicLayout>
          }
        />

        <Route
          path="/book-court"
          element={
            <PublicLayout>
              <BookCourtPage />
            </PublicLayout>
          }
        />

        <Route
          path="/contact"
          element={
            <PublicLayout>
              <ContactPage />
            </PublicLayout>
          }
        />
      </Routes>
    </Suspense>
  );
}
