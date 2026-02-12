import type { Route } from "./+types/reservations";
import ReservationsScreen from "../screens/ReservationsScreen";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Reservations - Barbershop Admin" }];
}

export default function Reservations() {
  return <ReservationsScreen />;
}
