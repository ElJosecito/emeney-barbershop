import type { Route } from "./+types/admin";
import AdminLoginForm from "../screens/AdminLoginForm";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Admin - Barbershop" }];
}

export default function Admin() {
  return <AdminLoginForm />;
}
