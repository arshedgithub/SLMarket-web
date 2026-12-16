"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

/*
 * The one source of truth for light/dark on the marketplace: next-themes
 * (it sets the `dark` class on <html> before first paint). isDarkMode is
 * the theme actually on screen, so "system" counts as whatever the device
 * uses, and toggleDarkMode always flips what the visitor sees in one click.
 * Before hydration isDarkMode is false, so the server and first client
 * render match.
 */
const noop = () => () => {};
const isClient = () => true;
const isServer = () => false;

export function useDarkMode() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, isClient, isServer);

  const isDarkMode = mounted && resolvedTheme === "dark";
  const toggleDarkMode = () => setTheme(isDarkMode ? "light" : "dark");
  return { isDarkMode, toggleDarkMode };
}
