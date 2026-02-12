import type { Route } from "./+types/register";
import React from "react";
import RegisterForm from "../screens/RegisterForm";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Registro - Barbershop" }];
}

export default function Register() {
  return <RegisterForm />;
}
