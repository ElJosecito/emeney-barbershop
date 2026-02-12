import type { Route } from "./+types/schedule";
import ScheduleScreen from "../screens/ScheduleScreen";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Schedule - Barbershop" }];
}

export default function Schedule() {
  return <ScheduleScreen />;
}
