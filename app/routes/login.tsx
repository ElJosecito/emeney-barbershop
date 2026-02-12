import type { Route } from "./+types/login";
import React from "react";
import LoginForm from "../screens/LoginForm";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Iniciar sesión - Barbershop" }];
}

export default function Login() {
  return <LoginForm />;
}
