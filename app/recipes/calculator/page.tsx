import { redirect } from "next/navigation";

/**
 * The old calculator route is folded into the Brew experience.
 * Keep a redirect so any bookmarked /recipes/calculator URLs land in Brew.
 */
export default function CalculatorRedirect() {
  redirect("/brew");
}
