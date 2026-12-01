import { Navigate, Route, Routes } from "react-router-dom";
import AdminStats from "./AdminStats";
import { AdminProvider } from "./admin/data";
import { Toasts } from "./admin/ui";
import Home from "./admin/Home";
import { SpielerDetail, SpielerListe, SpielerNeu } from "./admin/Spieler";
import { GruppeDetail, GruppenListe } from "./admin/Gruppen";
import { SpielDetail, SpieleListe } from "./admin/Spiele";
import Kategorien from "./admin/Kategorien";

// Verwaltung (nur Admins, siehe App.tsx): mobil zuerst, im iOS-Stil – Navigation zum Antippen statt einer langen Seite.
// Daten lädt AdminProvider einmal für alle Unterseiten; Rückmeldungen erscheinen als Toast.
export default function Admin() {
  return (
    <AdminProvider>
      <Routes>
        <Route index element={<Home />} />
        <Route path="spieler" element={<SpielerListe />} />
        <Route path="spieler/neu" element={<SpielerNeu />} />
        <Route path="spieler/:id" element={<SpielerDetail />} />
        <Route path="gruppen" element={<GruppenListe />} />
        <Route path="gruppen/:id" element={<GruppeDetail />} />
        <Route path="spiele" element={<SpieleListe />} />
        <Route path="spiele/:key" element={<SpielDetail />} />
        <Route path="kategorien" element={<Kategorien />} />
        <Route path="statistik" element={<AdminStats />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
      <Toasts />
    </AdminProvider>
  );
}
