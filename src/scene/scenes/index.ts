import type { Scene } from "../render";
import { homeDesk } from "./home-desk";
import { kitSheet } from "./kit-sheet";

/** Every scene by id. Client components look scenes up here, since scenes hold functions. */
export const SCENES: Record<string, Scene> = {
  [homeDesk.id]: homeDesk,
  [kitSheet.id]: kitSheet,
};
