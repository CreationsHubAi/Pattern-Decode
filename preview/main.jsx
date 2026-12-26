import React from "react";
import ReactDOM from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Home from "@/pages/Home";
import CaseDetail from "@/pages/CaseDetail";
import Example from "@/pages/Example";
import ScrollToTop from "@/components/ScrollToTop";
import "@/index.css";

// A stand-alone preview of the app: same screens, no login, sample data in place of the backend.
ReactDOM.createRoot(document.getElementById("root")).render(
  <MemoryRouter>
    <ScrollToTop />
    <div className="bg-sticker px-4 py-1 text-center text-[13px] font-semibold text-sticker-foreground print:hidden">
      Preview: searches return the sample case, not live results
    </div>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/example" element={<Example />} />
      <Route path="/case/:id" element={<CaseDetail />} />
    </Routes>
  </MemoryRouter>
);
