import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import JourneyPage from "./JourneyPage";
import "./style.css";
const LabApp = lazy(() => import("./LabApp"));
const AdminPage = lazy(() => import("./AdminPage"));
const lab = new URLSearchParams(location.search).get("view") === "lab";
const admin = location.pathname.replace(/\/+$/, "") === "/admin";
createRoot(document.getElementById("root")!).render(admin ? <Suspense fallback={<p>Opening the puzzle schedule…</p>}><AdminPage /></Suspense> : lab ? <Suspense fallback={<p>Opening the puzzle lab…</p>}><LabApp /></Suspense> : <JourneyPage />);
